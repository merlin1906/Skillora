package com.skillora.repository;

import com.skillora.entity.Freelancer;
import com.skillora.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    Optional<Review> findByProjectId(Long projectId);
    List<Review> findByFreelancer(Freelancer freelancer);
}
