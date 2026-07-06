package com.example.rediswaitting.service;

import com.example.rediswaitting.dto.QueueDto;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class QueueService {

    private final StringRedisTemplate redisTemplate;

    private static final String WAITING_QUEUE_KEY = "waiting:queue";
    private static final String ALLOWED_USERS_KEY = "allowed:queue";
    private static final String TOKEN_MAP_KEY = "token:map";

    public QueueDto.Response join(String email) {
        String token = UUID.randomUUID().toString();

        Boolean isAllowed = redisTemplate.opsForSet().isMember(ALLOWED_USERS_KEY, email);
        if (Boolean.TRUE.equals(isAllowed)) {
            return new QueueDto.Response(token, 0L, 0L, true);
        }

        Double score = redisTemplate.opsForZSet().score(WAITING_QUEUE_KEY, email);
        if (score == null) {
            redisTemplate.opsForZSet().add(WAITING_QUEUE_KEY, email, System.currentTimeMillis());
        }

        redisTemplate.opsForHash().put(TOKEN_MAP_KEY, token, email);

        Long rank = redisTemplate.opsForZSet().rank(WAITING_QUEUE_KEY, email);
        long position = (rank != null) ? (rank + 1) : 1L;
        long estimatedWaitTime = (rank != null) ? (rank * 2) : 0L;

        return new QueueDto.Response(token, position, estimatedWaitTime, false);
    }

    public QueueDto.Response getStatus(String token, String email) {
        String mappedEmail = (String) redisTemplate.opsForHash().get(TOKEN_MAP_KEY, token);
        if (mappedEmail == null || !mappedEmail.equals(email)) {
            return new QueueDto.Response(token, -1L, 0L, false);
        }

        Boolean isAllowed = redisTemplate.opsForSet().isMember(ALLOWED_USERS_KEY, email);
        if (Boolean.TRUE.equals(isAllowed)) {
            return new QueueDto.Response(token, 0L, 0L, true);
        }

        Long rank = redisTemplate.opsForZSet().rank(WAITING_QUEUE_KEY, email);
        if (rank == null) {
            return new QueueDto.Response(token, -1L, 0L, false);
        }

        long position = rank + 1;
        long estimatedWaitTime = rank * 2;
        return new QueueDto.Response(token, position, estimatedWaitTime, false);
    }

    public void authenticate(long maxPoolSize, long poolSize) {
        Long allowedCount = redisTemplate.opsForSet().size(ALLOWED_USERS_KEY);
        if (allowedCount == null) {
            allowedCount = 0L;
        }

        if (allowedCount >= maxPoolSize) {
            return;
        }

        long spacesLeft = maxPoolSize - allowedCount;
        long batchSize = Math.min(poolSize, spacesLeft);

        if (batchSize <= 0) {
            return;
        }

        Set<String> range = redisTemplate.opsForZSet().range(WAITING_QUEUE_KEY, 0, batchSize - 1);
        if (range != null && !range.isEmpty()) {
            for (String email : range) {
                redisTemplate.opsForSet().add(ALLOWED_USERS_KEY, email);
                redisTemplate.opsForZSet().remove(WAITING_QUEUE_KEY, email);
            }
        }
    }

    public Map<String, Object> getQueueStats() {
        Long waitingCount = redisTemplate.opsForZSet().zCard(WAITING_QUEUE_KEY);
        if (waitingCount == null) {
            waitingCount = 0L;
        }
        long estimatedWaitTime = waitingCount * 2;
        return Map.of(
            "waitingCount", waitingCount,
            "estimatedWaitTime", estimatedWaitTime
        );
    }

    public void clear(String email) {
        redisTemplate.opsForSet().remove(ALLOWED_USERS_KEY, email);
        redisTemplate.opsForZSet().remove(WAITING_QUEUE_KEY, email);
        Set<Object> keys = redisTemplate.opsForHash().keys(TOKEN_MAP_KEY);
        for (Object key : keys) {
            String val = (String) redisTemplate.opsForHash().get(TOKEN_MAP_KEY, key);
            if (email.equals(val)) {
                redisTemplate.opsForHash().delete(TOKEN_MAP_KEY, key);
            }
        }
    }
}
