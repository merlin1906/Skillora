package com.skillora.repository;

import com.skillora.entity.ApprovalStatus;
import com.skillora.entity.Freelancer;
import com.skillora.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FreelancerRepository extends JpaRepository<Freelancer, Long> {
    Optional<Freelancer> findByUser(User user);
    Optional<Freelancer> findByUserId(Long userId);
    List<Freelancer> findByApprovalStatus(ApprovalStatus status);
}
