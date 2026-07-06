package com.example.rediswaitting.controller;

import com.example.rediswaitting.dto.QueueDto;
import com.example.rediswaitting.service.QueueService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1")
public class WaittingController {
    private final QueueService queueService;

    @PostMapping("/queue/join")
    public ResponseEntity<?> joinQueue(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        if (email == null || email.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "이메일이 누락되었습니다."));
        }

        QueueDto.Response response = queueService.join(email);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/queue/status")
    public ResponseEntity<?> getQueueStatus(@RequestParam("token") String token, @RequestParam("email") String email, HttpServletRequest httpRequest) {
        if (token == null || email == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "파라미터가 누락되었습니다."));
        }
        
        QueueDto.Response response = queueService.getStatus(token, email);

        if (response.isAllowed()) {
            HttpSession session = httpRequest.getSession(true);
            session.setAttribute("QUEUE_PASS", true);
        }
        
        return ResponseEntity.ok(response);
    }

    @GetMapping("/queue/stats")
    public ResponseEntity<?> getQueueStats() {
        return ResponseEntity.ok(queueService.getQueueStats());
    }

    @PostMapping("/queue/clear")
    public ResponseEntity<?> clearQueue(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        if (email != null) {
            queueService.clear(email);
        }
        return ResponseEntity.ok(Map.of("success", true));
    }
}
