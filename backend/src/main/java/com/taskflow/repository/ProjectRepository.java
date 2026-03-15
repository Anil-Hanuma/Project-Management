package com.taskflow.repository;

import com.taskflow.model.Project;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ProjectRepository extends JpaRepository<Project, UUID> {

    Page<Project> findByOwnerId(UUID ownerId, Pageable pageable);

    @Query("SELECT DISTINCT p FROM Project p LEFT JOIN p.members m " +
           "WHERE p.owner.id = :userId OR m.id = :userId")
    Page<Project> findProjectsByMemberOrOwner(UUID userId, Pageable pageable);

    @Query("SELECT DISTINCT p FROM Project p LEFT JOIN p.members m " +
           "WHERE (p.owner.id = :userId OR m.id = :userId) AND p.status = 'ACTIVE'")
    List<Project> findActiveProjectsByUser(UUID userId);

    boolean existsByNameAndOwnerId(String name, UUID ownerId);
}
