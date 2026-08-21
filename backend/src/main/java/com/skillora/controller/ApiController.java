package com.skillora.controller;

import com.skillora.dto.ApiResponse;
import com.skillora.entity.*;
import com.skillora.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api")
public class ApiController {

    private final UserRepository users;
    private final ClientRepository clients;
    private final FreelancerRepository freelancers;
    private final CategoryRepository categories;
    private final ProjectRepository projects;
    private final ProposalRepository proposals;
    private final ProjectAssignmentRepository assignments;
    private final ProjectFileRepository files;
    private final PaymentRepository payments;
    private final ReviewRepository reviews;
    private final NotificationRepository notifications;
    private final ComplaintRepository complaints;
    private final MessageRepository messages;

    private User currentUser(Authentication a) {
        return users.findByEmail(a.getName()).orElseThrow();
    }

    private Map<String, Object> user(User u) {
        return Map.of(
                "id", u.getId(),
                "name", u.getName(),
                "email", u.getEmail(),
                "phone", u.getPhone() == null ? "" : u.getPhone(),
                "role", u.getRole().name(),
                "status", u.getStatus().name()
        );
    }

    private Map<String, Object> project(Project p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("title", p.getTitle());
        m.put("description", p.getDescription());
        m.put("requiredSkills", p.getRequiredSkills());
        m.put("budget", p.getBudget());
        m.put("deadline", p.getDeadline());
        m.put("projectType", p.getProjectType());
        m.put("status", p.getStatus().name());
        m.put("createdAt", p.getCreatedAt());
        m.put("clientId", p.getClient().getId());
        m.put("clientName", p.getClient().getUser().getName());
        m.put("categoryId", p.getCategory() == null ? null : p.getCategory().getId());
        m.put(
                "categoryName",
                p.getCategory() == null
                        ? "Uncategorized"
                        : p.getCategory().getCategoryName()
        );
        return m;
    }

    @GetMapping("/me")
    public ApiResponse<?> me(Authentication a) {
        User u = currentUser(a);
        return ApiResponse.ok("User", user(u));
    }

    @GetMapping("/categories")
    public ApiResponse<?> cats() {
        return ApiResponse.ok("Categories", categories.findAll());
    }

    @PostMapping("/categories")
    public ApiResponse<?> addCat(@RequestBody Map<String, String> b) {
        Category c = Category.builder()
                .categoryName(b.get("categoryName"))
                .description(b.get("description"))
                .build();

        return ApiResponse.ok("Category created", categories.save(c));
    }

    @DeleteMapping("/categories/{id}")
    public ApiResponse<?> delCat(@PathVariable Long id) {
        categories.deleteById(id);
        return ApiResponse.ok("Category deleted");
    }

    @GetMapping("/projects")
    public ApiResponse<?> allProjects() {
        return ApiResponse.ok(
                "Projects",
                projects.findAll().stream()
                        .map(this::project)
                        .toList()
        );
    }

    @Transactional
    @GetMapping("/projects/{id}")
    public ApiResponse<?> oneProject(@PathVariable Long id) {
        Project p = projects.findById(id).orElseThrow();

        return ApiResponse.ok(
                "Project",
                project(p)
        );
    }

    @PostMapping("/projects")
    public ApiResponse<?> create(
            @RequestBody Map<String, Object> b,
            Authentication a
    ) {
        User u = currentUser(a);
        Client c = clients.findByUser(u).orElseThrow();

        Category cat = b.get("categoryId") == null
                ? null
                : categories.findById(
                        Long.valueOf(b.get("categoryId").toString())
                ).orElse(null);

        Project p = Project.builder()
                .client(c)
                .category(cat)
                .title((String) b.get("title"))
                .description((String) b.get("description"))
                .requiredSkills((String) b.get("requiredSkills"))
                .budget(Double.valueOf(b.get("budget").toString()))
                .deadline(LocalDate.parse((String) b.get("deadline")))
                .projectType((String) b.get("projectType"))
                .build();

        return ApiResponse.ok(
                "Project created",
                project(projects.save(p))
        );
    }

