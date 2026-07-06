package com.example.rediswaitting.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
public class UserSaveDto {
    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class Request {
        private String userId;
        private String password;
        private String name;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @Builder
    public static class Response {
        private LocalDateTime times;
    }
}
