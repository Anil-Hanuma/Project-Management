package com.taskflow.service;

import com.taskflow.dto.AuthDTOs.*;
import com.taskflow.dto.UserDTOs;
import com.taskflow.exception.GlobalExceptionHandler.*;
import com.taskflow.model.*;
import com.taskflow.repository.*;
import com.taskflow.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ConflictException("Email already registered: " + request.getEmail());
        }
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new ConflictException("Username already taken: " + request.getUsername());
        }

        Role userRole = roleRepository.findByName(Role.RoleName.ROLE_USER)
            .orElseThrow(() -> new RuntimeException("Default role not found"));

        User user = User.builder()
            .email(request.getEmail())
            .username(request.getUsername())
            .password(passwordEncoder.encode(request.getPassword()))
            .fullName(request.getFullName())
            .isActive(true)
            .roles(Set.of(userRole))
            .build();

        user = userRepository.save(user);
        log.info("New user registered: {}", user.getEmail());

        return buildAuthResponse(user.getId().toString(), toUserResponse(user));
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(
                request.getUsernameOrEmail(), request.getPassword()));

        String userId = authentication.getName(); // principal is userId string
        User user = userRepository.findById(UUID.fromString(userId))
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        userRepository.updateLastLogin(user.getId(), Instant.now());
        log.info("User logged in: {}", user.getEmail());

        return buildAuthResponse(userId, toUserResponse(user));
    }

    public AuthResponse refreshToken(RefreshTokenRequest request) {
        if (!tokenProvider.validateToken(request.getRefreshToken())) {
            throw new BusinessException("Invalid or expired refresh token");
        }
        String userId = tokenProvider.getUserIdFromToken(request.getRefreshToken());
        User user = userRepository.findById(UUID.fromString(userId))
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return buildAuthResponse(userId, toUserResponse(user));
    }

    private AuthResponse buildAuthResponse(String userId, UserDTOs.UserResponse userResponse) {
        return AuthResponse.builder()
            .accessToken(tokenProvider.generateAccessToken(userId))
            .refreshToken(tokenProvider.generateRefreshToken(userId))
            .tokenType("Bearer")
            .expiresIn(tokenProvider.getJwtExpirationMs() / 1000)
            .user(userResponse)
            .build();
    }

    private UserDTOs.UserResponse toUserResponse(User user) {
        return UserDTOs.UserResponse.builder()
            .id(user.getId())
            .email(user.getEmail())
            .username(user.getUsername())
            .fullName(user.getFullName())
            .avatarUrl(user.getAvatarUrl())
            .isActive(user.isActive())
            .roles(user.getRoles().stream()
                .map(r -> r.getName().name()).collect(java.util.stream.Collectors.toSet()))
            .lastLogin(user.getLastLogin())
            .createdAt(user.getCreatedAt())
            .build();
    }
}