    @PutMapping("/projects/{id}")
    public ApiResponse<?> update(
            @PathVariable Long id,
            @RequestBody Map<String, Object> b,
            Authentication a
    ) {
        Project p = projects.findById(id).orElseThrow();

        if (!p.getClient().getUser().getId()
                .equals(currentUser(a).getId())) {
            throw new RuntimeException("Forbidden");
        }

        if (b.get("title") != null)
            p.setTitle((String) b.get("title"));

        if (b.get("description") != null)
            p.setDescription((String) b.get("description"));

        if (b.get("budget") != null)
            p.setBudget(Double.valueOf(b.get("budget").toString()));

        if (b.get("deadline") != null)
            p.setDeadline(LocalDate.parse((String) b.get("deadline")));

        return ApiResponse.ok(
                "Project updated",
                project(projects.save(p))
        );
    }

    @DeleteMapping("/projects/{id}")
    public ApiResponse<?> delete(
            @PathVariable Long id,
            Authentication a
    ) {
        Project p = projects.findById(id).orElseThrow();

        if (!p.getClient().getUser().getId()
                .equals(currentUser(a).getId())) {
            throw new RuntimeException("Forbidden");
        }

        projects.delete(p);

        return ApiResponse.ok("Project deleted");
    }

    private Map<String, Object> proposal(Proposal p) {
        Map<String, Object> m = new LinkedHashMap<>();

        m.put("id", p.getId());
        m.put("projectId", p.getProject().getId());
        m.put("projectTitle", p.getProject().getTitle());
        m.put("freelancerId", p.getFreelancer().getId());
        m.put("freelancerName", p.getFreelancer().getUser().getName());
        m.put(
                "skills",
                Optional.ofNullable(p.getFreelancer().getSkills()).orElse("")
        );
        m.put("rating", p.getFreelancer().getRating());
        m.put("proposalDescription", p.getProposalDescription());
        m.put("bidAmount", p.getBidAmount());
        m.put("deliveryDays", p.getDeliveryDays());
        m.put("status", p.getStatus().name());

        return m;
    }

    @Transactional
    @GetMapping("/proposals/my")
    public ApiResponse<?> myProps(Authentication a) {
        Freelancer f = freelancers
                .findByUser(currentUser(a))
                .orElseThrow();

        return ApiResponse.ok(
                "Proposals",
                proposals.findByFreelancer(f)
                        .stream()
                        .map(this::proposal)
                        .toList()
        );
    }

    @Transactional
    @GetMapping("/projects/{id}/proposals")
    public ApiResponse<?> props(@PathVariable Long id) {
        Project p = projects.findById(id).orElseThrow();

        return ApiResponse.ok(
                "Proposals",
                proposals.findByProject(p)
                        .stream()
                        .map(this::proposal)
                        .toList()
        );
    }

    @Transactional
    @PostMapping("/proposals")
    public ApiResponse<?> submit(
            @RequestBody Map<String, Object> b,
            Authentication a
    ) {
        Freelancer f = freelancers
                .findByUser(currentUser(a))
                .orElseThrow();

        Project p = projects.findById(
                Long.valueOf(b.get("projectId").toString())
        ).orElseThrow();

        Proposal x = Proposal.builder()
                .project(p)
                .freelancer(f)
                .proposalDescription(
                        (String) b.get("proposalDescription")
                )
                .bidAmount(
                        Double.valueOf(b.get("bidAmount").toString())
                )
                .deliveryDays(
                        Integer.valueOf(b.get("deliveryDays").toString())
                )
                .build();

        Proposal saved = proposals.save(x);

        notifications.save(
                Notification.builder()
                        .user(p.getClient().getUser())
                        .message(
                                "New proposal from " +
                                f.getUser().getName() +
                                " for " +
                                p.getTitle()
                        )
                        .isRead(false)
                        .build()
        );

        return ApiResponse.ok(
                "Proposal submitted",
                proposal(saved)
        );
    }

