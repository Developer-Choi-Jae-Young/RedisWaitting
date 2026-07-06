package com.example.rediswaitting.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
public class QueueDto {
    public static class Request {}
    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class Response {
        private String token;
        private Long position;
        private Long estimatedWaitTime;
        private boolean allowed;
    }
}
