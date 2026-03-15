package com.taskflow.service;

import com.taskflow.dto.DashboardDTOs.DashboardStats;
import com.taskflow.model.Task;
import com.taskflow.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;
    private final ProjectService projectService;
    private final TaskService taskService;

    public DashboardStats getStats(UUID userId) {
        Instant now = Instant.now();
        Instant weekAgo = now.minus(7, ChronoUnit.DAYS);
        Instant weekAhead = now.plus(7, ChronoUnit.DAYS);

        var activeProjects = projectRepository.findActiveProjectsByUser(userId);
        var myOpenTasks = taskRepository.findActiveTasksByAssignee(userId);
        var overdueTasks = myOpenTasks.stream()
            .filter(t -> t.getDueDate() != null && t.getDueDate().isBefore(now))
            .count();
        var completedThisWeek = taskRepository.findTasksDueBetween(weekAgo, now).stream()
            .filter(t -> t.getStatus() == Task.TaskStatus.DONE)
            .count();

        var recentTasks = taskRepository.findByAssigneeId(userId,
            PageRequest.of(0, 5, Sort.by(Sort.Direction.DESC, "updatedAt")))
            .stream().map(taskService::toResponse).collect(Collectors.toList());

        var recentProjects = activeProjects.stream()
            .limit(5)
            .map(projectService::toResponse)
            .collect(Collectors.toList());

        Map<String, Long> tasksByPriority = myOpenTasks.stream()
            .collect(Collectors.groupingBy(t -> t.getPriority().name(), Collectors.counting()));

        return DashboardStats.builder()
            .totalProjects((long) activeProjects.size())
            .activeProjects((long) activeProjects.size())
            .totalTasks(myOpenTasks.size() + completedThisWeek)
            .myOpenTasks(myOpenTasks.size())
            .overdueTasks(overdueTasks)
            .completedThisWeek(completedThisWeek)
            .recentTasks(recentTasks)
            .recentProjects(recentProjects)
            .tasksByPriority(tasksByPriority)
            .build();
    }
}