    @Transactional
    @PutMapping("/proposals/{id}/accept")
    public ApiResponse<?> accept(
            @PathVariable Long id,
            Authentication a
    ) {
        Proposal x = proposals.findById(id).orElseThrow();

        if (!x.getProject()
                .getClient()
                .getUser()
                .getId()
                .equals(currentUser(a).getId())) {
            throw new RuntimeException("Forbidden");
        }

        List<Proposal> projectProposals =
                proposals.findByProject(x.getProject());

        for (Proposal q : projectProposals) {

            boolean selected = q.getId().equals(id);

            q.setStatus(
                    selected
                            ? ProposalStatus.ACCEPTED
                            : ProposalStatus.REJECTED
            );

            notifications.save(
                    Notification.builder()
                            .user(q.getFreelancer().getUser())
                            .message(
                                    selected
                                            ? "Your proposal for " +
                                              x.getProject().getTitle() +
                                              " was accepted by " +
                                              x.getProject().getClient().getUser().getName()
                                            : "Your proposal for " +
                                              x.getProject().getTitle() +
                                              " was not selected."
                            )
                            .isRead(false)
                            .build()
            );
        }

        x.getProject().setStatus(ProjectStatus.IN_PROGRESS);

        assignments.save(
                ProjectAssignment.builder()
                        .project(x.getProject())
                        .freelancer(x.getFreelancer())
                        .build()
        );

        proposals.saveAll(
                proposals.findByProject(x.getProject())
        );

        projects.save(x.getProject());

        return ApiResponse.ok(
                "Freelancer selected",
                proposal(x)
        );
    }

    @Transactional
    @PutMapping("/proposals/{id}/reject")
    public ApiResponse<?> reject(
            @PathVariable Long id,
            Authentication a
    ) {
        Proposal x = proposals.findById(id).orElseThrow();

        if (!x.getProject()
                .getClient()
                .getUser()
                .getId()
                .equals(currentUser(a).getId())) {
            throw new RuntimeException("Forbidden");
        }

        x.setStatus(ProposalStatus.REJECTED);

        Proposal saved = proposals.save(x);

        notifications.save(
                Notification.builder()
                        .user(x.getFreelancer().getUser())
                        .message(
                                "Your proposal for " +
                                x.getProject().getTitle() +
                                " was rejected by the client."
                        )
                        .isRead(false)
                        .build()
        );

        return ApiResponse.ok(
                "Proposal rejected",
                proposal(saved)
        );
    }

    @Transactional
    @GetMapping("/freelancers/{id}")
    public ApiResponse<?> freelancerProfile(
            @PathVariable Long id
    ) {
        Freelancer f = freelancers.findById(id).orElseThrow();

        Map<String, Object> profile =
                new LinkedHashMap<>(user(f.getUser()));

        profile.put("id", f.getId());
        profile.put("bio", Optional.ofNullable(f.getBio()).orElse(""));
        profile.put("skills", Optional.ofNullable(f.getSkills()).orElse(""));
        profile.put("experienceYears", f.getExperienceYears());
        profile.put("portfolio", Optional.ofNullable(f.getPortfolio()).orElse(""));
        profile.put("rating", f.getRating());
        profile.put(
                "approvalStatus",
                f.getApprovalStatus() == null ? "" : f.getApprovalStatus().name()
        );
        profile.put(
                "totalEarnings",
                f.getTotalEarnings() == null ? 0.0 : f.getTotalEarnings()
        );

        List<Map<String, Object>> completedProjects =
                assignments.findByFreelancer(f)
                        .stream()
                        .filter(a1 ->
                                a1.getProject() != null &&
                                a1.getProject().getStatus() == ProjectStatus.COMPLETED
                        )
                        .map(a1 -> {
                            Project cp = a1.getProject();

                            Map<String, Object> pm =
                                    new LinkedHashMap<>();

                            pm.put("id", cp.getId());
                            pm.put("title", cp.getTitle());
                            pm.put("description", cp.getDescription());
                            pm.put("budget", cp.getBudget());
                            pm.put("deadline", cp.getDeadline());
                            pm.put("status", cp.getStatus().name());
                            pm.put(
                                    "clientName",
                                    cp.getClient().getUser().getName()
                            );

                            return pm;
                        })
                        .toList();

        profile.put("completedProjects", completedProjects);
        profile.put("completedProjectsCount", completedProjects.size());

        return ApiResponse.ok(
                "Freelancer profile",
                profile
        );
    }

    @Transactional
    @GetMapping("/freelancers")
    public ApiResponse<?> fl() {
        return ApiResponse.ok(
                "Freelancers",
                freelancers.findAll()
                        .stream()
                        .map(f -> {
                            Map<String, Object> m =
                                    new LinkedHashMap<>(user(f.getUser()));

                            m.put("id", f.getId());
                            m.put("bio", f.getBio());
                            m.put("skills", f.getSkills());
                            m.put("experienceYears", f.getExperienceYears());
                            m.put("portfolio", f.getPortfolio());
                            m.put("rating", f.getRating());
                            m.put(
                                    "approvalStatus",
                                    f.getApprovalStatus().name()
                            );
                            m.put("totalEarnings", f.getTotalEarnings());

                            return m;
                        })
                        .toList()
        );
    }

