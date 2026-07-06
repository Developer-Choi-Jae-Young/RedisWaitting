package com.example.rediswaitting;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@SpringBootApplication
public class RedisWaittingApplication {

    public static void main(String[] args) {
        SpringApplication.run(RedisWaittingApplication.class, args);
    }

}
