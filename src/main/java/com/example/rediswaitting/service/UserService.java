package com.example.rediswaitting.service;

import com.example.rediswaitting.dto.UserSaveDto;
import com.example.rediswaitting.entity.User;
import com.example.rediswaitting.entity.UserDetail;
import com.example.rediswaitting.entity.UserRole;
import com.example.rediswaitting.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class UserService implements UserDetailsService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = userRepository.findByUserId(username).orElseThrow(() -> new UsernameNotFoundException("User not found"));
        return new UserDetail(user);
    }

    @Transactional
    public UserSaveDto.Response save(UserSaveDto.Request request) {
        User user = User.builder().userId(request.getUserId()).password(passwordEncoder.encode(request.getPassword())).name(request.getName()).role(UserRole.USER).build();
        userRepository.save(user);
        return UserSaveDto.Response.builder().times(LocalDateTime.now()).build();
    }
}