    @Transactional
    @GetMapping("/freelancer/active-projects")
    public ApiResponse<?> freelancerActiveProjects(Authentication a) {
        User u = currentUser(a);

        Freelancer f = freelancers
                .findByUser(u)
                .orElseThrow();

        return ApiResponse.ok(
                "Active Projects",
                assignments.findByFreelancer(f)
                        .stream()
                        .filter(
                                x -> x.getStatus() ==
                                        ProjectStatus.IN_PROGRESS
                        )
                        .map(x -> project(x.getProject()))
                        .toList()
        );
    }

    @Transactional(readOnly = true)
    @GetMapping("/payments")
    public ApiResponse<?> pays(Authentication a) {

        User u = currentUser(a);

        List<Map<String, Object>> result =
                payments.findAll()
                        .stream()
                        .filter(p ->
                                u.getRole() == Role.ADMIN
                                        || (
                                            p.getClient() != null
                                            && p.getClient().getUser() != null
                                            && p.getClient().getUser().getId().equals(u.getId())
                                        )
                                        || (
                                            p.getFreelancer() != null
                                            && p.getFreelancer().getUser() != null
                                            && p.getFreelancer().getUser().getId().equals(u.getId())
                                        )
                        )
                        .map(p -> {
                            Map<String, Object> m =
                                    new LinkedHashMap<>();

                            m.put("id", p.getId());
                            m.put(
                                    "projectId",
                                    p.getProject() == null
                                            ? null
                                            : p.getProject().getId()
                            );
                            m.put(
                                    "projectTitle",
                                    p.getProject() == null
                                            ? "Unknown Project"
                                            : p.getProject().getTitle()
                            );
                            m.put(
                                    "client",
                                    p.getClient() == null ||
                                    p.getClient().getUser() == null
                                            ? ""
                                            : p.getClient().getUser().getName()
                            );
                            m.put(
                                    "freelancer",
                                    p.getFreelancer() == null ||
                                    p.getFreelancer().getUser() == null
                                            ? ""
                                            : p.getFreelancer().getUser().getName()
                            );
                            m.put("amount", p.getAmount());
                            m.put(
                                    "status",
                                    p.getPaymentStatus() == null
                                            ? ""
                                            : p.getPaymentStatus().name()
                            );
                            m.put(
                                    "transactionId",
                                    p.getTransactionId() == null
                                            ? ""
                                            : p.getTransactionId()
                            );
                            m.put(
                                    "paymentDate",
                                    p.getPaymentDate() == null
                                            ? ""
                                            : String.valueOf(p.getPaymentDate())
                            );

                            return m;
                        })
                        .toList();

        return ApiResponse.ok(
                "Payments",
                result
        );
    }

    @PostMapping("/payments")
    public ApiResponse<?> pay(
            @RequestBody Map<String, Object> b,
            Authentication a
    ) {
        User u = currentUser(a);

        Project p = projects.findById(
                Long.valueOf(b.get("projectId").toString())
        ).orElseThrow();

        if (!p.getClient().getUser().getId().equals(u.getId())) {
            throw new RuntimeException("Forbidden");
        }

        Freelancer f = assignments
                .findByProject(p)
                .orElseThrow()
                .getFreelancer();

        Payment x = payments
                .findByProjectId(p.getId())
                .orElse(
                        Payment.builder()
                                .project(p)
                                .client(p.getClient())
                                .freelancer(f)
                                .amount(p.getBudget())
                                .build()
                );

        x.setPaymentStatus(PaymentStatus.PAID);
        x.setTransactionId(
                "SKL-" +
                        UUID.randomUUID()
                                .toString()
                                .substring(0, 8)
                                .toUpperCase()
        );
        x.setPaymentDate(java.time.LocalDateTime.now());

        p.setStatus(ProjectStatus.COMPLETED);
        projects.save(p);

        Payment saved = payments.save(x);

        // Update freelancer earnings
        Double currentEarnings = f.getTotalEarnings() == null
                ? 0.0
                : f.getTotalEarnings();

        f.setTotalEarnings(
                currentEarnings + saved.getAmount()
        );

        freelancers.save(f);

        // IMPORTANT:
        // Return a plain Map instead of the Payment entity.
        // This prevents Hibernate lazy-proxy JSON errors.
        Map<String, Object> response =
                new LinkedHashMap<>();

        response.put("id", saved.getId());
        response.put(
                "projectId",
                saved.getProject().getId()
        );
        response.put(
                "projectTitle",
                saved.getProject().getTitle()
        );
        response.put(
                "client",
                saved.getClient().getUser().getName()
        );
        response.put(
                "freelancer",
                saved.getFreelancer().getUser().getName()
        );
        response.put("amount", saved.getAmount());
        response.put(
                "status",
                saved.getPaymentStatus().name()
        );
        response.put(
                "transactionId",
                saved.getTransactionId()
        );
        response.put(
                "paymentDate",
                String.valueOf(saved.getPaymentDate())
        );

        return ApiResponse.ok(
                "Payment completed",
                response
        );
    }

