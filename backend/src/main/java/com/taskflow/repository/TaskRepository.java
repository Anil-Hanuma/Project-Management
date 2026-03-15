package com.taskflow.repository;

import com.taskflow.model.Task;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface TaskRepository extends JpaRepository<Task, UUID> {

    Page<Task> findByProjectId(UUID projectId, Pageable pageable);

    Page<Task> findByAssigneeId(UUID assigneeId, Pageable pageable);

    List<Task> findByProjectIdAndStatus(UUID projectId, Task.TaskStatus status);

    @Query("SELECT t FROM Task t WHERE t.assignee.id = :userId AND t.status NOT IN ('DONE','CANCELLED') " +
           "ORDER BY t.priority DESC, t.dueDate ASC NULLS LAST")
    List<Task> findActiveTasksByAssignee(UUID userId);

    @Query("SELECT t FROM Task t WHERE t.dueDate BETWEEN :from AND :to AND t.status NOT IN ('DONE','CANCELLED')")
    List<Task> findTasksDueBetween(Instant from, Instant to);

    @Query("SELECT t FROM Task t WHERE t.project.id = :projectId AND " +
           "(LOWER(t.title) LIKE LOWER(CONCAT('%',:q,'%')) OR LOWER(t.description) LIKE LOWER(CONCAT('%',:q,'%')))")
    Page<Task> searchInProject(UUID projectId, String q, Pageable pageable);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.project.id = :projectId AND t.status = :status")
    long countByProjectAndStatus(UUID projectId, Task.TaskStatus status);

    @Query("SELECT t.status AS status, COUNT(t) AS count FROM Task t WHERE t.project.id = :projectId GROUP BY t.status")
    List<Object[]> countGroupByStatusForProject(UUID projectId);
}
