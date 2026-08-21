# Skillora — Architecture & Design

## 1. High-Level Architecture

```
┌─────────────────────┐        REST/JSON (JWT Bearer)        ┌──────────────────────┐
│   React Frontend     │ ────────────────────────────────────▶│   Spring Boot API     │
│  (Vite, React Router)│ ◀──────────────────────────────────── │  (Spring Security,    │
│  Axios + AuthContext │                                        │   Spring Data JPA)    │
└─────────────────────┘                                        └──────────┬────────────┘
                                                                            │ JDBC (Hibernate)
                                                                            ▼
                                                                   ┌─────────────────┐
                                                                   │   MySQL 8.x      │
                                                                   │   skillora DB    │
                                                                   └─────────────────┘
```

Layered backend: **Controller → Service → Repository → Entity**, with a `security` package for
JWT filter/provider and a `dto` package so entities are never serialized directly to clients.

## 2. Database ER Design (relationships)

- `users` (1) ── (1) `clients` — one client profile per CLIENT user
- `users` (1) ── (1) `freelancers` — one freelancer profile per FREELANCER user
- `categories` (1) ── (∞) `projects`
- `clients` (1) ── (∞) `projects`
- `projects` (1) ── (∞) `proposals`
- `freelancers` (1) ── (∞) `proposals`
- `projects` (1) ── (1) `project_assignments` — created when a proposal is accepted
- `freelancers` (1) ── (∞) `project_assignments`
- `projects` (1) ── (∞) `files`
- `projects` (1) ── (1) `payments` (per completed project)
- `projects` (1) ── (1) `reviews` (client → freelancer, per completed project)
- `users` (1) ── (∞) `messages` (as sender), `users` (1) ── (∞) `messages` (as receiver)
- `users` (1) ── (∞) `notifications`
- `users` (1) ── (∞) `complaints`, `projects` (0..1) ── (∞) `complaints`

## 3. MySQL Table Structure (summary — full DDL generated via Hibernate `ddl-auto=update`)

See entity classes for the authoritative column list (Section 6, JPA is source of truth). Tables:
`users, clients, freelancers, categories, projects, proposals, project_assignments, messages,
files, payments, reviews, notifications, complaints`.

Key enums (stored as `VARCHAR` via `@Enumerated(EnumType.STRING)`):
- `Role`: ADMIN, CLIENT, FREELANCER
- `UserStatus`: ACTIVE, BLOCKED
- `ApprovalStatus` (freelancer): PENDING, APPROVED, REJECTED
- `ProjectStatus`: PENDING, IN_PROGRESS, SUBMITTED, COMPLETED, CANCELLED
- `ProposalStatus`: PENDING, ACCEPTED, REJECTED
- `PaymentStatus`: PENDING, PAID, FAILED
- `ComplaintStatus`: OPEN, IN_REVIEW, RESOLVED

## 4. Spring Boot Package Structure

```
com.skillora
├── config          (SecurityConfig, CorsConfig, WebConfig for file uploads)
├── controller       (Auth, Admin, Client, Freelancer, Project, Proposal, Payment, Review,
                       Complaint, Notification controllers)
├── service          (matching *Service + *ServiceImpl)
├── repository       (Spring Data JPA repositories per entity)
├── entity           (JPA entities listed above)
├── dto              (request/response DTOs — never expose entities/passwords directly)
├── security         (JwtUtil, JwtAuthFilter, CustomUserDetailsService)
└── exception        (GlobalExceptionHandler, ResourceNotFoundException, UnauthorizedException)
```

## 5. REST API List

See Section 8 of the original spec — implemented 1:1, plus:
- `POST /api/complaints`, `GET /api/complaints`, `PUT /api/complaints/{id}/status`
- `POST /api/messages`, `GET /api/messages/{userId}`
- `GET /api/notifications`, `PUT /api/notifications/{id}/read`
- `POST /api/files/upload/{projectId}`, `GET /api/files/{projectId}`

## 6. React Page Structure

Matches the spec's `pages/{auth,admin,client,freelancer}` layout exactly, with `services/`,
`context/AuthContext`, and `routes/ProtectedRoute` gating by role.

## 7. Authentication Flow

1. `POST /api/auth/register` — role-specific fields accepted; password BCrypt-hashed; a `Client`
   or `Freelancer` profile row is auto-created and linked via `user_id`.
2. `POST /api/auth/login` — returns `{ token, role, userId, profileId, name }`.
3. Frontend stores the JWT (React context + memory, not localStorage-only reliance for security-
   sensitive flows) and attaches `Authorization: Bearer <token>` via an Axios interceptor.
4. `JwtAuthFilter` validates the token on every request and populates the Spring Security context.

## 8. Role-Based Access Flow

- `ROLE_ADMIN` → `/api/admin/**`
- `ROLE_CLIENT` → project creation/management, proposal review, payments, reviews
- `ROLE_FREELANCER` → browsing, proposals, work submission, earnings
- Shared/read endpoints (e.g. `GET /api/projects/{id}`) allow any authenticated role but service-
  layer checks enforce row-level ownership (a client can only edit *their* projects, etc.)

## 9. Complete Workflow

Create Project (Client) → Published (PENDING) → Freelancer browses → Submits Proposal →
Client views proposals → Accepts one → `ProjectAssignment` created, status → IN_PROGRESS →
Freelancer uploads files/submits work → status → SUBMITTED → Client reviews → Approve
(→ COMPLETED, triggers Payment) or Request Revision (→ back to IN_PROGRESS) → Client pays →
Client leaves Review. Admin can view/monitor every entity at every stage via `/api/admin/**`.

---

**Build order for implementation (this matches how I'll deliver code):**
1. Entities + Repositories (all 13)
2. Security (JWT, filters, config) + Auth (register/login)
3. Core flow: Category, Project, Proposal, ProjectAssignment
4. Files, Payments, Reviews
5. Complaints, Messages, Notifications
6. Admin aggregate endpoints (stats/reports)
7. React frontend (auth → dashboards → feature pages)
