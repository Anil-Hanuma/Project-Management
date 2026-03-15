package com.taskflow.service;

import com.taskflow.dto.TaskDTOs.*;
import com.taskflow.exception.GlobalExceptionHandler.*;
import com.taskflow.model.*;
import com.taskflow.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class TaskService {

    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final TaskCommentRepository commentRepository;

    public Page<TaskResponse> getProjectTasks(UUID projectId, Pageable pageable) {
        return taskRepository.findByProjectId(projectId, pageable).map(this::toResponse);
    }

    public Page<TaskResponse> getMyTasks(UUID userId, Pageable pageable) {
        return taskRepository.findByAssigneeId(userId, pageable).map(this::toResponse);
    }

    public TaskResponse getTask(UUID taskId) {
        return toResponse(findById(taskId));
    }

    public TaskResponse createTask(CreateTaskRequest request, UUID reporterId) {
        User reporter = userRepository.findById(reporterId)
            .orElseThrow(() -> new ResourceNotFoundException("User", "id", reporterId));

        Task task = Task.builder()
            .title(request.getTitle())
            .description(request.getDescription())
            .priority(request.getPriority() != null ? request.getPriority() : Task.Priority.MEDIUM)
            .reporter(reporter)
            .dueDate(request.getDueDate())
            .estimatedHours(request.getEstimatedHours())
            .tags(request.getTags() != null ? request.getTags() : new java.util.HashSet<>())
            .build();

        if (request.getProjectId() != null) {
            Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Project", "id", request.getProjectId()));
            task.setProject(project);
        }
        if (request.getAssigneeId() != null) {
            User assignee = userRepository.findById(request.getAssigneeId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getAssigneeId()));
            task.setAssignee(assignee);
        }
        if (request.getParentId() != null) {
            Task parent = findById(request.getParentId());
            task.setParent(parent);
        }

        return toResponse(taskRepository.save(task));
    }

    public TaskResponse updateTask(UUID taskId, UpdateTaskRequest request, UUID currentUserId) {
        Task task = findById(taskId);

        if (request.getTitle() != null)       task.setTitle(request.getTitle());
        if (request.getDescription() != null) task.setDescription(request.getDescription());
        if (request.getStatus() != null)      task.setStatus(request.getStatus());
        if (request.getPriority() != null)    task.setPriority(request.getPriority());
        if (request.getDueDate() != null)     task.setDueDate(request.getDueDate());
        if (request.getEstimatedHours() != null) task.setEstimatedHours(request.getEstimatedHours());
        if (request.getActualHours() != null)    task.setActualHours(request.getActualHours());
        if (request.getTags() != null)        task.setTags(request.getTags());
        if (request.getOrderIndex() != null)  task.setOrderIndex(request.getOrderIndex());

        if (request.getAssigneeId() != null) {
            User assignee = userRepository.findById(request.getAssigneeId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getAssigneeId()));
            task.setAssignee(assignee);
        }

        return toResponse(taskRepository.save(task));
    }

    public void deleteTask(UUID taskId, UUID currentUserId) {
        Task task = findById(taskId);
        taskRepository.delete(task);
    }

    // ── Comments ─────────────────────────────────────────────────────────────
    public CommentResponse addComment(UUID taskId, String content, UUID authorId) {
        Task task = findById(taskId);
        User author = userRepository.findById(authorId)
            .orElseThrow(() -> new ResourceNotFoundException("User", "id", authorId));

        TaskComment comment = TaskComment.builder()
            .task(task)
            .author(author)
            .content(content)
            .build();

        TaskComment saved = commentRepository.save(comment);
        return CommentResponse.builder()
            .id(saved.getId())
            .content(saved.getContent())
            .author(toUserSummary(author))
            .createdAt(saved.getCreatedAt())
            .build();
    }

    // ── Helpers ───────────────────────────────────────────────────────────────
    private Task findById(UUID id) {
        return taskRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Task", "id", id));
    }

    public TaskResponse toResponse(Task task) {
        return TaskResponse.builder()
            .id(task.getId())
            .title(task.getTitle())
            .description(task.getDescription())
            .status(task.getStatus())
            .priority(task.getPriority())
            .projectId(task.getProject() != null ? task.getProject().getId() : null)
            .projectName(task.getProject() != null ? task.getProject().getName() : null)
            .assignee(task.getAssignee() != null ? toUserSummary(task.getAssignee()) : null)
            .reporter(toUserSummary(task.getReporter()))
            .dueDate(task.getDueDate())
            .estimatedHours(task.getEstimatedHours())
            .actualHours(task.getActualHours())
            .orderIndex(task.getOrderIndex())
            .tags(task.getTags())
            .commentCount((int) commentRepository.countByTaskId(task.getId()))
            .subtaskCount(task.getSubtasks().size())
            .createdAt(task.getCreatedAt())
            .updatedAt(task.getUpdatedAt())
            .build();
    }

    private UserSummary toUserSummary(User user) {
        return UserSummary.builder()
            .id(user.getId())
            .username(user.getUsername())
            .fullName(user.getFullName())
            .avatarUrl(user.getAvatarUrl())
            .build();
    }

    // ── Inner DTO ─────────────────────────────────────────────────────────────
    @lombok.Data @lombok.Builder
    public static class CommentResponse {
        private UUID id;
        private String content;
        private UserSummary author;
        private java.time.Instant createdAt;
    }
}
