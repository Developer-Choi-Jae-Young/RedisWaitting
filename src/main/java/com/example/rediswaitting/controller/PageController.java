package com.example.rediswaitting.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class PageController {

    @GetMapping("/")
    public String index() {return "redirect:/entry";}

    @GetMapping("/login")
    public String loginPage() {
        return "forward:/index.html";
    }

    @GetMapping("/entry")
    public String entryPage() {
        return "forward:/entry.html";
    }

    @GetMapping("/booking")
    public String bookingPage() {
        return "forward:/booking.html";
    }
}