    // =========================
    // REVIEW
    // =========================

    @Transactional
    @PostMapping("/reviews")
    public ApiResponse<?> review(
            @RequestBody Map<String, Object> b,
            Authentication a
    ) {
        Project p = projects.findById(
                Long.valueOf(b.get("projectId").toString())
        ).orElseThrow();

        User u = currentUser(a);

        // Only the client who owns the project can submit the review
        if (!p.getClient().getUser().getId().equals(u.getId())) {
            throw new RuntimeException("Forbidden");
        }

        Freelancer f = assignments
                .findByProject(p)
                .orElseThrow()
                .getFreelancer();

        // IMPORTANT:
        // Prevent duplicate review for the same project.
        // Your database already has a unique constraint on the project.
        Optional<Review> existing = reviews.findAll()
                .stream()
                .filter(r ->
                        r.getProject() != null
                                && r.getProject().getId().equals(p.getId())
                )
                .findFirst();

        if (existing.isPresent()) {
            Review old = existing.get();

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("id", old.getId());
            response.put("projectId", old.getProject().getId());
            response.put("projectTitle", old.getProject().getTitle());
            response.put("client", old.getClient().getUser().getName());
            response.put("freelancer", old.getFreelancer().getUser().getName());
            response.put("rating", old.getRating());
            response.put(
                    "comment",
                    Optional.ofNullable(old.getComment()).orElse("")
            );
            response.put(
                    "createdAt",
                    String.valueOf(old.getCreatedAt())
            );

            return ApiResponse.ok(
                    "Review already submitted",
                    response
            );
        }

        Review r = Review.builder()
                .project(p)
                .client(p.getClient())
                .freelancer(f)
                .rating(
                        Integer.valueOf(
                                b.get("rating").toString()
                        )
                )
                .comment((String) b.get("comment"))
                .build();

        Review saved = reviews.save(r);

        // Recalculate freelancer rating
        List<Review> rs = reviews.findByFreelancer(f);

        f.setRating(
                rs.stream()
                        .mapToInt(Review::getRating)
                        .average()
                        .orElse(0)
        );

        freelancers.save(f);

        return ApiResponse.ok(
                "Review added",
                saved
        );
    }

    @Transactional
    @GetMapping("/reviews")
    public ApiResponse<?> reviews(Authentication a) {
        User u = currentUser(a);

        return ApiResponse.ok(
                "Reviews",
                reviews.findAll()
                        .stream()
                        .filter(
                                r ->
                                        u.getRole() == Role.ADMIN
                                                || r.getClient()
                                                .getUser()
                                                .getId()
                                                .equals(u.getId())
                                                || r.getFreelancer()
                                                .getUser()
                                                .getId()
                                                .equals(u.getId())
                        )
                        .map(
                                r -> Map.of(
                                        "id", r.getId(),
                                        "projectId", r.getProject().getId(),
                                        "projectTitle", r.getProject().getTitle(),
                                        "client", r.getClient().getUser().getName(),
                                        "freelancer", r.getFreelancer().getUser().getName(),
                                        "rating", r.getRating(),
                                        "comment",
                                        Optional.ofNullable(r.getComment()).orElse(""),
                                        "createdAt",
                                        String.valueOf(r.getCreatedAt())
                                )
                        )
                        .toList()
        );
    }

