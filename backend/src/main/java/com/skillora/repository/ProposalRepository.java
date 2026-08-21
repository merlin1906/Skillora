package com.skillora.repository;

import com.skillora.entity.Freelancer;
import com.skillora.entity.Project;
import com.skillora.entity.Proposal;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProposalRepository extends JpaRepository<Proposal, Long> {
    List<Proposal> findByProject(Project project);
    List<Proposal> findByFreelancer(Freelancer freelancer);
}
