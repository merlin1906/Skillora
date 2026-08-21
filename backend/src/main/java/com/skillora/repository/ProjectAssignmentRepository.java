package com.skillora.repository;

import com.skillora.entity.Freelancer;
import com.skillora.entity.Project;
import com.skillora.entity.ProjectAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectAssignmentRepository
        extends JpaRepository<ProjectAssignment, Long> {

    Optional<ProjectAssignment> findByProject(Project project);

    List<ProjectAssignment> findByFreelancer(Freelancer freelancer);
}