    @GetMapping("/notifications")
    public ApiResponse<?> notes(Authentication a) {
        return ApiResponse.ok(
                "Notifications",
                notifications
                        .findByUserIdOrderByCreatedAtDesc(
                                currentUser(a).getId()
                        )
                        .stream()
                        .map(
                                n -> Map.of(
                                        "id", n.getId(),
                                        "message", n.getMessage(),
                                        "isRead", n.getIsRead(),
                                        "createdAt",
                                        String.valueOf(n.getCreatedAt())
                                )
                        )
                        .toList()
        );
    }

    @PutMapping("/notifications/{id}/read")
    public ApiResponse<?> read(
            @PathVariable Long id,
            Authentication a
    ) {
        Notification n = notifications
                .findById(id)
                .orElseThrow();

        if (!n.getUser().getId()
                .equals(currentUser(a).getId())) {
            throw new RuntimeException("Forbidden");
        }

        n.setIsRead(true);

        return ApiResponse.ok(
                "Notification read",
                notifications.save(n)
        );
    }

    // =========================
    // MESSAGE USERS
    // =========================

    @Transactional
    @GetMapping("/message-users")
    public ApiResponse<?> messageUsers(Authentication a) {

        User me = currentUser(a);

        List<Map<String, Object>> result =
                users.findAll()
                        .stream()
                        .filter(u -> !u.getId().equals(me.getId()))
                        .filter(u -> u.getStatus() == UserStatus.ACTIVE)
                        .map(u -> {
                            Map<String, Object> m =
                                    new LinkedHashMap<>();

                            m.put("id", u.getId());
                            m.put("name", u.getName());
                            m.put("role", u.getRole().name());

                            return m;
                        })
                        .toList();

        return ApiResponse.ok(
                "Message users",
                result
        );
    }

    @Transactional
    @GetMapping("/messages/{userId}")
    public ApiResponse<?> msgs(
            @PathVariable Long userId,
            Authentication a
    ) {
        User me = currentUser(a);

        List<Message> conversation =
                messages
                        .findBySenderIdAndReceiverIdOrSenderIdAndReceiverIdOrderBySentAtAsc(
                                me.getId(),
                                userId,
                                userId,
                                me.getId()
                        );

        return ApiResponse.ok(
                "Messages",
                conversation
                        .stream()
                        .map(
                                m -> Map.of(
                                        "id", m.getId(),
                                        "senderId", m.getSender().getId(),
                                        "senderName", m.getSender().getName(),
                                        "receiverId", m.getReceiver().getId(),
                                        "receiverName", m.getReceiver().getName(),
                                        "message", m.getMessage(),
                                        "sentAt",
                                        String.valueOf(m.getSentAt())
                                )
                        )
                        .toList()
        );
    }

    @Transactional
    @PostMapping("/messages")
    public ApiResponse<?> msg(
            @RequestBody Map<String, Object> b,
            Authentication a
    ) {
        User sender = currentUser(a);

        User receiver = users.findById(
                Long.valueOf(
                        b.get("receiverId").toString()
                )
        ).orElseThrow();

        String messageText = (String) b.get("message");

        if (messageText == null || messageText.trim().isEmpty()) {
            throw new RuntimeException("Message cannot be empty");
        }

        Message m = Message.builder()
                .sender(sender)
                .receiver(receiver)
                .message(messageText.trim())
                .build();

        Message savedMessage = messages.save(m);

        Notification notification = Notification.builder()
                .user(receiver)
                .message(
                        "New message from " +
                        sender.getName() +
                        ": " +
                        messageText.trim()
                )
                .isRead(false)
                .build();

        Notification savedNotification =
                notifications.save(notification);

        return ApiResponse.ok(
                "Message sent and notification created",
                Map.of(
                        "messageId", savedMessage.getId(),
                        "receiverId", receiver.getId(),
                        "notificationId", savedNotification.getId(),
                        "notificationCreated", true
                )
        );
    }

