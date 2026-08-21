package com.skillora.repository;

import com.skillora.entity.Project;
import com.skillora.entity.ProjectFile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProjectFileRepository extends JpaRepository<ProjectFile, Long> {
    List<ProjectFile> findByProject(Project project);
}
