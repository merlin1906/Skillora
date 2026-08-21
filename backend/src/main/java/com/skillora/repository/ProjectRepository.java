package com.skillora.repository;

import com.skillora.entity.Client;
import com.skillora.entity.Project;
import com.skillora.entity.ProjectStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByClient(Client client);
    List<Project> findByStatus(ProjectStatus status);
    long countByStatus(ProjectStatus status);
}