    @Transactional
    @PostMapping("/complaints")
    public ApiResponse<?> complaint(
            @RequestBody Map<String, Object> b,
            Authentication a
    ) {
        User u = currentUser(a);

        Project p = b.get("projectId") == null
                ? null
                : projects.findById(
                        Long.valueOf(
                                b.get("projectId").toString()
                        )
                ).orElse(null);

        Complaint c = Complaint.builder()
                .user(u)
                .project(p)
                .subject((String) b.get("subject"))
                .description((String) b.get("description"))
                .build();

        Complaint saved = complaints.save(c);

        // Notify all active admin users when a new complaint is submitted
        List<User> admins = users.findAll()
                .stream()
                .filter(user -> user.getRole() == Role.ADMIN)
                .filter(user -> user.getStatus() == UserStatus.ACTIVE)
                .toList();

        for (User admin : admins) {
            Notification adminNotification = Notification.builder()
                    .user(admin)
                    .message(
                            "New complaint from " +
                            u.getName() +
                            ": " +
                            saved.getSubject()
                    )
                    .isRead(false)
                    .build();

            notifications.save(adminNotification);
        }

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("id", saved.getId());
        response.put("subject", saved.getSubject());
        response.put("description", saved.getDescription());
        response.put(
                "status",
                saved.getStatus() == null
                        ? ""
                        : saved.getStatus().name()
        );

        Map<String, Object> userData = new LinkedHashMap<>();
        userData.put("id", u.getId());
        userData.put("name", u.getName());
        userData.put("email", u.getEmail());

        response.put("user", userData);
        response.put(
                "projectId",
                p == null ? null : p.getId()
        );

        return ApiResponse.ok(
                "Complaint created",
                response
        );
    }

    @Transactional
    @GetMapping("/complaints")
    public ApiResponse<?> complaintList(Authentication a) {
        User u = currentUser(a);

        List<Complaint> complaintList =
                u.getRole() == Role.ADMIN
                        ? complaints.findAll()
                        : complaints.findAll()
                                .stream()
                                .filter(
                                        c -> c.getUser()
                                                .getId()
                                                .equals(u.getId())
                                )
                                .toList();

        List<Map<String, Object>> result =
                complaintList
                        .stream()
                        .map(c -> {
                            Map<String, Object> m =
                                    new LinkedHashMap<>();

                            m.put("id", c.getId());
                            m.put("subject", c.getSubject());
                            m.put("description", c.getDescription());
                            m.put(
                                    "status",
                                    c.getStatus() == null
                                            ? ""
                                            : c.getStatus().name()
                            );

                            Map<String, Object> userData =
                                    new LinkedHashMap<>();

                            userData.put(
                                    "id",
                                    c.getUser().getId()
                            );
                            userData.put(
                                    "name",
                                    c.getUser().getName()
                            );
                            userData.put(
                                    "email",
                                    c.getUser().getEmail()
                            );

                            m.put("user", userData);

                            m.put(
                                    "projectId",
                                    c.getProject() == null
                                            ? null
                                            : c.getProject().getId()
                            );

                            return m;
                        })
                        .toList();

        return ApiResponse.ok(
                "Complaints",
                result
        );
    }

