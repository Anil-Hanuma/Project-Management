package com.taskflow.repository;

import com.taskflow.model.TaskComment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface TaskCommentRepository extends JpaRepository<TaskComment, UUID> {
    Page<TaskComment> findByTaskIdOrderByCreatedAtAsc(UUID taskId, Pageable pageable);
    long countByTaskId(UUID taskId);
}
