package com.taskflow.dto;

import com.taskflow.model.Task;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

// ── Auth DTOs ────────────────────────────────────────────────
public class AuthDTOs {

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class RegisterRequest {
        @NotBlank @Email
        private String email;

        @NotBlank @Size(min = 3, max = 50)
        @Pattern(regexp = "^[a-zA-Z0-9_-]+$", message = "Username can only contain letters, numbers, _ and -")
        private String username;

        @NotBlank @Size(min = 8, max = 100)
        @Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).*$",
                 message = "Password must have at least one uppercase, lowercase, and digit")
        private String password;

        @NotBlank @Size(max = 200)
        private String fullName;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class LoginRequest {
        @NotBlank
        private String usernameOrEmail;

        @NotBlank
        private String password;
    }

    @Data @Builder
    public static class AuthResponse {
        private String accessToken;
        private String refreshToken;
        private String tokenType;
        private long expiresIn;
        private UserDTOs.UserResponse user;
    }

    @Data @NoArgsConstructor @AllArgsConstructor
    public static class RefreshTokenRequest {
        @NotBlank
        private String refreshToken;
    }
}

// ── User DTOs ─────────────────────────────────────────────────
class UserDTOsPlaceholder {} // keep in separate file; see UserDTOs.java

// ── Task DTOs ─────────────────────────────────────────────────
public class TaskDTOs {

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class CreateTaskRequest {
        @NotBlank @Size(max = 500)
        private String title;

        private String description;

        private Task.Priority priority;

        private UUID projectId;
        private UUID assigneeId;
        private UUID parentId;

        private Instant dueDate;
        private BigDecimal estimatedHours;
        private Set<String> tags;
    }

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class UpdateTaskRequest {
        @Size(max = 500)
        private String title;
        private String description;
        private Task.TaskStatus status;
        private Task.Priority priority;
        private UUID assigneeId;
        private Instant dueDate;
        private BigDecimal estimatedHours;
        private BigDecimal actualHours;
        private Set<String> tags;
        private Integer orderIndex;
    }

    @Data @Builder
    public static class TaskResponse {
        private UUID id;
        private String title;
        private String description;
        private Task.TaskStatus status;
        private Task.Priority priority;
        private UUID projectId;
        private String projectName;
        private UserSummary assignee;
        private UserSummary reporter;
        private Instant dueDate;
        private BigDecimal estimatedHours;
        private BigDecimal actualHours;
        private Integer orderIndex;
        private Set<String> tags;
        private int commentCount;
        private int subtaskCount;
        private Instant createdAt;
        private Instant updatedAt;
    }

    @Data @Builder
    public static class UserSummary {
        private UUID id;
        private String username;
        private String fullName;
        private String avatarUrl;
    }
}

// ── Project DTOs ──────────────────────────────────────────────
public class ProjectDTOs {

    @Data @NoArgsConstructor @AllArgsConstructor @Builder
    public static class CreateProjectRequest {
        @NotBlank @Size(max = 200)
        private String name;

        private String description;

        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Color must be a valid hex color")
        private String color;

        private LocalDate dueDate;
    }

    @Data @Builder
    public static class ProjectResponse {
        private UUID id;
        private String name;
        private String description;
        private String status;
        private String color;
        private TaskDTOs.UserSummary owner;
        private LocalDate dueDate;
        private int totalTasks;
        private int completedTasks;
        private int memberCount;
        private Map<String, Long> tasksByStatus;
        private Instant createdAt;
        private Instant updatedAt;
    }
}

// ── Dashboard DTOs ────────────────────────────────────────────
public class DashboardDTOs {

    @Data @Builder
    public static class DashboardStats {
        private long totalProjects;
        private long activeProjects;
        private long totalTasks;
        private long myOpenTasks;
        private long overdueTasks;
        private long completedThisWeek;
        private List<TaskDTOs.TaskResponse> recentTasks;
        private List<ProjectDTOs.ProjectResponse> recentProjects;
        private Map<String, Long> tasksByPriority;
    }
}
