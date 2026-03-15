package com.taskflow.dto;

import lombok.*;
import java.time.Instant;
import java.util.*;

public class UserDTOs {

    @Data @Builder
    public static class UserResponse {
        private UUID id;
        private String email;
        private String username;
        private String fullName;
        private String avatarUrl;
        private boolean isActive;
        private Set<String> roles;
        private Instant lastLogin;
        private Instant createdAt;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class UpdateProfileRequest {
        private String fullName;
        private String avatarUrl;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class ChangePasswordRequest {
        private String currentPassword;
        private String newPassword;
    }
}
