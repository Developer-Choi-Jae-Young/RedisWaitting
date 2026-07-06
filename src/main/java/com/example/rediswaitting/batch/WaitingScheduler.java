package com.example.rediswaitting.batch;

import com.example.rediswaitting.service.QueueService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.Set;

@Component
@RequiredArgsConstructor
public class WaitingScheduler {
    private final QueueService queueService;

    private static final long POOL_SIZE = 10;
    private static final long MAX_POOL_SIZE = 100;

    @Scheduled(fixedDelay = 10000)
    public void queueScheduler() {
        queueService.authenticate(MAX_POOL_SIZE, POOL_SIZE);
    }
}