    @Transactional
    @PutMapping("/complaints/{id}/status")
    public ApiResponse<?> complaintStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> b
    ) {
        Complaint c = complaints
                .findById(id)
                .orElseThrow();

        c.setStatus(
                ComplaintStatus.valueOf(
                        b.get("status")
                )
        );

        Complaint saved = complaints.save(c);

        Map<String, Object> response =
                new LinkedHashMap<>();

        response.put("id", saved.getId());
        response.put("subject", saved.getSubject());
        response.put("description", saved.getDescription());
        response.put(
                "status",
                saved.getStatus() == null
                        ? ""
                        : saved.getStatus().name()
        );
        response.put(
                "projectId",
                saved.getProject() == null
                        ? null
                        : saved.getProject().getId()
        );

        return ApiResponse.ok(
                "Complaint updated",
                response
        );
    }

    @GetMapping("/admin/stats")
    public ApiResponse<?> stats() {
        return ApiResponse.ok(
                "Stats",
                Map.of(
                        "users", users.count(),
                        "clients", users.countByRole(Role.CLIENT),
                        "freelancers", users.countByRole(Role.FREELANCER),
                        "projects", projects.count(),
                        "activeProjects",
                        projects.countByStatus(ProjectStatus.IN_PROGRESS),
                        "completedProjects",
                        projects.countByStatus(ProjectStatus.COMPLETED),
                        "revenue",
                        payments.findAll()
                                .stream()
                                .filter(
                                        p -> p.getPaymentStatus()
                                                == PaymentStatus.PAID
                                )
                                .mapToDouble(Payment::getAmount)
                                .sum(),
                        "complaints",
                        complaints.count()
                )
        );
    }

    @GetMapping("/admin/users")
    public ApiResponse<?> adminUsers() {
        return ApiResponse.ok(
                "Users",
                users.findAll()
                        .stream()
                        .map(this::user)
                        .toList()
        );
    }

    @PutMapping("/admin/users/{id}/block")
    public ApiResponse<?> block(@PathVariable Long id) {
        User u = users.findById(id).orElseThrow();

        u.setStatus(UserStatus.BLOCKED);

        return ApiResponse.ok(
                "User blocked",
                users.save(u)
        );
    }

    @PutMapping("/admin/users/{id}/unblock")
    public ApiResponse<?> unblock(@PathVariable Long id) {
        User u = users.findById(id).orElseThrow();

        u.setStatus(UserStatus.ACTIVE);

        return ApiResponse.ok(
                "User unblocked",
                users.save(u)
        );
    }

    @PutMapping("/admin/freelancers/{id}/approve")
    public ApiResponse<?> approve(@PathVariable Long id) {
        Freelancer f = freelancers
                .findById(id)
                .orElseThrow();

        f.setApprovalStatus(ApprovalStatus.APPROVED);

        return ApiResponse.ok(
                "Freelancer approved",
                freelancers.save(f)
        );
    }

    @PutMapping("/admin/freelancers/{id}/reject")
    public ApiResponse<?> rejectF(@PathVariable Long id) {
        Freelancer f = freelancers
                .findById(id)
                .orElseThrow();

        f.setApprovalStatus(ApprovalStatus.REJECTED);

        return ApiResponse.ok(
                "Freelancer rejected",
                freelancers.save(f)
        );
    }

    // =========================
    // FILE UPLOAD
    // =========================

    @PostMapping("/files/upload/{projectId}")
    public ApiResponse<?> upload(
            @PathVariable Long projectId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(
                    required = false,
                    defaultValue = ""
            ) String description,
            Authentication a
    ) throws IOException {

        Project p = projects.findById(projectId).orElseThrow();

        Path dir = Paths.get("uploads");

        Files.createDirectories(dir);

        String name =
                UUID.randomUUID()
                        + "-"
                        + file.getOriginalFilename();

        Path target = dir.resolve(name);

        Files.copy(
                file.getInputStream(),
                target,
                StandardCopyOption.REPLACE_EXISTING
        );

        ProjectFile pf = ProjectFile.builder()
                .project(p)
                .uploadedBy(currentUser(a))
                .fileName(file.getOriginalFilename())
                .filePath(target.toString())
                .submissionDescription(description)
                .build();

        p.setStatus(ProjectStatus.SUBMITTED);

        projects.save(p);

        return ApiResponse.ok(
                "Work submitted",
                files.save(pf)
        );
    }

    // =========================
    // GET SUBMITTED FILES
    // =========================

    @Transactional
    @GetMapping("/files/{projectId}")
    public ApiResponse<?> projectFiles(
            @PathVariable Long projectId
    ) {
        Project project = projects
                .findById(projectId)
                .orElseThrow();

        List<ProjectFile> projectFileList =
                files.findByProject(project);

        List<Map<String, Object>> result =
                projectFileList
                        .stream()
                        .map(f -> {
                            Map<String, Object> m =
                                    new LinkedHashMap<>();

                            m.put("id", f.getId());
                            m.put("fileName", f.getFileName());
                            m.put("filePath", f.getFilePath());
                            m.put(
                                    "uploadedBy",
                                    f.getUploadedBy().getName()
                            );
                            m.put(
                                    "description",
                                    Optional.ofNullable(
                                            f.getSubmissionDescription()
                                    ).orElse("")
                            );
                            m.put(
                                    "uploadedAt",
                                    String.valueOf(
                                            f.getUploadedAt()
                                    )
                            );

                            return m;
                        })
                        .toList();

        return ApiResponse.ok(
                "Files",
                result
        );
    }

    // =========================
    // DOWNLOAD SUBMITTED FILE
    // =========================

    @GetMapping("/files/download/{id}")
    public ResponseEntity<Resource> downloadFile(
            @PathVariable Long id
    ) throws IOException {

        ProjectFile pf = files
                .findById(id)
                .orElseThrow();

        Path path = Paths.get(
                pf.getFilePath()
        );

        Resource resource =
                new UrlResource(path.toUri());

        if (!resource.exists() || !resource.isReadable()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok()
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" +
                                pf.getFileName() +
                                "\""
                )
                .contentType(
                        MediaType.APPLICATION_OCTET_STREAM
                )
                .body(resource);
    }
}
