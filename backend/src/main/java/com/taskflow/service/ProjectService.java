package com.taskflow.service;

import com.taskflow.dto.ProjectDTOs.*;
import com.taskflow.dto.TaskDTOs.UserSummary;
import com.taskflow.exception.GlobalExceptionHandler.*;
import com.taskflow.model.*;
import com.taskflow.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final TaskRepository taskRepository;

    public Page<ProjectResponse> getUserProjects(UUID userId, Pageable pageable) {
        return projectRepository.findProjectsByMemberOrOwner(userId, pageable)
            .map(this::toResponse);
    }

    public ProjectResponse getProject(UUID projectId) {
        return toResponse(findById(projectId));
    }

    public ProjectResponse createProject(CreateProjectRequest request, UUID ownerId) {
        User owner = userRepository.findById(ownerId)
            .orElseThrow(() -> new ResourceNotFoundException("User", "id", ownerId));

        Project project = Project.builder()
            .name(request.getName())
            .description(request.getDescription())
            .color(request.getColor() != null ? request.getColor() : "#6366f1")
            .owner(owner)
            .dueDate(request.getDueDate())
            .status(Project.ProjectStatus.ACTIVE)
            .members(new HashSet<>(Set.of(owner)))
            .build();

        return toResponse(projectRepository.save(project));
    }

    public ProjectResponse updateProject(UUID projectId, CreateProjectRequest request, UUID currentUserId) {
        Project project = findById(projectId);
        assertOwnerOrAdmin(project, currentUserId);

        if (request.getName() != null)        project.setName(request.getName());
        if (request.getDescription() != null) project.setDescription(request.getDescription());
        if (request.getColor() != null)       project.setColor(request.getColor());
        if (request.getDueDate() != null)     project.setDueDate(request.getDueDate());

        return toResponse(projectRepository.save(project));
    }

    public void addMember(UUID projectId, UUID userId, UUID currentUserId) {
        Project project = findById(projectId);
        assertOwnerOrAdmin(project, currentUserId);
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        project.getMembers().add(user);
        projectRepository.save(project);
    }

    public void removeMember(UUID projectId, UUID userId, UUID currentUserId) {
        Project project = findById(projectId);
        assertOwnerOrAdmin(project, currentUserId);
        if (project.getOwner().getId().equals(userId)) {
            throw new BusinessException("Cannot remove the project owner");
        }
        project.getMembers().removeIf(m -> m.getId().equals(userId));
        projectRepository.save(project);
    }

    public void archiveProject(UUID projectId, UUID currentUserId) {
        Project project = findById(projectId);
        assertOwnerOrAdmin(project, currentUserId);
        project.setStatus(Project.ProjectStatus.ARCHIVED);
        projectRepository.save(project);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────
    private Project findById(UUID id) {
        return projectRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Project", "id", id));
    }

    private void assertOwnerOrAdmin(Project project, UUID userId) {
        if (!project.getOwner().getId().equals(userId)) {
            User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
            boolean isAdmin = user.getRoles().stream()
                .anyMatch(r -> r.getName() == com.taskflow.model.Role.RoleName.ROLE_ADMIN);
            if (!isAdmin) throw new AccessDeniedException("Not authorized to modify this project");
        }
    }

    public ProjectResponse toResponse(Project project) {
        List<Object[]> statusCounts = taskRepository.countGroupByStatusForProject(project.getId());
        Map<String, Long> tasksByStatus = new LinkedHashMap<>();
        long total = 0, completed = 0;
        for (Object[] row : statusCounts) {
            String status = ((Task.TaskStatus) row[0]).name();
            long count = (Long) row[1];
            tasksByStatus.put(status, count);
            total += count;
            if (status.equals("DONE")) completed = count;
        }

        return ProjectResponse.builder()
            .id(project.getId())
            .name(project.getName())
            .description(project.getDescription())
            .status(project.getStatus().name())
            .color(project.getColor())
            .owner(UserSummary.builder()
                .id(project.getOwner().getId())
                .username(project.getOwner().getUsername())
                .fullName(project.getOwner().getFullName())
                .avatarUrl(project.getOwner().getAvatarUrl())
                .build())
            .dueDate(project.getDueDate())
            .totalTasks((int) total)
            .completedTasks((int) completed)
            .memberCount(project.getMembers().size())
            .tasksByStatus(tasksByStatus)
            .createdAt(project.getCreatedAt())
            .updatedAt(project.getUpdatedAt())
            .build();
    }
}
