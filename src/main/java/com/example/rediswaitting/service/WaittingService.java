package com.example.rediswaitting.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ZSetOperations;
import org.springframework.stereotype.Service;

import java.util.Set;

@Service
@RequiredArgsConstructor
public class WaittingService {
    private final StringRedisTemplate redisTemplate;
    private static final String WAITING_KEY = "QUEUE::WAITING";

    public void add(String token) {
        redisTemplate.opsForZSet().add(WAITING_KEY, token, System.currentTimeMillis());
    }

    public Long getRank(String token) {
        Long rank = redisTemplate.opsForZSet().rank(WAITING_KEY, token);
        return rank != null ? rank + 1 : null;
    }

    public Set<ZSetOperations.TypedTuple<String>> popMinIfExists(long size) {
        if (getSize() < 1) return null;
        Set<ZSetOperations.TypedTuple<String>> tupleSet = redisTemplate.opsForZSet().popMin(WAITING_KEY, size);
        return tupleSet;
    }

    public void removeToken(String token) {
        redisTemplate.opsForZSet().remove(WAITING_KEY, token);
    }

    public Long getSize() {
        return redisTemplate.opsForZSet().size(WAITING_KEY);
    }
}
