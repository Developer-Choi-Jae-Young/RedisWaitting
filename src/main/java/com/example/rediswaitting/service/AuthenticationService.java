package com.example.rediswaitting.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthenticationService {
    private final StringRedisTemplate redisTemplate;
    private static final String AUTHENTICATED_KEY = "QUEUE::AUTHENTICATED";

    public void addAll(String[] tokens) {
        redisTemplate.opsForSet().add(AUTHENTICATED_KEY, tokens);
    }

    public boolean exists(String token) {
        Boolean result = redisTemplate.opsForSet().isMember(AUTHENTICATED_KEY, token);
        return result != null && result;
    }

    public void removeToken(String token) {
        redisTemplate.opsForSet().remove(AUTHENTICATED_KEY, token);
    }

    public Long getSize() {
        return redisTemplate.opsForSet().size(AUTHENTICATED_KEY);
    }
}
