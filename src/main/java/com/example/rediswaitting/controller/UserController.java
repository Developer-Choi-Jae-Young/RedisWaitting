package com.example.rediswaitting.controller;

import com.example.rediswaitting.dto.UserSaveDto;
import com.example.rediswaitting.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1")
public class UserController {
    private final UserService userService;

    @PostMapping("/auth/signup")
    public ResponseEntity<?> saveUser(@RequestBody UserSaveDto.Request request) {
        return ResponseEntity.status(HttpStatus.OK).body(userService.save(request));
    }
}
