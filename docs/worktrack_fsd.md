# WorkTrack — Système d'Analyse des Heures de Travail
## Functional Specification Document

---

| Field | Value |
|---|---|
| **Project** | WorkTrack — Système d'Analyse des Heures de Travail |
| **Client** | OCP S.A. — Direction des Systèmes d'Information, Site de Safi |
| **Document Type** | Functional Specification Document (FSD) |
| **Version** | 1.0.0 |
| **Date** | 2026-05-26 |
| **Author** | Moussa Rhali |
| **Reviewer** | OSAB — OCP DSI Safi |
| **Status** | Draft |
| **Context** | Projet de stage — OFPPT, BT Développement Digital Full Stack, 2ème année |

---

## Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1.0 | 2026-04-15 | Moussa Rhali | Initial draft — project scoping and architecture |
| 0.9.0 | 2026-05-10 | Moussa Rhali | Full draft — all sections completed |
| 1.0.0 | 2026-05-26 | Moussa Rhali | First formal release — submitted for review |

---

## Table of Contents

1. [Document Information](#1-document-information)
2. [System Overview](#2-system-overview)
3. [System Architecture](#3-system-architecture)
4. [Development Phases](#4-development-phases)
5. [Risks, Assumptions & Dependencies](#5-risks-assumptions--dependencies)
6. [Functional Requirements](#6-functional-requirements)
7. [Non-Functional Requirements](#7-non-functional-requirements)
8. [Interface Specifications](#8-interface-specifications)
9. [UML Diagrams](#9-uml-diagrams)
10. [Verification & Validation](#10-verification--validation)
11. [Operational Procedures](#11-operational-procedures)
12. [Appendix](#12-appendix)

---

## 1. Document Information

### 1.1 Purpose

This Functional Specification Document defines the complete functional and technical requirements for WorkTrack, a web-based work-hour tracking and analysis platform commissioned by OCP S.A., Direction des Systèmes d'Information, Site de Safi. The document is the primary contract between the development team and the client, serving as the authoritative reference for all design, implementation, testing, and acceptance activities.

This document shall be used by:
- The developer (Moussa Rhali) as the authoritative implementation guide.
- The internship supervisor (OSAB) as the acceptance baseline.
- Future maintainers as the system's canonical reference.

### 1.2 Scope

This FSD covers the full lifecycle of the WorkTrack application, from backend data models and REST API endpoints through frontend React components, authentication, role-based access control, analytics, export capabilities, notification handling, and audit logging. It encompasses all eight weeks of the internship development timeline.

This document does not cover post-internship operational maintenance, OCP infrastructure provisioning, or integration with OCP's existing enterprise systems.

### 1.3 Definitions and Acronyms

| Term / Acronym | Definition |
|---|---|
| **API** | Application Programming Interface |
| **CORS** | Cross-Origin Resource Sharing |
| **DSI** | Direction des Systèmes d'Information |
| **ERD** | Entity-Relationship Diagram |
| **FRD** | Functional Requirements Document |
| **FSD** | Functional Specification Document |
| **JWT** | JSON Web Token — a compact, URL-safe means of representing claims for authentication |
| **MVC** | Model-View-Controller — architectural pattern |
| **NFR** | Non-Functional Requirement |
| **OCP** | Office Chérifien des Phosphates — client organization |
| **OFPPT** | Office de la Formation Professionnelle et de la Promotion du Travail |
| **ORM** | Object-Relational Mapper — Sequelize in this context |
| **RBAC** | Role-Based Access Control |
| **REST** | Representational State Transfer — architectural style for HTTP APIs |
| **RTK** | Redux Toolkit |
| **RTK Query** | Data-fetching and caching layer built into Redux Toolkit |
| **SPA** | Single-Page Application |
| **STA** | Stateless Authentication |
| **TC** | Test Case |
| **UML** | Unified Modeling Language |
| **WorkTrack** | The application being specified in this document |
| **Admin** | Administrator role — full system access |
| **Manager** | Chef de projet — manages projects and team members |
| **Employee** | Employé — logs personal work hours |
| **Time Entry** | A single record of hours worked on a given task for a given date |
| **Approval Request** | A submitted time entry pending review by a manager |

---

## 2. System Overview

### 2.1 Executive Summary

OCP S.A. operates multiple concurrent engineering, maintenance, and transformation projects across its Safi production site. The allocation of human resources across these projects is currently managed through informal channels, leading to opaque utilization data, difficulty identifying overloaded or underutilized team members, and limited ability to conduct post-project effort analysis. The absence of a centralized, structured time-tracking system makes resource planning predominantly reactive rather than data-driven.

WorkTrack addresses this gap by providing a web-based platform that enables employees to log their work hours against specific projects and tasks, managers to review and approve submitted entries, and administrators to generate trend analyses and resource allocation reports. The system transforms dispersed, manual effort data into structured, queryable records, enabling the DSI to perform retrospective analysis, detect scheduling anomalies, and make informed staffing decisions.

The application is designed as a three-tier, RESTful web system: a React single-page application serves the user interface, an Express.js API handles business logic and data access, and a MySQL relational database provides persistent storage. The architecture is intentionally lightweight and deployable on OCP's existing server infrastructure without requiring specialized cloud services or proprietary platforms.

### 2.2 System Goals and Success Criteria

| Goal | Success Criteria |
|---|---|
| Enable structured work-hour data collection | 100% of time entries are linked to a project and task; no free-form entries without context |
| Enforce data quality through approval workflow | All submitted hours pass manager review before inclusion in reports |
| Provide actionable trend analytics | Dashboard renders project-level and employee-level utilization charts with date-range filtering |
| Support role-appropriate access | All three roles (Admin, Manager, Employee) can only access features permitted by their role |
| Deliver exportable reports | CSV and PDF export functional for all report views |
| Maintain full audit trail | All create, update, delete, and approval operations are recorded in the audit log |
| Complete within internship timeline | All Phase 1–3 deliverables shipped; Phase 4 hardening complete by end of Week 8 |

### 2.3 Stakeholders

| Stakeholder | Role | Interest | Influence |
|---|---|---|---|
| OSAB | Internship supervisor, OCP DSI Safi | System meets operational requirements; code quality acceptable for production consideration | High — accepts or rejects deliverable |
| OCP DSI Management | Organizational owner | Resource utilization visibility; compliance with internal data governance | High — defines requirements |
| Project Managers | End users (Manager role) | Accurate view of team effort; low friction approval workflow | Medium — daily users |
| Employees | End users (Employee role) | Simple, fast hour-logging; transparent feedback on approval status | Medium — daily users |
| Moussa Rhali | Developer / author | Successful internship completion; demonstrable full-stack competency | High — sole implementer |
| OFPPT | Academic evaluator | Conformance to internship project criteria; documentation quality | Medium — evaluates internship |

### 2.4 Out-of-Scope Items

The following items are explicitly excluded from this version of the system:

1. **Payroll integration** — WorkTrack records hours but does not compute compensation, overtime pay, or integrate with HR payroll systems.
2. **Mobile native applications** — The system is a responsive web application; no iOS or Android native apps will be developed.
3. **Real-time collaborative editing** — Time entries are submitted asynchronously; no WebSocket-based live co-editing is included.
4. **Single Sign-On (SSO) / LDAP integration** — Authentication is self-contained via JWT; no integration with OCP's Active Directory or LDAP is in scope.
5. **Gantt chart / project planning tools** — WorkTrack tracks hours logged; it does not provide project scheduling or milestone planning.
6. **Billing or client invoicing** — No cost-rate computation or external billing output.
7. **Multi-site / multi-tenant isolation** — The application is deployed for a single OCP site; multi-tenancy is not supported.
8. **Automated resource allocation** — The system provides recommendations as analytical output; it does not auto-assign employees to projects.
9. **Legacy data migration** — No import of historical work-hour data from existing OCP spreadsheets or tools.
10. **Email notifications** — In-app notifications only; no SMTP email delivery in scope.

### 2.5 Assumptions

1. (assumed) OCP DSI Safi has a Linux-capable server available for deployment with Node.js 20 LTS and MySQL 8.x installable.
2. (assumed) End users access the application via a modern browser (Chrome 110+, Firefox 110+, Edge 110+).
3. (assumed) The organization's project and task taxonomy is defined prior to system launch; WorkTrack does not generate the project hierarchy.
4. (assumed) Network access between the client's browser and the server is available within OCP's internal network.
5. (assumed) A single OCP site (Safi) will use this deployment; no multi-region requirement exists.
6. (assumed) The seed data (roles, initial admin account) is sufficient to bootstrap the system without a separate provisioning workflow.
7. (assumed) Employees have individual accounts; shared or anonymous accounts are not permitted.
8. (assumed) The DSI is willing to accept a self-signed TLS certificate for internal deployment, or can provide a corporate certificate.

### 2.6 Constraints

1. **Timeline** — Development must complete within 8 weeks, aligned with the OFPPT internship calendar.
2. **Technology** — The tech stack is fixed: Node.js / Express.js / MySQL / Sequelize / React / Redux Toolkit / Bootstrap 5. Deviations require written approval from OSAB.
3. **Single developer** — The system is designed and implemented by one person; architectural complexity must remain manageable by a single developer.
4. **No cloud services** — The system must be deployable on-premises without dependencies on AWS, Azure, or Google Cloud.
5. **MySQL 8.x** — Database must be MySQL; no PostgreSQL or NoSQL alternatives.
6. **Bootstrap 5** — All UI styling must use Bootstrap 5; no alternative CSS frameworks.
7. **JWT stateless auth** — Sessions must be stateless; no server-side session storage (Redis, in-memory) is required.

---

## 3. System Architecture

### 3.1 High-Level Architecture

WorkTrack follows a classic three-tier web architecture:

```
┌─────────────────────────────────────────────────────────┐
│                    CLIENT (Browser)                      │
│  React SPA (Vite)                                        │
│  Redux Toolkit + RTK Query                               │
│  Bootstrap 5 + React-Bootstrap                          │
│  React Router v6                                         │
└───────────────────────┬─────────────────────────────────┘
                        │  HTTPS / REST JSON
                        ▼
┌─────────────────────────────────────────────────────────┐
│                 APPLICATION LAYER                        │
│  Express.js API (Node.js 20 LTS)                         │
│  JWT authentication middleware                           │
│  RBAC middleware                                         │
│  Helmet.js + CORS + rate limiting                        │
│  Controllers → Services → Sequelize ORM                  │
└───────────────────────┬─────────────────────────────────┘
                        │  TCP / SQL
                        ▼
┌─────────────────────────────────────────────────────────┐
│                   DATA LAYER                             │
│  MySQL 8.x                                               │
│  Sequelize ORM (migrations + models)                     │
│  Tables: users, projects, tasks, time_entries,           │
│          approval_requests, notifications, audit_logs    │
└─────────────────────────────────────────────────────────┘
```

The React SPA is served as a static bundle from the Express server (or a dedicated static file server in production). All data exchange between the client and server occurs over HTTPS using JSON-encoded REST API calls managed by RTK Query. The Express server validates JWT tokens on every protected route, enforces role-based access control, executes business logic through a service layer, and persists data via Sequelize ORM to MySQL.

### 3.2 Component Inventory

| Component | Technology | Responsibility |
|---|---|---|
| React SPA | React 18, Vite 5 | Renders all UI screens; manages client-side routing and state |
| Redux Store | Redux Toolkit 2.x | Global state management: auth, projects, tasks, entries, UI |
| RTK Query | Redux Toolkit RTK Query | API call lifecycle management, caching, invalidation |
| React Router | React Router v6 | Client-side routing, protected route guards |
| Express Server | Express.js 4.x, Node.js 20 | HTTP request handling, middleware chain, route dispatch |
| Auth Middleware | jsonwebtoken, bcrypt | JWT verification, token refresh, password hashing |
| RBAC Middleware | Custom Express middleware | Role-based route protection |
| Controller Layer | Express route handlers | Request parsing, response formatting, error handling |
| Service Layer | Pure JS modules | Business logic, validation, aggregation |
| Sequelize ORM | Sequelize 6.x | Database abstraction, migrations, model associations |
| MySQL Database | MySQL 8.x | Persistent relational storage |
| Helmet.js | helmet npm package | HTTP security headers |
| Rate Limiter | express-rate-limit | API abuse prevention |

### 3.3 Data Flow Narrative

**Typical authenticated request lifecycle:**

1. The user interacts with a React component (e.g., submits the "Log Hours" form).
2. The component dispatches an RTK Query mutation hook (e.g., `useCreateTimeEntryMutation`).
3. RTK Query constructs an HTTP request and dispatches it to the Express API at `POST /api/v1/time-entries`.
4. The Express CORS middleware validates the request origin.
5. The JWT authentication middleware extracts the `Authorization: Bearer <token>` header, verifies the token signature and expiry, and attaches the decoded user payload to `req.user`.
6. The RBAC middleware checks that `req.user.role` permits the requested operation.
7. The route handler delegates to the `TimeEntryController`, which calls the `TimeEntryService`.
8. The service validates business rules (e.g., hours ≤ 24, date not in future), then invokes Sequelize to insert the record.
9. Sequelize executes the SQL INSERT against MySQL and returns the created record.
10. The controller formats the response as `{ status: 'success', data: { timeEntry: {...} } }` and sends HTTP 201.
11. RTK Query receives the response, caches the result, and updates the Redux store.
12. The React component re-renders with the new state, showing a success toast notification.

### 3.4 Technology Stack

| Layer | Technology | Version | Justification |
|---|---|---|---|
| Frontend runtime | React.js | 18.x | Industry-standard SPA library; large ecosystem; matches internship curriculum |
| Frontend build | Vite | 5.x | Fast HMR; native ESM; significantly faster than CRA |
| State management | Redux Toolkit | 2.x | Official Redux wrapper; reduces boilerplate; RTK Query included |
| UI components | Bootstrap 5 + React-Bootstrap | 5.x | Required by project spec; responsive grid; pre-built components |
| Client routing | React Router | v6 | De-facto standard; declarative nested routes; loader API |
| Backend runtime | Node.js | 20 LTS | Long-term support; event-driven; consistent with frontend JS knowledge |
| Backend framework | Express.js | 4.x | Minimal, flexible; large middleware ecosystem; well-documented |
| ORM | Sequelize | 6.x | Mature MySQL ORM; migration system; model associations |
| Database | MySQL | 8.x | Required by project spec; relational integrity; wide OCP familiarity |
| Authentication | jsonwebtoken + bcrypt | 9.x / 5.x | Industry-standard JWT; bcrypt for secure password hashing |
| Security headers | Helmet.js | 7.x | One-line HTTP security header hardening |
| Rate limiting | express-rate-limit | 7.x | Protection against brute-force and scraping |
| CORS | cors npm | 2.x | Configurable cross-origin policy |
| PDF export | pdfkit or puppeteer | latest | Server-side PDF generation from report data |
| CSV export | json2csv | latest | Streaming CSV generation from JSON datasets |
| Validation | express-validator | 7.x | Declarative input validation middleware |
| Testing | Jest + Supertest | 29.x / 6.x | Unit and integration testing for backend routes |

### 3.5 Monorepo Directory Layout

```
worktrack/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js          # Sequelize connection config
│   │   │   └── app.js               # Express app factory
│   │   ├── middleware/
│   │   │   ├── auth.js              # JWT verification middleware
│   │   │   ├── rbac.js              # Role-based access control
│   │   │   ├── errorHandler.js      # Global error handler
│   │   │   └── rateLimiter.js       # Rate limiting config
│   │   ├── models/
│   │   │   ├── index.js             # Sequelize init + associations
│   │   │   ├── User.js
│   │   │   ├── Project.js
│   │   │   ├── Task.js
│   │   │   ├── TimeEntry.js
│   │   │   ├── ApprovalRequest.js
│   │   │   ├── Notification.js
│   │   │   └── AuditLog.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── userController.js
│   │   │   ├── projectController.js
│   │   │   ├── taskController.js
│   │   │   ├── timeEntryController.js
│   │   │   ├── approvalController.js
│   │   │   ├── reportController.js
│   │   │   └── notificationController.js
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── userService.js
│   │   │   ├── projectService.js
│   │   │   ├── taskService.js
│   │   │   ├── timeEntryService.js
│   │   │   ├── approvalService.js
│   │   │   ├── reportService.js
│   │   │   └── auditService.js
│   │   ├── routes/
│   │   │   ├── index.js             # Mounts all route groups under /api/v1
│   │   │   ├── auth.routes.js
│   │   │   ├── user.routes.js
│   │   │   ├── project.routes.js
│   │   │   ├── task.routes.js
│   │   │   ├── timeEntry.routes.js
│   │   │   ├── approval.routes.js
│   │   │   ├── report.routes.js
│   │   │   └── notification.routes.js
│   │   └── utils/
│   │       ├── pagination.js
│   │       ├── auditLogger.js
│   │       └── exportUtils.js
│   ├── migrations/                  # Sequelize migration files
│   ├── seeders/                     # Sequelize seed files
│   ├── tests/
│   │   ├── unit/
│   │   └── integration/
│   ├── .env.example
│   ├── .env
│   ├── package.json
│   └── server.js                    # Entry point
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── store.js             # Redux store configuration
│   │   │   └── rootReducer.js
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   │   ├── authSlice.js
│   │   │   │   └── authApi.js       # RTK Query endpoints
│   │   │   ├── projects/
│   │   │   │   ├── projectsSlice.js
│   │   │   │   └── projectsApi.js
│   │   │   ├── tasks/
│   │   │   ├── timeEntries/
│   │   │   ├── approvals/
│   │   │   ├── reports/
│   │   │   └── notifications/
│   │   ├── components/
│   │   │   ├── common/              # Shared: Button, Modal, Table, Spinner
│   │   │   ├── layout/              # Navbar, Sidebar, Footer
│   │   │   └── charts/              # Chart wrappers
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── ProjectsPage.jsx
│   │   │   ├── ProjectDetailPage.jsx
│   │   │   ├── TasksPage.jsx
│   │   │   ├── LogHoursPage.jsx
│   │   │   ├── ApprovalQueuePage.jsx
│   │   │   ├── ReportsPage.jsx
│   │   │   └── AdminPanel.jsx
│   │   ├── guards/
│   │   │   └── AuthGuard.jsx        # Route protection HOC
│   │   ├── hooks/                   # Custom React hooks
│   │   ├── utils/
│   │   │   └── formatters.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── public/
│   ├── .env.example
│   ├── .env
│   ├── vite.config.js
│   └── package.json
│
└── docs/
    ├── worktrack-fsd.md             # This document
    ├── api-reference.md
    └── deployment-guide.md
```

### 3.6 API Versioning Strategy

All API routes shall be prefixed with `/api/v1/`. This prefix isolates the current API version, enabling a future `/api/v2/` to coexist without breaking existing clients. The version prefix is applied in `routes/index.js` and mounted on the Express app in `app.js`:

```js
app.use('/api/v1', router);
```

Breaking changes shall always result in a version bump. Non-breaking additions (new optional fields, new endpoints) may be released within the same version.

### 3.7 Security Architecture Overview

| Mechanism | Implementation | Purpose |
|---|---|---|
| Authentication | JWT (HS256, 1h access token + 7d refresh token) | Stateless identity verification on every request |
| Password storage | bcrypt (salt rounds: 12) | Prevent credential exposure in case of database breach |
| CORS | `cors` middleware, whitelist-based origin | Restrict API access to known frontend origin |
| Security headers | Helmet.js (default preset) | Prevent clickjacking, MIME sniffing, XSS via HTTP headers |
| Rate limiting | express-rate-limit (100 req/15min per IP on auth routes) | Mitigate brute-force login attacks |
| Input validation | express-validator on all write endpoints | Prevent injection attacks and malformed data |
| RBAC | Custom middleware checking `req.user.role` | Enforce least-privilege access per role |
| Refresh token rotation | New refresh token issued on each use | Limit replay attack window |
| Audit logging | All mutating operations logged to `audit_logs` table | Forensic trail for sensitive operations |

---
## 4. Development Phases

### Phase 1 — Foundation (Weeks 1–2)

#### Scope
Establish the complete project skeleton, database schema, authentication system, and base frontend shell. By end of Phase 1, a developer can log in, receive a JWT, and be redirected to a placeholder dashboard. No business features are functional yet, but all infrastructure is in place for Phase 2 to build on without rework.

#### Deliverables
1. Monorepo initialized with `backend/`, `frontend/`, `docs/` directories and configured `.gitignore`.
2. Git repository with `main`, `dev` branches; branch protection rules documented.
3. MySQL database created; Sequelize configured and connected.
4. All database migrations written and executed: `users`, `projects`, `tasks`, `time_entries`, `approval_requests`, `notifications`, `audit_logs`.
5. Seed data: roles, one admin user (`admin@ocp.ma` / `Admin1234!`), three demo employees, two demo projects.
6. `POST /api/v1/auth/login` endpoint — returns access token + refresh token.
7. `POST /api/v1/auth/refresh` endpoint — rotates refresh token.
8. `POST /api/v1/auth/logout` endpoint — invalidates refresh token.
9. JWT middleware (`middleware/auth.js`) and RBAC middleware (`middleware/rbac.js`) operational.
10. `GET /api/v1/auth/me` endpoint — returns authenticated user profile.
11. Vite + React project initialized with React Router v6, Redux Toolkit, Bootstrap 5.
12. Redux store configured with `authSlice` and RTK Query `baseApi`.
13. Login page (`/login`) with form validation, error display, and redirect on success.
14. Protected route guard (`AuthGuard`) redirecting unauthenticated users to `/login`.
15. Placeholder dashboard page at `/dashboard`.
16. Helmet.js, CORS, rate limiter, and global error handler wired in.

#### Exit Criteria
- `POST /api/v1/auth/login` with valid credentials returns HTTP 200 with `{ accessToken, refreshToken, user }`.
- Invalid credentials return HTTP 401.
- A request to any protected route without a valid JWT returns HTTP 401.
- A request with a valid JWT but insufficient role returns HTTP 403.
- The React login form submits, stores the token in Redux, and navigates to `/dashboard`.
- All migrations run cleanly from scratch with `npx sequelize-cli db:migrate`.
- Seed data loads with `npx sequelize-cli db:seed:all`.

#### Dependencies
- MySQL 8.x installed and accessible on the development machine.
- Node.js 20 LTS installed.
- `.env` files configured for both backend and frontend.

---

### Phase 2 — Core Features (Weeks 3–5)

#### Scope
Implement the primary business features: project and task management, work-hour logging, the approval workflow, and role-based access control enforcement across all new routes. By end of Phase 2, the complete data collection and approval pipeline is functional end-to-end.

#### Deliverables
1. **Project CRUD** — `GET /api/v1/projects`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `POST /:id/archive`.
2. **Project member assignment** — `POST /api/v1/projects/:id/members`, `DELETE /api/v1/projects/:id/members/:userId`.
3. **Task CRUD** — Full task endpoints under `/api/v1/tasks` and `/api/v1/projects/:id/tasks`.
4. **Time entry endpoints** — `POST /api/v1/time-entries`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id`.
5. **Approval workflow endpoints** — `GET /api/v1/approvals/pending`, `POST /api/v1/approvals/:id/approve`, `POST /api/v1/approvals/:id/reject`.
6. **User management endpoints** (Admin only) — Full CRUD on `/api/v1/users`.
7. RBAC middleware applied to all new routes; access matrix enforced.
8. **Projects List page** — paginated table with search, create modal, archive action.
9. **Project Detail page** — task list, member list, add/remove members.
10. **Task List page** — per-project tasks with status, assignee, estimated hours.
11. **Log Hours form** — date picker, project selector, task selector, hours input, description.
12. **Approval Queue page** (Manager/Admin) — pending entries table with approve/reject actions.
13. Frontend RBAC: menu items and routes conditionally rendered based on `auth.user.role`.
14. Form validation with inline error messages on all write forms.
15. Toast notification system for API success/error feedback.

#### Exit Criteria
- An employee can log a time entry; it appears in the manager's approval queue.
- A manager can approve or reject a time entry; the entry status updates accordingly.
- An admin can create, update, and deactivate users.
- A manager cannot access admin-only endpoints (HTTP 403 returned).
- An employee cannot view another employee's time entries (HTTP 403 returned).
- All write operations produce an audit log entry.
- Frontend route `/admin` is inaccessible to non-admin users (redirect to `/dashboard`).

#### Dependencies
- Phase 1 complete and all exit criteria verified.
- Auth middleware stable and tested.
- Database schema finalized (no structural migrations after Phase 2 begins without team review).

---

### Phase 3 — Analytics & Reporting (Weeks 6–7)

#### Scope
Implement the dashboard analytics, filtering system, and export capabilities. By end of Phase 3, managers and admins can view aggregated utilization charts, filter by project/employee/date range, and export reports as CSV or PDF.

#### Deliverables
1. **Report API endpoints** — `GET /api/v1/reports/summary`, `GET /api/v1/reports/by-project`, `GET /api/v1/reports/by-employee`, `GET /api/v1/reports/by-period`.
2. **CSV export** — `GET /api/v1/reports/export/csv` with query param filters.
3. **PDF export** — `GET /api/v1/reports/export/pdf` with query param filters.
4. **Dashboard page** — KPI cards (total hours this week/month, pending approvals, active projects) + charts.
5. **Charts** — Bar chart (hours by project), line chart (hours over time), pie chart (hours by employee) using Chart.js via react-chartjs-2.
6. **Filter panel** — Project dropdown, employee dropdown (Admin/Manager only), date-range picker, apply/reset.
7. **Reports page** — Tabular report view with filter panel and export buttons.
8. Backend aggregation queries optimized with appropriate MySQL indexes.
9. RTK Query caching configured for report endpoints (5-minute stale time).

#### Exit Criteria
- Dashboard renders correct total hours for the current month matching raw database records.
- Charts update when filters are changed.
- CSV export downloads a valid `.csv` file with correct headers and data.
- PDF export downloads a valid `.pdf` with OCP branding header and tabular data.
- Report endpoints respect RBAC: employees see only their own data; managers see their project data; admins see all.
- Report API response time ≤ 2 seconds for datasets up to 10,000 time entries.

#### Dependencies
- Phase 2 complete with sufficient seed data for meaningful chart output.
- `pdfkit` or `puppeteer` library evaluated and selected.
- `json2csv` library available.

---

### Phase 4 — Polish & Hardening (Week 8)

#### Scope
Implement in-app notifications, complete the audit log viewer, conduct performance tuning, write final tests, and finalize all documentation. This phase does not introduce new functional areas but elevates the quality, robustness, and maintainability of the system to a production-ready state.

#### Deliverables
1. **Notification system** — `GET /api/v1/notifications`, `PUT /api/v1/notifications/:id/read`, `PUT /api/v1/notifications/read-all`. Notifications generated on: approval, rejection, new assignment.
2. **Notification bell** in navbar with unread count badge; dropdown list.
3. **Audit log viewer** (Admin only) — `/admin/audit-log` page showing paginated audit entries with filters.
4. **Password change** — `PUT /api/v1/auth/password` endpoint + settings UI.
5. Backend performance: add database indexes on `time_entries.date`, `time_entries.project_id`, `time_entries.user_id`, `audit_logs.created_at`.
6. Frontend performance: lazy-load heavy pages (Reports, AdminPanel) using `React.lazy` + `Suspense`.
7. Error boundary component wrapping all page-level components.
8. Full test suite: minimum 25 backend integration tests passing.
9. `README.md` updated with setup, development, and deployment instructions.
10. This FSD reviewed, updated to reflect any implementation deltas, and finalized.
11. Final demo environment seeded with realistic 3-month dataset.

#### Exit Criteria
- Approving a time entry creates a notification for the submitting employee.
- Notification bell badge count decrements when notifications are marked as read.
- Audit log page loads and displays entries in reverse chronological order.
- All 25+ test cases pass with `npm test`.
- Lighthouse performance score ≥ 75 on Dashboard page.
- No `console.error` output during normal authenticated user workflows.
- FSD version updated to 1.0.0 and submitted to OSAB.

#### Dependencies
- Phases 1–3 complete and stable.
- No open critical bugs from Phase 2–3.
- Test environment with seed data available.

---

## 5. Risks, Assumptions & Dependencies

### 5.1 Risk Register

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-01 | MySQL foreign key migration ordering errors cause `db:migrate` failure | Medium | High | Order migration timestamps carefully; use `queryInterface.addConstraint` in separate migrations if needed |
| R-02 | JWT secret key exposed in version control | Low | Critical | `.env` files listed in `.gitignore`; `.env.example` committed without real values |
| R-03 | Scope creep — stakeholder requests features outside Phase plan | Medium | High | Formal change request process; any out-of-scope requests logged and deferred to post-internship |
| R-04 | Single developer illness or absence delays timeline | Low | High | Weekly milestone checkpoints; prioritize Must requirements; Phase 4 can be partially deferred |
| R-05 | Report query performance degrades with large datasets | Medium | Medium | Add composite indexes in Phase 4; use pagination on all list endpoints |
| R-06 | PDF generation library incompatible with OCP server environment | Low | Medium | Evaluate `pdfkit` (pure Node.js, no headless browser) as primary; `puppeteer` as fallback |
| R-07 | CORS misconfiguration blocks frontend API calls | Medium | High | Test CORS in development with actual Vite origin; configure `CORS_ORIGIN` env var explicitly |
| R-08 | bcrypt hash comparison timing side-channels | Low | Low | Use `bcrypt.compare()` consistently; never short-circuit on username lookup |
| R-09 | Bootstrap 5 component conflicts with custom styles | Low | Low | Use Bootstrap utility classes exclusively; minimize custom CSS; use CSS modules if overrides needed |
| R-10 | MySQL 8.x default auth plugin (`caching_sha2_password`) incompatible with Sequelize | Medium | High | Configure MySQL user with `mysql_native_password`; document in setup guide |

### 5.2 External Dependencies

| Dependency | Version | Source | Risk if Unavailable |
|---|---|---|---|
| Node.js 20 LTS | 20.x | nodejs.org | Cannot run backend — critical |
| MySQL 8.x | 8.x | mysql.com | Cannot persist data — critical |
| npm registry | N/A | registry.npmjs.org | Cannot install packages — high (mitigate by committing `node_modules` for demo) |
| Bootstrap 5 CDN | 5.x | cdn.jsdelivr.net | Fallback to local copy in `public/` |

### 5.3 Technical Assumptions

1. (assumed) Sequelize 6.x is compatible with MySQL 8.x with `mysql2` dialect driver.
2. (assumed) The `jsonwebtoken` library's HS256 signing is sufficient; RS256 (asymmetric) is not required for this internal deployment.
3. (assumed) React 18 concurrent features (Suspense, `useTransition`) may be used selectively; no React 18-specific breaking changes will affect the chosen component patterns.
4. (assumed) Bootstrap 5's grid system is sufficient for all required layouts without a custom CSS grid.
5. (assumed) Chart.js via `react-chartjs-2` is the charting solution; Recharts is an accepted alternative if Chart.js integration issues arise.
6. (assumed) All API response payloads follow a consistent envelope: `{ status: 'success'|'error', data: {...} }` for success, `{ status: 'error', message: '...', errors: [...] }` for failure.

---
## 6. Functional Requirements

### FR-1.x — Authentication & Session

**FR-1.1** [Priority: Must]: The system shall authenticate users via a username/email and password combination, returning a signed JWT access token (1-hour expiry) and a refresh token (7-day expiry) upon successful login.

**FR-1.2** [Priority: Must]: The system shall reject login attempts with invalid credentials with HTTP 401 and a generic error message that does not distinguish between unknown email and wrong password.

**FR-1.3** [Priority: Must]: The system shall provide a token refresh endpoint that accepts a valid refresh token and returns a new access token and a rotated refresh token.

**FR-1.4** [Priority: Must]: The system shall invalidate the refresh token on logout, preventing subsequent use.

**FR-1.5** [Priority: Must]: The system shall protect all non-public endpoints by requiring a valid, non-expired JWT in the `Authorization: Bearer` header.

**FR-1.6** [Priority: Should]: The system shall lock an account after 5 consecutive failed login attempts within a 15-minute window, returning HTTP 423 until the lockout period expires.

**FR-1.7** [Priority: Must]: The system shall allow authenticated users to change their own password by providing the current password and a new password conforming to the password policy (minimum 8 characters, at least one uppercase, one digit).

**FR-1.8** [Priority: Must]: The system shall expose a `GET /api/v1/auth/me` endpoint returning the authenticated user's profile (id, name, email, role) without re-querying credentials.

---

### FR-2.x — User Management

**FR-2.1** [Priority: Must]: The system shall allow administrators to create new user accounts with fields: full name, email, password, role (Admin / Manager / Employee), and department.

**FR-2.2** [Priority: Must]: The system shall allow administrators to update any user's profile fields (name, email, department) and role.

**FR-2.3** [Priority: Must]: The system shall allow administrators to deactivate (soft-delete) a user account, preventing login without deleting historical data.

**FR-2.4** [Priority: Must]: The system shall prevent deactivated users from authenticating; the system shall return HTTP 403 with message "Account deactivated" on login attempt.

**FR-2.5** [Priority: Should]: The system shall allow administrators to list all users with filtering by role and department, and pagination (default page size: 20).

**FR-2.6** [Priority: Must]: The system shall enforce email uniqueness across all user accounts; duplicate email registration shall return HTTP 409.

---

### FR-3.x — Project Management

**FR-3.1** [Priority: Must]: The system shall allow administrators and managers to create projects with fields: name, description, start date, end date (optional), status (Active / Archived), and assigned manager.

**FR-3.2** [Priority: Must]: The system shall allow administrators and the assigned manager to update project metadata (name, description, dates, status).

**FR-3.3** [Priority: Must]: The system shall allow administrators to archive a project, setting its status to Archived and preventing new time entries from being logged against it.

**FR-3.4** [Priority: Must]: The system shall allow project managers to assign and remove team members (employees) from their projects.

**FR-3.5** [Priority: Must]: The system shall prevent employees from logging time against projects they are not assigned to.

**FR-3.6** [Priority: Should]: The system shall return a paginated list of projects, filterable by status (Active / Archived) and accessible to the requesting user's scope (Admin: all; Manager: managed projects; Employee: assigned projects).

**FR-3.7** [Priority: May]: The system shall display a project summary on the project detail view, including total hours logged, number of team members, and number of open tasks.

---

### FR-4.x — Task Management

**FR-4.1** [Priority: Must]: The system shall allow administrators and assigned project managers to create tasks under a project with fields: title, description, estimated hours, assigned employee, status (Open / In Progress / Completed), and due date (optional).

**FR-4.2** [Priority: Must]: The system shall allow the task assignee and the project manager to update a task's status.

**FR-4.3** [Priority: Must]: The system shall allow administrators and project managers to delete tasks that have no associated time entries.

**FR-4.4** [Priority: Should]: The system shall prevent deletion of tasks with existing time entries; the system shall return HTTP 409 with a message indicating logged hours exist.

**FR-4.5** [Priority: Should]: The system shall list tasks per project with filters for status and assigned employee.

**FR-4.6** [Priority: May]: The system shall display a task completion percentage on the task list, computed as `(sum of logged hours / estimated hours) * 100`, capped at 100%.

---

### FR-5.x — Work-Hour Logging

**FR-5.1** [Priority: Must]: The system shall allow employees to submit time entries with fields: date, project (from assigned projects), task (from project tasks), hours worked (0.5–24, increments of 0.5), and description (optional, max 500 characters).

**FR-5.2** [Priority: Must]: The system shall reject time entries where the date is in the future, returning HTTP 422.

**FR-5.3** [Priority: Must]: The system shall reject time entries where hours worked is less than 0.5 or greater than 24, returning HTTP 422.

**FR-5.4** [Priority: Must]: The system shall set the initial status of all submitted time entries to "Pending" and create a corresponding approval request record.

**FR-5.5** [Priority: Must]: The system shall allow employees to edit or delete time entries that are still in "Pending" status. Approved or rejected entries may not be modified.

**FR-5.6** [Priority: Should]: The system shall prevent an employee from logging more than 24 total hours across all entries for a single calendar date, returning HTTP 422 with a descriptive message.

**FR-5.7** [Priority: Should]: The system shall display a list of the authenticated employee's own time entries, filterable by date range and status (Pending / Approved / Rejected), with pagination.

**FR-5.8** [Priority: May]: The system shall display a weekly summary bar showing logged hours per day for the current work week on the Log Hours page.

---

### FR-6.x — Approval Workflow

**FR-6.1** [Priority: Must]: The system shall present project managers with a queue of pending time entries belonging to their projects, ordered by submission date ascending.

**FR-6.2** [Priority: Must]: The system shall allow a project manager to approve a pending time entry, transitioning its status to "Approved" and recording the approver's ID and timestamp.

**FR-6.3** [Priority: Must]: The system shall allow a project manager to reject a pending time entry with a mandatory rejection reason (min 10 characters), transitioning its status to "Rejected".

**FR-6.4** [Priority: Must]: The system shall generate an in-app notification for the submitting employee when their time entry is approved or rejected, including the rejection reason if applicable.

**FR-6.5** [Priority: Should]: The system shall allow administrators to approve or reject any pending time entry regardless of project assignment.

**FR-6.6** [Priority: Should]: The system shall allow bulk approval: a manager may select multiple pending entries and approve them in a single action.

**FR-6.7** [Priority: May]: The system shall send a daily digest notification to managers listing the number of entries pending their approval.

---

### FR-7.x — Dashboard & Analytics

**FR-7.1** [Priority: Must]: The system shall display a dashboard with KPI cards showing: total approved hours for the current month, number of pending approvals, number of active projects, and number of team members (scope: role-dependent).

**FR-7.2** [Priority: Must]: The system shall render a bar chart of total approved hours per project for the selected time period.

**FR-7.3** [Priority: Must]: The system shall render a line chart of total approved hours per day/week for the selected time period.

**FR-7.4** [Priority: Should]: The system shall render a pie chart or doughnut chart showing the distribution of hours across employees for the selected project and time period.

**FR-7.5** [Priority: Must]: The system shall provide a filter panel with: start date, end date, project selector (multi-select), and employee selector (Admin/Manager only, multi-select).

**FR-7.6** [Priority: Must]: The system shall scope dashboard data by role: employees see only their own data; managers see data for their projects and team members; admins see all data.

**FR-7.7** [Priority: Should]: The system shall display the top 5 most active employees by approved hours for the current month on the admin dashboard.

---

### FR-8.x — Export & Reporting

**FR-8.1** [Priority: Must]: The system shall allow authorized users to export the current filtered report view as a CSV file containing columns: Employee Name, Project, Task, Date, Hours, Status, Description.

**FR-8.2** [Priority: Must]: The system shall allow authorized users to export the current filtered report view as a PDF file containing a title header ("WorkTrack — Rapport d'heures"), generation date, applied filters summary, and a formatted data table.

**FR-8.3** [Priority: Should]: The system shall apply the same RBAC scope rules to export endpoints as to the report view (employees: own data only; managers: project scope; admins: all).

**FR-8.4** [Priority: May]: The system shall support a "summary" PDF export mode that includes charts rendered as images in addition to the tabular data.

---

### FR-9.x — Notifications

**FR-9.1** [Priority: Must]: The system shall store in-app notifications in the `notifications` table with fields: recipient user ID, message text, type (approval / rejection / assignment), read status, and created timestamp.

**FR-9.2** [Priority: Must]: The system shall display a notification bell icon in the navbar with an unread count badge that updates when new notifications arrive.

**FR-9.3** [Priority: Must]: The system shall allow users to mark individual notifications as read, clearing the badge count accordingly.

**FR-9.4** [Priority: Should]: The system shall allow users to mark all notifications as read in a single action.

**FR-9.5** [Priority: Should]: The system shall auto-create a notification for an employee when they are assigned to a new project.

**FR-9.6** [Priority: May]: The system shall paginate the notification list if the user has more than 50 notifications.

---

### FR-10.x — Audit & Security

**FR-10.1** [Priority: Must]: The system shall record an audit log entry for every create, update, delete, and status-change operation on: Users, Projects, Tasks, TimeEntries, and ApprovalRequests.

**FR-10.2** [Priority: Must]: Each audit log entry shall contain: actor user ID, action type (CREATE / UPDATE / DELETE / APPROVE / REJECT), target entity type, target entity ID, timestamp, and a JSON diff of changed fields.

**FR-10.3** [Priority: Must]: The audit log shall be append-only; no endpoint or role shall be permitted to update or delete audit log entries.

**FR-10.4** [Priority: Should]: The system shall provide an Admin-only audit log viewer page with filters for actor, entity type, action, and date range.

**FR-10.5** [Priority: Must]: The system shall enforce HTTPS for all client-server communication in production; plaintext HTTP shall redirect to HTTPS.

**FR-10.6** [Priority: Must]: The system shall set secure HTTP headers via Helmet.js including: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `Content-Security-Policy`.

---

## 7. Non-Functional Requirements

### Performance

**NFR-P-01** [Priority: Must]: API endpoints returning list data shall respond within 500 ms at p95 for datasets up to 10,000 records on the target server hardware.

**NFR-P-02** [Priority: Must]: Report aggregation endpoints (`/reports/summary`, `/reports/by-project`) shall respond within 2,000 ms at p95 for datasets up to 50,000 time entries.

**NFR-P-03** [Priority: Should]: The React SPA initial load (First Contentful Paint) shall occur within 3 seconds on a 10 Mbps connection.

**NFR-P-04** [Priority: Should]: Database queries for time entry lists shall use indexed columns (`user_id`, `project_id`, `date`) to avoid full table scans.

### Security

**NFR-S-01** [Priority: Must]: All passwords shall be stored as bcrypt hashes with a minimum cost factor of 12; plaintext passwords shall never be persisted or logged.

**NFR-S-02** [Priority: Must]: JWT tokens shall use HS256 signing with a secret of minimum 256 bits entropy; the secret shall be stored in `.env` and never committed to version control.

**NFR-S-03** [Priority: Must]: The API shall reject requests with access tokens that have expired, returning HTTP 401 with `{ message: "Token expired" }`.

**NFR-S-04** [Priority: Must]: All user-supplied string inputs shall be validated and sanitized before database insertion; SQL injection via Sequelize parameterized queries shall be the default.

**NFR-S-05** [Priority: Must]: The API shall enforce rate limiting of 100 requests per 15-minute window per IP on authentication endpoints.

**NFR-S-06** [Priority: Should]: Sensitive fields (password hash, refresh token) shall be excluded from all API response payloads using Sequelize `exclude` or explicit field selection.

### Reliability

**NFR-R-01** [Priority: Must]: The application shall handle all unhandled promise rejections and uncaught exceptions via a global error handler, returning HTTP 500 with a generic error message without leaking stack traces to the client.

**NFR-R-02** [Priority: Must]: Database migrations shall be idempotent; running `db:migrate` on an already-migrated database shall produce no errors.

**NFR-R-03** [Priority: Should]: The system shall achieve 99% uptime during business hours (08:00–18:00 Morocco Standard Time) when deployed on stable server infrastructure.

**NFR-R-04** [Priority: Should]: All API endpoints shall return consistent JSON error envelopes (`{ status: 'error', message: '...', errors: [...] }`) for both 4xx and 5xx responses.

### Usability

**NFR-U-01** [Priority: Must]: The user interface shall be responsive and usable on screens from 768px width (tablet) to 1920px (desktop); mobile breakpoints below 768px are not required.

**NFR-U-02** [Priority: Must]: All interactive forms shall display inline validation error messages within 500 ms of field blur or form submission.

**NFR-U-03** [Priority: Should]: The time entry logging workflow shall require no more than 5 form fields and be completable in under 60 seconds by a trained employee.

**NFR-U-04** [Priority: Should]: All data tables shall support column sorting and client-side or server-side pagination with configurable page size (10, 20, 50).

**NFR-U-05** [Priority: May]: The application shall support French and English UI labels; default language is French for OCP context.

### Maintainability

**NFR-M-01** [Priority: Must]: The codebase shall follow a consistent file-naming convention: `camelCase.js` for utilities, `PascalCase.jsx` for React components, `kebab-case` for route files.

**NFR-M-02** [Priority: Should]: All Express route handlers shall delegate business logic to service modules; controllers must contain no direct Sequelize calls.

**NFR-M-03** [Priority: Should]: Environment-specific configuration (database credentials, JWT secret, port) shall be externalized to `.env` files; no hard-coded values shall appear in source code.

**NFR-M-04** [Priority: Should]: Git commits shall follow the Conventional Commits specification (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`).

**NFR-M-05** [Priority: May]: Backend code coverage shall reach a minimum of 60% line coverage as measured by Jest.

### Scalability

**NFR-SC-01** [Priority: Should]: The stateless JWT architecture shall allow horizontal scaling of the Express API by running multiple instances behind a load balancer without session affinity requirements.

**NFR-SC-02** [Priority: May]: Database connection pooling shall be configured in Sequelize (default pool: min 2, max 10) to support concurrent request handling.

---
## 8. Interface Specifications

### 8.1 REST API Endpoints

#### Authentication

| Method | Path | Auth | Request Body | Response | Description |
|---|---|---|---|---|---|
| POST | `/api/v1/auth/login` | None | `{ email, password }` | `200 { accessToken, refreshToken, user }` | Authenticate and issue tokens |
| POST | `/api/v1/auth/refresh` | None | `{ refreshToken }` | `200 { accessToken, refreshToken }` | Rotate refresh token |
| POST | `/api/v1/auth/logout` | Bearer | `{ refreshToken }` | `204 {}` | Invalidate refresh token |
| GET | `/api/v1/auth/me` | Bearer | — | `200 { user }` | Get authenticated user profile |
| PUT | `/api/v1/auth/password` | Bearer | `{ currentPassword, newPassword }` | `200 { message }` | Change own password |

#### Users (Admin only unless noted)

| Method | Path | Auth | Request Body | Response | Description |
|---|---|---|---|---|---|
| GET | `/api/v1/users` | Admin | — | `200 { users[], pagination }` | List all users |
| POST | `/api/v1/users` | Admin | `{ name, email, password, role, department }` | `201 { user }` | Create user |
| GET | `/api/v1/users/:id` | Admin | — | `200 { user }` | Get user by ID |
| PUT | `/api/v1/users/:id` | Admin | `{ name?, email?, role?, department? }` | `200 { user }` | Update user |
| DELETE | `/api/v1/users/:id` | Admin | — | `200 { message }` | Deactivate user (soft delete) |

#### Projects

| Method | Path | Auth | Request Body | Response | Description |
|---|---|---|---|---|---|
| GET | `/api/v1/projects` | Bearer | — | `200 { projects[], pagination }` | List accessible projects |
| POST | `/api/v1/projects` | Admin/Manager | `{ name, description, startDate, endDate?, managerId }` | `201 { project }` | Create project |
| GET | `/api/v1/projects/:id` | Bearer | — | `200 { project, members[], taskCount, totalHours }` | Get project detail |
| PUT | `/api/v1/projects/:id` | Admin/Manager | `{ name?, description?, startDate?, endDate?, status? }` | `200 { project }` | Update project |
| POST | `/api/v1/projects/:id/archive` | Admin/Manager | — | `200 { project }` | Archive project |
| POST | `/api/v1/projects/:id/members` | Admin/Manager | `{ userId }` | `201 { member }` | Add member to project |
| DELETE | `/api/v1/projects/:id/members/:userId` | Admin/Manager | — | `200 { message }` | Remove member from project |

#### Tasks

| Method | Path | Auth | Request Body | Response | Description |
|---|---|---|---|---|---|
| GET | `/api/v1/projects/:id/tasks` | Bearer | — | `200 { tasks[], pagination }` | List tasks for a project |
| POST | `/api/v1/tasks` | Admin/Manager | `{ projectId, title, description?, estimatedHours, assigneeId, dueDate? }` | `201 { task }` | Create task |
| GET | `/api/v1/tasks/:id` | Bearer | — | `200 { task }` | Get task detail |
| PUT | `/api/v1/tasks/:id` | Admin/Manager/Assignee | `{ title?, description?, status?, estimatedHours?, assigneeId?, dueDate? }` | `200 { task }` | Update task |
| DELETE | `/api/v1/tasks/:id` | Admin/Manager | — | `200 { message }` | Delete task (no time entries) |

#### Time Entries

| Method | Path | Auth | Request Body | Response | Description |
|---|---|---|---|---|---|
| GET | `/api/v1/time-entries` | Bearer | — | `200 { entries[], pagination }` | List own time entries (employees) or scoped entries (managers/admin) |
| POST | `/api/v1/time-entries` | Employee | `{ projectId, taskId, date, hours, description? }` | `201 { timeEntry }` | Submit time entry |
| GET | `/api/v1/time-entries/:id` | Bearer | — | `200 { timeEntry }` | Get time entry detail |
| PUT | `/api/v1/time-entries/:id` | Employee (owner, Pending only) | `{ date?, hours?, description? }` | `200 { timeEntry }` | Edit pending time entry |
| DELETE | `/api/v1/time-entries/:id` | Employee (owner, Pending only) | — | `200 { message }` | Delete pending time entry |

#### Approvals

| Method | Path | Auth | Request Body | Response | Description |
|---|---|---|---|---|---|
| GET | `/api/v1/approvals/pending` | Manager/Admin | — | `200 { entries[], pagination }` | List pending approval requests |
| POST | `/api/v1/approvals/:id/approve` | Manager/Admin | — | `200 { timeEntry }` | Approve time entry |
| POST | `/api/v1/approvals/:id/reject` | Manager/Admin | `{ reason }` | `200 { timeEntry }` | Reject time entry with reason |
| POST | `/api/v1/approvals/bulk-approve` | Manager/Admin | `{ ids[] }` | `200 { approved[], failed[] }` | Bulk approve time entries |

#### Reports

| Method | Path | Auth | Request Body | Response | Description |
|---|---|---|---|---|---|
| GET | `/api/v1/reports/summary` | Manager/Admin | Query: `startDate, endDate, projectId?` | `200 { totalHours, byProject[], byEmployee[] }` | Summary aggregation |
| GET | `/api/v1/reports/by-project` | Manager/Admin | Query: `startDate, endDate` | `200 { projects[] }` | Hours grouped by project |
| GET | `/api/v1/reports/by-employee` | Manager/Admin | Query: `startDate, endDate, projectId?` | `200 { employees[] }` | Hours grouped by employee |
| GET | `/api/v1/reports/by-period` | Bearer | Query: `startDate, endDate, granularity (day/week/month)` | `200 { periods[] }` | Hours over time series |
| GET | `/api/v1/reports/export/csv` | Bearer | Query: `startDate, endDate, projectId?, employeeId?` | `200 text/csv` | Export report as CSV |
| GET | `/api/v1/reports/export/pdf` | Bearer | Query: `startDate, endDate, projectId?, employeeId?` | `200 application/pdf` | Export report as PDF |

#### Notifications

| Method | Path | Auth | Request Body | Response | Description |
|---|---|---|---|---|---|
| GET | `/api/v1/notifications` | Bearer | — | `200 { notifications[], unreadCount }` | Get own notifications |
| PUT | `/api/v1/notifications/:id/read` | Bearer | — | `200 { notification }` | Mark notification as read |
| PUT | `/api/v1/notifications/read-all` | Bearer | — | `200 { message }` | Mark all as read |

#### Audit Log

| Method | Path | Auth | Request Body | Response | Description |
|---|---|---|---|---|---|
| GET | `/api/v1/audit-logs` | Admin | Query: `actorId?, entityType?, action?, startDate?, endDate?` | `200 { logs[], pagination }` | Query audit log |

---

### 8.2 Data Models / Database Schema

#### Table: `users`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | |
| `name` | VARCHAR(100) | NOT NULL | Full display name |
| `email` | VARCHAR(150) | NOT NULL, UNIQUE | Login identifier |
| `password_hash` | VARCHAR(255) | NOT NULL | bcrypt hash |
| `role` | ENUM('admin','manager','employee') | NOT NULL, DEFAULT 'employee' | |
| `department` | VARCHAR(100) | NULL | Organizational unit |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT TRUE | Soft-delete flag |
| `last_login_at` | DATETIME | NULL | |
| `created_at` | DATETIME | NOT NULL | |
| `updated_at` | DATETIME | NOT NULL | |

**Relationships:** One User → Many Projects (as manager), Many Users ↔ Many Projects (via `project_members`), One User → Many Tasks (as assignee), One User → Many TimeEntries, One User → Many Notifications.

---

#### Table: `projects`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | |
| `name` | VARCHAR(150) | NOT NULL | |
| `description` | TEXT | NULL | |
| `status` | ENUM('active','archived') | NOT NULL, DEFAULT 'active' | |
| `start_date` | DATE | NOT NULL | |
| `end_date` | DATE | NULL | |
| `manager_id` | INT UNSIGNED | NOT NULL, FK → users.id | Project owner |
| `created_at` | DATETIME | NOT NULL | |
| `updated_at` | DATETIME | NOT NULL | |

**Relationships:** One Project → Many Tasks, One Project → Many TimeEntries, One Project → Many ProjectMembers.

---

#### Table: `project_members` (join table)

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `project_id` | INT UNSIGNED | FK → projects.id, NOT NULL | |
| `user_id` | INT UNSIGNED | FK → users.id, NOT NULL | |
| `joined_at` | DATETIME | NOT NULL | |
| PRIMARY KEY | `(project_id, user_id)` | | Composite PK |

---

#### Table: `tasks`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | |
| `project_id` | INT UNSIGNED | NOT NULL, FK → projects.id | |
| `title` | VARCHAR(200) | NOT NULL | |
| `description` | TEXT | NULL | |
| `status` | ENUM('open','in_progress','completed') | NOT NULL, DEFAULT 'open' | |
| `estimated_hours` | DECIMAL(5,1) | NOT NULL | |
| `assignee_id` | INT UNSIGNED | NULL, FK → users.id | |
| `due_date` | DATE | NULL | |
| `created_at` | DATETIME | NOT NULL | |
| `updated_at` | DATETIME | NOT NULL | |

**Relationships:** One Task → Many TimeEntries.

---

#### Table: `time_entries`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | |
| `user_id` | INT UNSIGNED | NOT NULL, FK → users.id | Submitting employee |
| `project_id` | INT UNSIGNED | NOT NULL, FK → projects.id | |
| `task_id` | INT UNSIGNED | NOT NULL, FK → tasks.id | |
| `date` | DATE | NOT NULL | Work date (not future) |
| `hours` | DECIMAL(4,1) | NOT NULL | Range: 0.5 – 24.0 |
| `description` | VARCHAR(500) | NULL | |
| `status` | ENUM('pending','approved','rejected') | NOT NULL, DEFAULT 'pending' | |
| `submitted_at` | DATETIME | NOT NULL | |
| `created_at` | DATETIME | NOT NULL | |
| `updated_at` | DATETIME | NOT NULL | |

**Indexes:** `(user_id)`, `(project_id)`, `(date)`, `(status)`, composite `(user_id, date)`.

**Relationships:** One TimeEntry → One ApprovalRequest.

---

#### Table: `approval_requests`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | |
| `time_entry_id` | INT UNSIGNED | NOT NULL, UNIQUE, FK → time_entries.id | 1:1 relationship |
| `reviewer_id` | INT UNSIGNED | NULL, FK → users.id | Manager who acted |
| `status` | ENUM('pending','approved','rejected') | NOT NULL, DEFAULT 'pending' | Mirrors time_entry.status |
| `rejection_reason` | TEXT | NULL | Required when status = 'rejected' |
| `reviewed_at` | DATETIME | NULL | |
| `created_at` | DATETIME | NOT NULL | |
| `updated_at` | DATETIME | NOT NULL | |

---

#### Table: `notifications`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | |
| `user_id` | INT UNSIGNED | NOT NULL, FK → users.id | Recipient |
| `type` | ENUM('approval','rejection','assignment','system') | NOT NULL | |
| `message` | VARCHAR(500) | NOT NULL | |
| `is_read` | BOOLEAN | NOT NULL, DEFAULT FALSE | |
| `related_entity_type` | VARCHAR(50) | NULL | e.g., 'time_entry' |
| `related_entity_id` | INT UNSIGNED | NULL | |
| `created_at` | DATETIME | NOT NULL | |

**Indexes:** `(user_id, is_read)`.

---

#### Table: `audit_logs`

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | INT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | |
| `actor_id` | INT UNSIGNED | NULL, FK → users.id | NULL if system action |
| `action` | ENUM('CREATE','UPDATE','DELETE','APPROVE','REJECT','LOGIN','LOGOUT') | NOT NULL | |
| `entity_type` | VARCHAR(50) | NOT NULL | e.g., 'TimeEntry', 'Project' |
| `entity_id` | INT UNSIGNED | NOT NULL | |
| `changes` | JSON | NULL | `{ before: {}, after: {} }` diff |
| `ip_address` | VARCHAR(45) | NULL | IPv4 or IPv6 |
| `created_at` | DATETIME | NOT NULL | |

**Indexes:** `(actor_id)`, `(entity_type, entity_id)`, `(created_at)`.

---

### 8.3 Redux Store Structure

```
store/
├── auth/
│   ├── user           { id, name, email, role, department } | null
│   ├── accessToken    string | null
│   ├── status         'idle' | 'loading' | 'succeeded' | 'failed'
│   └── error          string | null
│
├── projects/
│   ├── list           Project[]
│   ├── selected       Project | null
│   ├── pagination     { page, pageSize, total }
│   ├── filters        { status, search }
│   └── status         'idle' | 'loading' | 'succeeded' | 'failed'
│
├── tasks/
│   ├── byProject      { [projectId]: Task[] }
│   ├── selected       Task | null
│   └── status         'idle' | 'loading' | 'succeeded' | 'failed'
│
├── timeEntries/
│   ├── list           TimeEntry[]
│   ├── filters        { startDate, endDate, status, projectId }
│   ├── pagination     { page, pageSize, total }
│   └── status         'idle' | 'loading' | 'succeeded' | 'failed'
│
├── approvals/
│   ├── pendingList    TimeEntry[]
│   ├── pagination     { page, pageSize, total }
│   └── status         'idle' | 'loading' | 'succeeded' | 'failed'
│
├── reports/
│   ├── summary        ReportSummary | null
│   ├── filters        { startDate, endDate, projectIds[], employeeIds[] }
│   └── status         'idle' | 'loading' | 'succeeded' | 'failed'
│
└── ui/
    ├── notifications   { list: Notification[], unreadCount: number }
    ├── modals          { [modalId]: { isOpen, data } }
    ├── toast           { message, type, visible }
    └── sidebar         { isCollapsed }
```

RTK Query API slices (`baseApi`) provide auto-generated hooks:
- `authApi` → `useLoginMutation`, `useRefreshMutation`, `useLogoutMutation`, `useGetMeQuery`
- `projectsApi` → `useGetProjectsQuery`, `useCreateProjectMutation`, `useUpdateProjectMutation`, etc.
- `tasksApi`, `timeEntriesApi`, `approvalsApi`, `reportsApi`, `notificationsApi`

Cache invalidation tags: `['Projects', 'Tasks', 'TimeEntries', 'Approvals', 'Notifications', 'Reports']`.

---

### 8.4 Key UI Screens

| Screen | Route | Roles | Description |
|---|---|---|---|
| **Login** | `/login` | Public | Email + password form. Validation errors inline. Redirects to `/dashboard` on success. OCP logo and branding. |
| **Dashboard** | `/dashboard` | All | KPI cards row (total hours, pending approvals, active projects). Bar chart (hours by project). Line chart (trend over time). Quick-action buttons. |
| **Projects List** | `/projects` | All | Paginated, searchable table. Status filter (Active / Archived). "New Project" button (Admin/Manager). Row actions: View, Edit, Archive. |
| **Project Detail** | `/projects/:id` | All | Project header (name, manager, dates, status). Tabs: Tasks, Members, Hours Summary. Add/remove member panel (Admin/Manager). |
| **Task List** | `/projects/:id/tasks` | All | Table of tasks with status badges, assignee, estimated vs. logged hours. "New Task" modal (Admin/Manager). Status filter. |
| **Log Hours Form** | `/time-entries/new` | Employee | Step-guided form: select project → select task → pick date → enter hours → add description. Weekly summary bar below form. |
| **My Time Entries** | `/time-entries` | Employee | Filterable table of own entries with status badges. Edit/Delete action for Pending entries. Date range filter. |
| **Approval Queue** | `/approvals` | Manager/Admin | Table of pending entries: employee name, project, task, date, hours, description. Approve / Reject buttons. Bulk select checkbox. Rejection modal with reason field. |
| **Reports** | `/reports` | Manager/Admin | Filter panel (date range, project, employee). Tabular report view. "Export CSV" and "Export PDF" buttons. |
| **Admin Panel** | `/admin` | Admin | Tabs: Users, Audit Log. Users tab: CRUD table. Audit Log tab: filterable log table with actor, action, entity, timestamp. |
| **Settings** | `/settings` | All | Change password form. Notification preferences (future). Profile info display. |

---
## 9. UML Diagrams

### 9.1 Use Case Diagram

The following diagram captures all actors and their interactions with the WorkTrack system. Three primary actors are identified: **Admin** (full access), **Manager** (project-scoped access), and **Employee** (personal-scoped access). The `<<extend>>` and `<<include>>` relationships model optional and mandatory sub-behaviors respectively.

```plantuml
@startuml WorkTrack_UseCases
left to right direction
skinparam packageStyle rectangle
skinparam actorStyle awesome

actor "Administrator" as Admin
actor "Manager\n(Chef de projet)" as Manager
actor "Employee\n(Employé)" as Employee

rectangle "WorkTrack System" {

  package "Authentication" {
    usecase "Login" as UC_Login
    usecase "Logout" as UC_Logout
    usecase "Refresh Token" as UC_Refresh
    usecase "Change Password" as UC_ChangePass
  }

  package "User Management" {
    usecase "Create User" as UC_CreateUser
    usecase "Update User" as UC_UpdateUser
    usecase "Deactivate User" as UC_DeactivateUser
    usecase "List Users" as UC_ListUsers
  }

  package "Project Management" {
    usecase "Create Project" as UC_CreateProject
    usecase "Update Project" as UC_UpdateProject
    usecase "Archive Project" as UC_ArchiveProject
    usecase "Assign Team Members" as UC_AssignMembers
    usecase "View Project Details" as UC_ViewProject
  }

  package "Task Management" {
    usecase "Create Task" as UC_CreateTask
    usecase "Update Task Status" as UC_UpdateTask
    usecase "Delete Task" as UC_DeleteTask
    usecase "View Tasks" as UC_ViewTask
  }

  package "Work-Hour Logging" {
    usecase "Submit Time Entry" as UC_SubmitEntry
    usecase "Edit Pending Entry" as UC_EditEntry
    usecase "Delete Pending Entry" as UC_DeleteEntry
    usecase "View Own Entries" as UC_ViewEntries
  }

  package "Approval Workflow" {
    usecase "View Pending Approvals" as UC_ViewPending
    usecase "Approve Time Entry" as UC_Approve
    usecase "Reject Time Entry" as UC_Reject
    usecase "Bulk Approve" as UC_BulkApprove
  }

  package "Analytics & Reporting" {
    usecase "View Dashboard" as UC_Dashboard
    usecase "Filter Reports" as UC_FilterReports
    usecase "Export CSV" as UC_ExportCSV
    usecase "Export PDF" as UC_ExportPDF
  }

  package "Notifications" {
    usecase "View Notifications" as UC_ViewNotif
    usecase "Mark as Read" as UC_MarkRead
  }

  package "Administration" {
    usecase "View Audit Log" as UC_AuditLog
  }
}

' Employee use cases
Employee --> UC_Login
Employee --> UC_Logout
Employee --> UC_ChangePass
Employee --> UC_SubmitEntry
Employee --> UC_EditEntry
Employee --> UC_DeleteEntry
Employee --> UC_ViewEntries
Employee --> UC_ViewNotif
Employee --> UC_MarkRead
Employee --> UC_Dashboard
Employee --> UC_ViewProject
Employee --> UC_ViewTask
Employee --> UC_UpdateTask

' Manager use cases (inherits Employee + extends)
Manager --> UC_Login
Manager --> UC_Logout
Manager --> UC_ChangePass
Manager --> UC_CreateProject
Manager --> UC_UpdateProject
Manager --> UC_ArchiveProject
Manager --> UC_AssignMembers
Manager --> UC_ViewProject
Manager --> UC_CreateTask
Manager --> UC_UpdateTask
Manager --> UC_DeleteTask
Manager --> UC_ViewTask
Manager --> UC_ViewPending
Manager --> UC_Approve
Manager --> UC_Reject
Manager --> UC_BulkApprove
Manager --> UC_Dashboard
Manager --> UC_FilterReports
Manager --> UC_ExportCSV
Manager --> UC_ExportPDF
Manager --> UC_ViewNotif
Manager --> UC_MarkRead

' Admin use cases (inherits all)
Admin --> UC_Login
Admin --> UC_Logout
Admin --> UC_ChangePass
Admin --> UC_CreateUser
Admin --> UC_UpdateUser
Admin --> UC_DeactivateUser
Admin --> UC_ListUsers
Admin --> UC_CreateProject
Admin --> UC_UpdateProject
Admin --> UC_ArchiveProject
Admin --> UC_AssignMembers
Admin --> UC_ViewProject
Admin --> UC_CreateTask
Admin --> UC_UpdateTask
Admin --> UC_DeleteTask
Admin --> UC_ViewTask
Admin --> UC_ViewPending
Admin --> UC_Approve
Admin --> UC_Reject
Admin --> UC_BulkApprove
Admin --> UC_Dashboard
Admin --> UC_FilterReports
Admin --> UC_ExportCSV
Admin --> UC_ExportPDF
Admin --> UC_ViewNotif
Admin --> UC_MarkRead
Admin --> UC_AuditLog

' Relationships
UC_Approve ..> UC_ViewPending : <<include>>
UC_Reject ..> UC_ViewPending : <<include>>
UC_BulkApprove ..> UC_ViewPending : <<include>>
UC_EditEntry ..> UC_ViewEntries : <<include>>
UC_DeleteEntry ..> UC_ViewEntries : <<include>>
UC_ExportCSV ..> UC_FilterReports : <<include>>
UC_ExportPDF ..> UC_FilterReports : <<include>>
UC_Refresh ..> UC_Login : <<extend>>

@enduml
```

---

### 9.2 Class Diagram / Entity-Relationship Diagram

The following class diagram presents all database entities, their attributes with types, and the relationships (multiplicities and association names) between them.

```plantuml
@startuml WorkTrack_ClassDiagram
skinparam classAttributeIconSize 0
skinparam classFontStyle bold

class User {
  +id: INT <<PK>>
  +name: VARCHAR(100)
  +email: VARCHAR(150) <<UNIQUE>>
  +passwordHash: VARCHAR(255)
  +role: ENUM(admin,manager,employee)
  +department: VARCHAR(100)
  +isActive: BOOLEAN
  +lastLoginAt: DATETIME
  +createdAt: DATETIME
  +updatedAt: DATETIME
  --
  +login(): Token
  +changePassword(current, new): void
}

class Project {
  +id: INT <<PK>>
  +name: VARCHAR(150)
  +description: TEXT
  +status: ENUM(active,archived)
  +startDate: DATE
  +endDate: DATE
  +managerId: INT <<FK>>
  +createdAt: DATETIME
  +updatedAt: DATETIME
  --
  +archive(): void
  +getTotalHours(): DECIMAL
}

class ProjectMember {
  +projectId: INT <<FK>>
  +userId: INT <<FK>>
  +joinedAt: DATETIME
}

class Task {
  +id: INT <<PK>>
  +projectId: INT <<FK>>
  +title: VARCHAR(200)
  +description: TEXT
  +status: ENUM(open,in_progress,completed)
  +estimatedHours: DECIMAL(5,1)
  +assigneeId: INT <<FK>>
  +dueDate: DATE
  +createdAt: DATETIME
  +updatedAt: DATETIME
  --
  +getCompletionPct(): DECIMAL
}

class TimeEntry {
  +id: INT <<PK>>
  +userId: INT <<FK>>
  +projectId: INT <<FK>>
  +taskId: INT <<FK>>
  +date: DATE
  +hours: DECIMAL(4,1)
  +description: VARCHAR(500)
  +status: ENUM(pending,approved,rejected)
  +submittedAt: DATETIME
  +createdAt: DATETIME
  +updatedAt: DATETIME
  --
  +submit(): ApprovalRequest
}

class ApprovalRequest {
  +id: INT <<PK>>
  +timeEntryId: INT <<FK>> <<UNIQUE>>
  +reviewerId: INT <<FK>>
  +status: ENUM(pending,approved,rejected)
  +rejectionReason: TEXT
  +reviewedAt: DATETIME
  +createdAt: DATETIME
  +updatedAt: DATETIME
  --
  +approve(reviewerId): void
  +reject(reviewerId, reason): void
}

class Notification {
  +id: INT <<PK>>
  +userId: INT <<FK>>
  +type: ENUM(approval,rejection,assignment,system)
  +message: VARCHAR(500)
  +isRead: BOOLEAN
  +relatedEntityType: VARCHAR(50)
  +relatedEntityId: INT
  +createdAt: DATETIME
  --
  +markAsRead(): void
}

class AuditLog {
  +id: INT <<PK>>
  +actorId: INT <<FK>>
  +action: ENUM(CREATE,UPDATE,DELETE,APPROVE,REJECT,LOGIN,LOGOUT)
  +entityType: VARCHAR(50)
  +entityId: INT
  +changes: JSON
  +ipAddress: VARCHAR(45)
  +createdAt: DATETIME
}

' Relationships
User "1" --> "0..*" Project : manages >
User "0..*" <--> "0..*" Project : assigned to\n(via ProjectMember)
ProjectMember ..> User
ProjectMember ..> Project
User "1" --> "0..*" Task : assigned to >
User "1" --> "0..*" TimeEntry : submits >
User "1" --> "0..*" Notification : receives >
User "1" --> "0..*" AuditLog : performs >

Project "1" --> "1..*" Task : contains >
Project "1" --> "0..*" TimeEntry : tracks >

Task "1" --> "0..*" TimeEntry : logged against >

TimeEntry "1" --> "1" ApprovalRequest : creates >
User "1" --> "0..*" ApprovalRequest : reviews >

@enduml
```

---

### 9.3 Sequence Diagram — Log Work Hours Flow

This diagram traces the complete path of a work-hour submission from the employee clicking "Submit" in the React form through the API stack to the database, and the subsequent Redux state update and UI feedback.

```plantuml
@startuml WorkTrack_Sequence_LogHours
skinparam sequenceMessageAlign center
skinparam responseMessageBelowArrow true

actor "Employee" as EMP
participant "LogHoursPage\n(React)" as PAGE
participant "RTK Query\n(timeEntriesApi)" as RTKQ
participant "Express\nRouter" as ROUTER
participant "auth\nMiddleware" as AUTH
participant "rbac\nMiddleware" as RBAC
participant "TimeEntry\nController" as CTRL
participant "TimeEntry\nService" as SVC
participant "Sequelize\nORM" as ORM
database "MySQL" as DB
participant "Redux\nStore" as REDUX

EMP -> PAGE : Fill form and click "Submit"
activate PAGE

PAGE -> PAGE : Client-side validation\n(hours range, date not future)
alt Validation fails
  PAGE -> EMP : Show inline error messages
else Validation passes
  PAGE -> RTKQ : dispatch useCreateTimeEntryMutation({\n  projectId, taskId, date, hours, description\n})
  activate RTKQ

  RTKQ -> ROUTER : POST /api/v1/time-entries\nAuthorization: Bearer <accessToken>
  activate ROUTER

  ROUTER -> AUTH : verifyToken(req)
  activate AUTH
  AUTH -> AUTH : jwt.verify(token, JWT_SECRET)
  alt Token invalid or expired
    AUTH -> ROUTER : 401 Unauthorized
    ROUTER -> RTKQ : HTTP 401
    RTKQ -> PAGE : RTK Query error state
    PAGE -> EMP : Show "Session expired" toast\n+ redirect to /login
  else Token valid
    AUTH -> ROUTER : next() — req.user = { id, role }
    deactivate AUTH
  end

  ROUTER -> RBAC : checkRole(['employee','manager','admin'])
  activate RBAC
  RBAC -> ROUTER : next() — role permitted
  deactivate RBAC

  ROUTER -> CTRL : createTimeEntry(req, res)
  activate CTRL

  CTRL -> SVC : createTimeEntry(userId, dto)
  activate SVC

  SVC -> SVC : Validate: date not in future
  SVC -> SVC : Validate: hours 0.5–24.0
  SVC -> ORM : ProjectMember.findOne({ projectId, userId })
  activate ORM
  ORM -> DB : SELECT * FROM project_members\nWHERE project_id=? AND user_id=?
  DB --> ORM : row | null
  ORM --> SVC : member | null
  deactivate ORM

  alt User not assigned to project
    SVC -> CTRL : throw ForbiddenError
    CTRL -> ROUTER : HTTP 403 { message: "Not assigned to project" }
    ROUTER -> RTKQ : HTTP 403
    RTKQ -> PAGE : RTK Query error
    PAGE -> EMP : Show error toast
  else User is assigned
    SVC -> ORM : TimeEntry.create({ userId, projectId, taskId, date, hours, description, status:'pending' })
    activate ORM
    ORM -> DB : INSERT INTO time_entries (...)
    DB --> ORM : inserted row
    ORM --> SVC : TimeEntry instance
    deactivate ORM

    SVC -> ORM : ApprovalRequest.create({ timeEntryId, status:'pending' })
    activate ORM
    ORM -> DB : INSERT INTO approval_requests (...)
    DB --> ORM : inserted row
    deactivate ORM

    SVC -> ORM : AuditLog.create({ actorId, action:'CREATE', entityType:'TimeEntry', ... })
    activate ORM
    ORM -> DB : INSERT INTO audit_logs (...)
    deactivate ORM

    SVC --> CTRL : { timeEntry }
    deactivate SVC

    CTRL --> ROUTER : HTTP 201 { status:'success', data:{ timeEntry } }
    deactivate CTRL
    ROUTER --> RTKQ : HTTP 201
    deactivate ROUTER

    RTKQ -> RTKQ : Invalidate 'TimeEntries' cache tag
    RTKQ --> PAGE : mutation result (success)
    deactivate RTKQ

    PAGE -> REDUX : dispatch(showToast({ message:'Hours logged', type:'success' }))
    REDUX -> PAGE : re-render with success state
    deactivate PAGE

    PAGE -> EMP : Display success toast\n+ reset form
  end
end

@enduml
```

---

### 9.4 Sequence Diagram — Approval Workflow

This diagram covers the manager's approval and rejection actions, including the notification generated for the employee on each decision.

```plantuml
@startuml WorkTrack_Sequence_Approval
skinparam sequenceMessageAlign center
skinparam responseMessageBelowArrow true

actor "Manager" as MGR
actor "Employee" as EMP
participant "ApprovalQueue\nPage (React)" as PAGE
participant "RTK Query\n(approvalsApi)" as RTKQ
participant "Express\nRouter" as ROUTER
participant "auth+rbac\nMiddleware" as MW
participant "Approval\nController" as CTRL
participant "Approval\nService" as SVC
participant "Notification\nService" as NSVC
participant "Sequelize\nORM" as ORM
database "MySQL" as DB
participant "Employee\nUI (React)" as EMPUI

MGR -> PAGE : Navigate to /approvals
PAGE -> RTKQ : useGetPendingApprovalsQuery()
RTKQ -> ROUTER : GET /api/v1/approvals/pending
ROUTER -> MW : verify JWT + check role (manager/admin)
MW --> ROUTER : authorized
ROUTER -> CTRL : getPendingApprovals(req, res)
CTRL -> ORM : ApprovalRequest.findAll({ status:'pending', project.managerId = req.user.id })
ORM -> DB : SELECT with JOINs
DB --> ORM : rows
ORM --> CTRL : ApprovalRequest[]
CTRL --> ROUTER : HTTP 200 { entries[] }
ROUTER --> RTKQ : HTTP 200
RTKQ --> PAGE : pending entries list
PAGE -> MGR : Render approval queue table

alt Manager clicks "Approve"
  MGR -> PAGE : Click Approve on entry #42
  PAGE -> RTKQ : useApproveEntryMutation(42)
  RTKQ -> ROUTER : POST /api/v1/approvals/42/approve
  ROUTER -> MW : verify JWT + role
  MW --> ROUTER : authorized
  ROUTER -> CTRL : approveEntry(req, res)
  CTRL -> SVC : approveEntry(42, reviewerId)
  activate SVC
  SVC -> ORM : TimeEntry.update({ status:'approved' }, { where: { id:42 } })
  ORM -> DB : UPDATE time_entries SET status='approved' WHERE id=42
  SVC -> ORM : ApprovalRequest.update({ status:'approved', reviewerId, reviewedAt:NOW() })
  ORM -> DB : UPDATE approval_requests ...
  SVC -> NSVC : createNotification({ userId: entry.userId, type:'approval', message:'Your entry was approved.' })
  activate NSVC
  NSVC -> ORM : Notification.create(...)
  ORM -> DB : INSERT INTO notifications ...
  deactivate NSVC
  SVC -> ORM : AuditLog.create({ action:'APPROVE', ... })
  ORM -> DB : INSERT INTO audit_logs ...
  SVC --> CTRL : { timeEntry }
  deactivate SVC
  CTRL --> ROUTER : HTTP 200 { status:'success', data:{ timeEntry } }
  ROUTER --> RTKQ : HTTP 200
  RTKQ -> RTKQ : Invalidate 'Approvals', 'TimeEntries', 'Notifications' cache
  RTKQ --> PAGE : success
  PAGE -> MGR : Remove entry from queue\n+ show success toast

else Manager clicks "Reject"
  MGR -> PAGE : Click Reject → enter reason → confirm
  PAGE -> RTKQ : useRejectEntryMutation({ id:42, reason:'Hours exceed task estimate' })
  RTKQ -> ROUTER : POST /api/v1/approvals/42/reject\n{ reason: 'Hours exceed task estimate' }
  ROUTER -> MW : verify JWT + role
  MW --> ROUTER : authorized
  ROUTER -> CTRL : rejectEntry(req, res)
  CTRL -> SVC : rejectEntry(42, reviewerId, reason)
  activate SVC
  SVC -> ORM : TimeEntry.update({ status:'rejected' })
  ORM -> DB : UPDATE time_entries ...
  SVC -> ORM : ApprovalRequest.update({ status:'rejected', rejectionReason, reviewedAt:NOW() })
  ORM -> DB : UPDATE approval_requests ...
  SVC -> NSVC : createNotification({ userId: entry.userId, type:'rejection',\n  message:'Entry rejected: Hours exceed task estimate' })
  NSVC -> ORM : Notification.create(...)
  ORM -> DB : INSERT INTO notifications ...
  SVC -> ORM : AuditLog.create({ action:'REJECT', ... })
  deactivate SVC
  CTRL --> ROUTER : HTTP 200
  ROUTER --> RTKQ : HTTP 200
  RTKQ --> PAGE : success
  PAGE -> MGR : Remove entry from queue\n+ show success toast
end

' Employee sees notification
EMP -> EMPUI : Clicks notification bell
EMPUI -> RTKQ : useGetNotificationsQuery()
RTKQ -> ROUTER : GET /api/v1/notifications
ROUTER --> CTRL : getNotifications(req.user.id)
CTRL -> ORM : Notification.findAll({ userId: req.user.id })
ORM -> DB : SELECT * FROM notifications WHERE user_id=?
DB --> ORM : notifications[]
CTRL --> ROUTER : HTTP 200 { notifications[], unreadCount }
ROUTER --> RTKQ : HTTP 200
RTKQ --> EMPUI : notification list
EMPUI -> EMP : Show approval/rejection notification in dropdown

@enduml
```

---

### 9.5 Activity Diagram — Authentication Flow

This diagram models the complete login flow including client-side validation, API call, token storage, and error paths for invalid credentials and locked accounts.

```plantuml
@startuml WorkTrack_Activity_Auth
skinparam activityBorderColor #333333
skinparam activityBackgroundColor #FAFAFA
skinparam arrowColor #555555
start

:User opens /login page;
:Enter email and password;

:Client-side validation;
if (Email format valid AND\nPassword not empty?) then (yes)
else (no)
  :Display inline field\nerror messages;
  stop
endif

:Dispatch loginMutation(email, password)\nvia RTK Query;
:Show loading spinner;

:POST /api/v1/auth/login;

:Express: validate request body\n(express-validator);
if (Validation passes?) then (yes)
else (no)
  :Return HTTP 422\n{ errors[] };
  :Display API error\nmessages on form;
  stop
endif

:Lookup user by email in MySQL;
if (User found?) then (yes)
else (no)
  :Return HTTP 401\n"Invalid credentials";
  :Display "Invalid email or password"\n(generic — no information leak);
  stop
endif

if (User isActive = true?) then (yes)
else (no)
  :Return HTTP 403\n"Account deactivated";
  :Display "Account deactivated.\nContact administrator.";
  stop
endif

if (Failed login attempts < 5\nin last 15 minutes?) then (yes)
else (no)
  :Return HTTP 423\n"Account temporarily locked";
  :Display "Account locked. Try again in X minutes.";
  stop
endif

:bcrypt.compare(password, passwordHash);
if (Password matches?) then (yes)
else (no)
  :Increment failedAttempts counter;
  :Record failed LOGIN in audit_log;
  :Return HTTP 401\n"Invalid credentials";
  :Display "Invalid email or password";
  stop
endif

:Reset failedAttempts counter;
:Record successful LOGIN in audit_log;
:Update lastLoginAt timestamp;

:Generate accessToken (JWT, HS256, 1h expiry);
:Generate refreshToken (JWT, HS256, 7d expiry);

:Return HTTP 200\n{ accessToken, refreshToken, user };

:RTK Query receives response;
:Dispatch authSlice.setCredentials({ user, accessToken });
:Store accessToken in Redux state;
:Store refreshToken in localStorage\n(for session persistence);

:React Router: navigate to /dashboard;

:Render Dashboard page;
:RTK Query auto-populates\ncache with user data;

stop

@enduml
```

---

### 9.6 Component Architecture Diagram

This diagram illustrates the React component hierarchy from the application root through routing, authentication guard, shared layout, and individual page components down to shared child components.

```plantuml
@startuml WorkTrack_ComponentArchitecture
skinparam componentStyle rectangle
skinparam backgroundColor #FFFFFF

package "main.jsx" {
  component [BrowserRouter] as Router
  component [Provider\n(Redux Store)] as Provider
}

package "App.jsx" {
  component [App] as App
}

package "Route Guards" {
  component [AuthGuard\n(redirects to /login\nif not authenticated)] as AuthGuard
  component [RoleGuard\n(redirects if role\nnot permitted)] as RoleGuard
}

package "Layout" {
  component [AppLayout] as Layout
  component [Navbar\n(logo, user menu,\nnotification bell)] as Navbar
  component [Sidebar\n(nav links,\nrole-filtered)] as Sidebar
  component [ToastContainer] as Toast
  component [ErrorBoundary] as EB
}

package "Pages" {
  component [LoginPage] as Login
  component [DashboardPage] as Dashboard
  component [ProjectsPage] as Projects
  component [ProjectDetailPage] as ProjectDetail
  component [TasksPage] as Tasks
  component [LogHoursPage] as LogHours
  component [MyEntriesPage] as MyEntries
  component [ApprovalQueuePage] as Approvals
  component [ReportsPage] as Reports
  component [AdminPanel] as Admin
  component [SettingsPage] as Settings
}

package "Shared Components" {
  component [DataTable\n(sortable, paginated)] as DataTable
  component [FilterPanel] as FilterPanel
  component [ConfirmModal] as ConfirmModal
  component [StatusBadge] as StatusBadge
  component [DateRangePicker] as DatePicker
  component [HoursBarChart\n(react-chartjs-2)] as BarChart
  component [HoursLineChart] as LineChart
  component [PieDistribution] as PieChart
  component [NotificationDropdown] as NotifDropdown
  component [ProjectSelector] as ProjSelect
  component [TaskSelector] as TaskSelect
}

package "RTK Query Hooks" {
  component [authApi] as AuthAPI
  component [projectsApi] as ProjAPI
  component [tasksApi] as TaskAPI
  component [timeEntriesApi] as EntryAPI
  component [approvalsApi] as ApprovalAPI
  component [reportsApi] as ReportAPI
  component [notificationsApi] as NotifAPI
}

' Tree structure
Provider --> Router
Router --> App
App --> Login : "/login (public)"
App --> AuthGuard : "/dashboard, /projects, ..."
AuthGuard --> Layout
Layout --> Navbar
Layout --> Sidebar
Layout --> Toast
Layout --> EB
EB --> Dashboard
EB --> Projects
EB --> ProjectDetail
EB --> Tasks
EB --> LogHours
EB --> MyEntries
EB --> RoleGuard
RoleGuard --> Approvals : "Manager | Admin"
RoleGuard --> Reports : "Manager | Admin"
RoleGuard --> Admin : "Admin only"
EB --> Settings

' Shared component usage (selected key ones)
Dashboard --> BarChart
Dashboard --> LineChart
Dashboard --> FilterPanel
Projects --> DataTable
Projects --> StatusBadge
ProjectDetail --> DataTable
ProjectDetail --> ProjSelect
LogHours --> ProjSelect
LogHours --> TaskSelect
LogHours --> DatePicker
Approvals --> DataTable
Approvals --> ConfirmModal
Reports --> FilterPanel
Reports --> BarChart
Reports --> LineChart
Reports --> PieChart
Reports --> DataTable
Navbar --> NotifDropdown

' API hook usage
Dashboard --> ReportAPI
Projects --> ProjAPI
Tasks --> TaskAPI
LogHours --> EntryAPI
Approvals --> ApprovalAPI
Reports --> ReportAPI
Admin --> AuthAPI
Navbar --> NotifAPI

@enduml
```

---
## 10. Verification & Validation

### 10.1 Test Cases

| TC-ID | Feature | Objective | Preconditions | Steps | Expected Result | FR/NFR Ref |
|---|---|---|---|---|---|---|
| TC-01 | Authentication | Valid login returns tokens | DB seeded with active user `employee@ocp.ma` / `Test1234!` | POST `/api/v1/auth/login` with valid credentials | HTTP 200; response contains `accessToken`, `refreshToken`, `user.role` | FR-1.1 |
| TC-02 | Authentication | Invalid password rejected | Active user exists | POST `/api/v1/auth/login` with wrong password | HTTP 401; message: "Invalid credentials"; no token issued | FR-1.2 |
| TC-03 | Authentication | Unknown email rejected | — | POST `/api/v1/auth/login` with non-existent email | HTTP 401; same generic message as TC-02 (no user-enumeration leak) | FR-1.2 |
| TC-04 | Authentication | Deactivated account blocked | User `is_active = false` | POST `/api/v1/auth/login` with deactivated user credentials | HTTP 403; message: "Account deactivated" | FR-2.4 |
| TC-05 | Authentication | Protected route without token | — | GET `/api/v1/projects` with no `Authorization` header | HTTP 401; message: "No token provided" | FR-1.5, NFR-S-02 |
| TC-06 | Authentication | Expired token rejected | Valid user session; manipulate token `exp` claim | GET `/api/v1/auth/me` with expired JWT | HTTP 401; message: "Token expired" | FR-1.5, NFR-S-03 |
| TC-07 | Authentication | Token refresh rotates refresh token | User logged in; holds valid refresh token | POST `/api/v1/auth/refresh` with valid refresh token | HTTP 200; new `accessToken` issued; new `refreshToken` different from old one | FR-1.3 |
| TC-08 | Authentication | Logout invalidates refresh token | User logged in | POST `/api/v1/auth/logout` → then POST `/api/v1/auth/refresh` with old refresh token | Logout: HTTP 204; Refresh attempt: HTTP 401 | FR-1.4 |
| TC-09 | Authentication | Password change requires correct current password | Authenticated user | PUT `/api/v1/auth/password` with wrong `currentPassword` | HTTP 401; password not changed | FR-1.7 |
| TC-10 | RBAC | Employee cannot access admin endpoints | Authenticated as employee | GET `/api/v1/users` | HTTP 403; message: "Insufficient permissions" | FR-2.1, FR-10.1 |
| TC-11 | RBAC | Manager cannot access another manager's project | Two managers; each owns one project | Manager A calls GET `/api/v1/approvals/pending`; verifies only own project entries appear | Only Manager A's project entries in response; Manager B's entries absent | FR-6.1, FR-3.2 |
| TC-12 | User Management | Admin creates user; email uniqueness enforced | Admin authenticated; email `dup@ocp.ma` already exists | POST `/api/v1/users` with `email: "dup@ocp.ma"` | HTTP 409; message: "Email already in use" | FR-2.6 |
| TC-13 | User Management | Admin deactivates user; deactivated user cannot log in | Admin authenticated; target user active | DELETE `/api/v1/users/:id` → POST `/api/v1/auth/login` with deactivated user | DELETE: HTTP 200; Login: HTTP 403 | FR-2.3, FR-2.4 |
| TC-14 | Project Management | Manager creates project | Manager authenticated | POST `/api/v1/projects` with valid payload | HTTP 201; project returned; project record in DB; audit log entry created | FR-3.1, FR-10.1 |
| TC-15 | Project Management | Employee cannot log hours on unassigned project | Employee authenticated; project exists; employee not a member | POST `/api/v1/time-entries` with projectId of unassigned project | HTTP 403; message: "Not assigned to project" | FR-3.5 |
| TC-16 | Project Management | Archived project blocks new entries | Project `status = 'archived'` | POST `/api/v1/time-entries` referencing archived project | HTTP 422; message: "Project is archived" | FR-3.3 |
| TC-17 | Task Management | Delete task with time entries blocked | Task has ≥1 time_entry record | DELETE `/api/v1/tasks/:id` | HTTP 409; message: "Task has logged hours; cannot delete" | FR-4.4 |
| TC-18 | Work-Hour Logging | Future date rejected | Employee authenticated | POST `/api/v1/time-entries` with `date` = tomorrow | HTTP 422; message: "Date cannot be in the future" | FR-5.2 |
| TC-19 | Work-Hour Logging | Hours out of range rejected | Employee authenticated | POST `/api/v1/time-entries` with `hours = 0` | HTTP 422; validation error on `hours` field | FR-5.3 |
| TC-20 | Work-Hour Logging | Daily 24-hour cap enforced | Employee already has 20h approved entries for date X | POST `/api/v1/time-entries` with `date = X`, `hours = 5` | HTTP 422; message: "Daily hours limit of 24 exceeded" | FR-5.6 |
| TC-21 | Work-Hour Logging | Employee cannot edit approved entry | Time entry `status = 'approved'` | PUT `/api/v1/time-entries/:id` with `hours = 8` | HTTP 422; message: "Approved entries cannot be modified" | FR-5.5 |
| TC-22 | Approval Workflow | Approve entry generates notification | Manager authenticated; pending entry exists | POST `/api/v1/approvals/:id/approve` | HTTP 200; time_entry status = 'approved'; notification created for employee; audit log entry created | FR-6.2, FR-6.4, FR-10.1 |
| TC-23 | Approval Workflow | Reject without reason fails validation | Manager authenticated | POST `/api/v1/approvals/:id/reject` with no `reason` field | HTTP 422; validation error on `reason` | FR-6.3 |
| TC-24 | Approval Workflow | Bulk approve updates multiple entries | Manager authenticated; 3 pending entries from own project | POST `/api/v1/approvals/bulk-approve` with `ids: [1,2,3]` | HTTP 200; all 3 entries status = 'approved'; 3 notifications created | FR-6.6 |
| TC-25 | Reporting | CSV export contains correct columns | Manager authenticated; approved entries in date range | GET `/api/v1/reports/export/csv?startDate=2026-05-01&endDate=2026-05-31` | HTTP 200; Content-Type: text/csv; file contains header row with Employee Name, Project, Task, Date, Hours, Status, Description; data rows match DB | FR-8.1, FR-8.3 |
| TC-26 | Reporting | PDF export is valid PDF | Manager authenticated | GET `/api/v1/reports/export/pdf?startDate=2026-05-01&endDate=2026-05-31` | HTTP 200; Content-Type: application/pdf; file opens correctly; contains title and data table | FR-8.2 |
| TC-27 | Reporting | Employee sees only own data in reports | Employee authenticated | GET `/api/v1/reports/summary` | Response data contains only entries where `user_id = req.user.id` | FR-7.6 |
| TC-28 | Notifications | Notification bell count | Employee has 3 unread notifications | GET `/api/v1/notifications` | HTTP 200; `unreadCount = 3`; `notifications` array has 3 items with `isRead = false` | FR-9.1, FR-9.2 |
| TC-29 | Audit Log | Audit entry created on time entry create | Admin authenticated | POST `/api/v1/time-entries` (as employee) → GET `/api/v1/audit-logs?entityType=TimeEntry&action=CREATE` (as admin) | Audit log contains 1 new entry with `action:'CREATE'`, `entityType:'TimeEntry'`, correct `actorId` | FR-10.1, FR-10.2 |
| TC-30 | Security / NFR | Rate limiter blocks after 100 requests | — | Send 101 POST requests to `/api/v1/auth/login` within 15 minutes from same IP | First 100: normal responses; 101st: HTTP 429 "Too Many Requests" | NFR-S-05 |
| TC-31 | NFR — Performance | Report summary responds within 2s | 10,000 time entries seeded | GET `/api/v1/reports/summary?startDate=2026-01-01&endDate=2026-05-31` (timed) | Response time ≤ 2,000 ms | NFR-P-02 |
| TC-32 | NFR — Security headers | Helmet security headers present | Server running | GET `/api/v1/auth/login` (inspect response headers) | Headers include `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security` | NFR-S-01, FR-10.6 |

---

### 10.2 Traceability Matrix

| FR/NFR ID | Description | Priority | Test Case(s) | Status |
|---|---|---|---|---|
| FR-1.1 | Login returns JWT tokens | Must | TC-01 | Covered |
| FR-1.2 | Invalid credentials return 401 | Must | TC-02, TC-03 | Covered |
| FR-1.3 | Refresh token rotates | Must | TC-07 | Covered |
| FR-1.4 | Logout invalidates refresh token | Must | TC-08 | Covered |
| FR-1.5 | Protected routes require JWT | Must | TC-05, TC-06 | Covered |
| FR-1.6 | Account lockout after 5 failures | Should | TC-30 (partial) | GAP — dedicated lockout test needed |
| FR-1.7 | Password change requires current password | Must | TC-09 | Covered |
| FR-1.8 | GET /auth/me returns profile | Must | TC-05 (implicit) | GAP — dedicated positive test needed |
| FR-2.1 | Admin creates users | Must | TC-10 (RBAC), TC-12 | Covered |
| FR-2.2 | Admin updates users | Must | — | GAP |
| FR-2.3 | Admin deactivates users | Must | TC-13 | Covered |
| FR-2.4 | Deactivated users blocked at login | Must | TC-04, TC-13 | Covered |
| FR-2.5 | List users with filters | Should | — | GAP |
| FR-2.6 | Email uniqueness enforced | Must | TC-12 | Covered |
| FR-3.1 | Create project | Must | TC-14 | Covered |
| FR-3.2 | Update project | Must | TC-11 (RBAC scope) | Covered |
| FR-3.3 | Archive project blocks entries | Must | TC-16 | Covered |
| FR-3.4 | Assign/remove team members | Must | — | GAP |
| FR-3.5 | Employees can't log on unassigned projects | Must | TC-15 | Covered |
| FR-3.6 | Paginated project list | Should | — | GAP |
| FR-3.7 | Project summary totals | May | — | Not required |
| FR-4.1 | Create task | Must | TC-17 (implicit) | Covered |
| FR-4.2 | Update task status | Must | — | GAP |
| FR-4.3 | Delete task (no entries) | Must | TC-17 | Covered |
| FR-4.4 | Delete task with entries blocked | Should | TC-17 | Covered |
| FR-4.5 | List tasks with filters | Should | — | GAP |
| FR-4.6 | Task completion percentage | May | — | Not required |
| FR-5.1 | Submit time entry | Must | TC-01 (setup), TC-18 (negative) | Covered |
| FR-5.2 | Future date rejected | Must | TC-18 | Covered |
| FR-5.3 | Hours range validation | Must | TC-19 | Covered |
| FR-5.4 | New entries start as Pending | Must | TC-22 (implicit) | Covered |
| FR-5.5 | Cannot edit approved entry | Must | TC-21 | Covered |
| FR-5.6 | Daily 24h cap | Should | TC-20 | Covered |
| FR-5.7 | Employee entry list with filters | Should | TC-27 | Covered |
| FR-5.8 | Weekly summary bar | May | — | Not required |
| FR-6.1 | Pending queue scoped to manager | Must | TC-11 | Covered |
| FR-6.2 | Approve entry | Must | TC-22 | Covered |
| FR-6.3 | Reject with reason | Must | TC-23 | Covered |
| FR-6.4 | Notification on approve/reject | Must | TC-22 | Covered |
| FR-6.5 | Admin can approve any entry | Should | — | GAP |
| FR-6.6 | Bulk approve | Should | TC-24 | Covered |
| FR-6.7 | Daily digest notification | May | — | Not required |
| FR-7.1 | Dashboard KPI cards | Must | — | GAP |
| FR-7.2 | Bar chart hours by project | Must | — | GAP |
| FR-7.3 | Line chart hours over time | Must | — | GAP |
| FR-7.4 | Pie chart by employee | Should | — | GAP |
| FR-7.5 | Filter panel on dashboard | Must | — | GAP |
| FR-7.6 | RBAC scope on reports | Must | TC-27 | Covered |
| FR-7.7 | Top 5 active employees | Should | — | GAP |
| FR-8.1 | CSV export | Must | TC-25 | Covered |
| FR-8.2 | PDF export | Must | TC-26 | Covered |
| FR-8.3 | RBAC on export | Should | TC-27 (partial) | Covered |
| FR-8.4 | Summary PDF with charts | May | — | Not required |
| FR-9.1 | Notification persistence | Must | TC-28 | Covered |
| FR-9.2 | Notification bell count | Must | TC-28 | Covered |
| FR-9.3 | Mark individual read | Must | — | GAP |
| FR-9.4 | Mark all read | Should | — | GAP |
| FR-9.5 | Notification on project assignment | Should | — | GAP |
| FR-9.6 | Notification pagination | May | — | Not required |
| FR-10.1 | Audit log on all mutations | Must | TC-22, TC-29 | Covered |
| FR-10.2 | Audit log fields | Must | TC-29 | Covered |
| FR-10.3 | Audit log append-only | Must | — | GAP |
| FR-10.4 | Admin audit log viewer | Should | — | GAP |
| FR-10.5 | HTTPS in production | Must | — | GAP — deployment test |
| FR-10.6 | Security headers | Must | TC-32 | Covered |
| NFR-P-01 | List endpoints ≤ 500ms p95 | Must | — | GAP |
| NFR-P-02 | Report endpoints ≤ 2s p95 | Must | TC-31 | Covered |
| NFR-P-03 | FCP ≤ 3s | Should | — | GAP |
| NFR-S-01 | Passwords bcrypt hashed | Must | TC-01 (implicit) | Covered |
| NFR-S-02 | JWT HS256, min 256-bit secret | Must | TC-05 | Covered |
| NFR-S-03 | Expired token rejected | Must | TC-06 | Covered |
| NFR-S-04 | Parameterized queries | Must | All DB tests | Covered |
| NFR-S-05 | Rate limiting on auth | Must | TC-30 | Covered |
| NFR-S-06 | Sensitive fields excluded | Should | TC-01 (inspect response) | Covered |
| NFR-R-01 | Global error handler | Must | TC-05, TC-06 | Covered |
| NFR-R-02 | Idempotent migrations | Must | — | GAP |
| NFR-U-01 | Responsive 768px+ | Must | — | GAP — manual UI test |
| NFR-U-02 | Inline validation ≤ 500ms | Must | — | GAP — manual UI test |
| NFR-M-01 | Naming conventions | Must | — | Code review |
| NFR-M-02 | No Sequelize in controllers | Should | — | Code review |
| NFR-SC-01 | Stateless JWT scalable | Should | TC-07 (implicit) | Covered |

---

## 11. Operational Procedures

### 11.1 Local Development Setup

#### Backend

```bash
# 1. Clone the repository
git clone https://github.com/<org>/worktrack.git
cd worktrack/backend

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env with your local MySQL credentials and JWT secrets

# 4. Create the database
mysql -u root -p -e "CREATE DATABASE worktrack_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 5. Run migrations
npx sequelize-cli db:migrate

# 6. Seed initial data
npx sequelize-cli db:seed:all

# 7. Start the development server (with auto-reload)
npm run dev
# Server listens on http://localhost:5000
```

#### Frontend

```bash
# 1. Navigate to frontend directory
cd worktrack/frontend

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Set VITE_API_BASE_URL=http://localhost:5000/api/v1

# 4. Start Vite dev server
npm run dev
# SPA available at http://localhost:5173
```

#### Running Tests

```bash
# Backend unit + integration tests
cd worktrack/backend
npm test

# Run tests with coverage report
npm run test:coverage

# Run a specific test file
npx jest tests/integration/auth.test.js
```

---

### 11.2 Environment Variables

#### Backend `.env.example`

| Variable | Type | Example Value | Description |
|---|---|---|---|
| `NODE_ENV` | string | `development` | Runtime environment (`development` / `production`) |
| `PORT` | integer | `5000` | Express server port |
| `DB_HOST` | string | `localhost` | MySQL host |
| `DB_PORT` | integer | `3306` | MySQL port |
| `DB_NAME` | string | `worktrack_dev` | Database name |
| `DB_USER` | string | `worktrack_user` | MySQL username |
| `DB_PASSWORD` | string | `s3cur3P@ss` | MySQL password |
| `JWT_ACCESS_SECRET` | string | `<min-256-bit-random-hex>` | JWT access token signing secret |
| `JWT_REFRESH_SECRET` | string | `<min-256-bit-random-hex>` | JWT refresh token signing secret |
| `JWT_ACCESS_EXPIRES` | string | `1h` | Access token expiry (ms/zeit format) |
| `JWT_REFRESH_EXPIRES` | string | `7d` | Refresh token expiry |
| `CORS_ORIGIN` | string | `http://localhost:5173` | Allowed CORS origin(s) (comma-separated) |
| `RATE_LIMIT_WINDOW_MS` | integer | `900000` | Rate limit window in ms (15 min = 900000) |
| `RATE_LIMIT_MAX` | integer | `100` | Max requests per window per IP |
| `BCRYPT_SALT_ROUNDS` | integer | `12` | bcrypt cost factor |

#### Frontend `.env.example`

| Variable | Type | Example Value | Description |
|---|---|---|---|
| `VITE_API_BASE_URL` | string | `http://localhost:5000/api/v1` | Base URL for all RTK Query requests |
| `VITE_APP_NAME` | string | `WorkTrack` | Application display name |
| `VITE_APP_VERSION` | string | `1.0.0` | Display version in footer |

---

### 11.3 Database Migration and Seeding Commands

```bash
# Apply all pending migrations
npx sequelize-cli db:migrate

# Rollback the last migration batch
npx sequelize-cli db:migrate:undo

# Rollback all migrations (full reset)
npx sequelize-cli db:migrate:undo:all

# Run all seed files
npx sequelize-cli db:seed:all

# Run a specific seeder
npx sequelize-cli db:seed --seed 20260415000001-demo-users.js

# Undo all seed data (if seeders implement down())
npx sequelize-cli db:seed:undo:all

# Full development reset (drop → migrate → seed)
npx sequelize-cli db:migrate:undo:all && \
npx sequelize-cli db:migrate && \
npx sequelize-cli db:seed:all
```

#### Seeder File Execution Order

| File | Contents |
|---|---|
| `20260415000001-admin-user.js` | Admin account (`admin@ocp.ma`) |
| `20260415000002-demo-users.js` | 3 managers, 5 employees |
| `20260415000003-demo-projects.js` | 2 active projects |
| `20260415000004-demo-tasks.js` | 8 tasks across projects |
| `20260415000005-demo-project-members.js` | Member assignments |
| `20260415000006-demo-time-entries.js` | 30 days of sample entries |

---

### 11.4 Production Deployment Overview

The following is a reference procedure for deploying WorkTrack to an on-premises Linux server (Ubuntu 22.04 assumed).

**Prerequisites:**
- Node.js 20 LTS installed (`nvm install 20`)
- MySQL 8.x installed and running; database and user created
- `pm2` installed globally (`npm install -g pm2`)
- Nginx installed for reverse proxy
- TLS certificate available (corporate or self-signed)

**Backend deployment:**

```bash
# Clone and install
git clone https://github.com/<org>/worktrack.git /opt/worktrack
cd /opt/worktrack/backend
npm install --production

# Configure production .env
cp .env.example .env
# Set NODE_ENV=production, DB_*, JWT_*, CORS_ORIGIN

# Run migrations
npx sequelize-cli db:migrate

# Start with PM2
pm2 start server.js --name worktrack-api --env production
pm2 save
pm2 startup  # Enable auto-start on reboot
```

**Frontend build and serve:**

```bash
cd /opt/worktrack/frontend
npm install
VITE_API_BASE_URL=https://worktrack.ocp-safi.internal/api/v1 npm run build
# Output: frontend/dist/

# Copy dist to Nginx web root
cp -r dist /var/www/worktrack
```

**Nginx configuration (sketch):**

```nginx
server {
    listen 443 ssl;
    server_name worktrack.ocp-safi.internal;

    ssl_certificate     /etc/ssl/certs/worktrack.crt;
    ssl_certificate_key /etc/ssl/private/worktrack.key;

    # Serve React SPA
    root /var/www/worktrack;
    index index.html;
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy API requests
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# HTTP → HTTPS redirect
server {
    listen 80;
    server_name worktrack.ocp-safi.internal;
    return 301 https://$host$request_uri;
}
```

---

## 12. Appendix

### 12.1 Glossary

| Term | Definition |
|---|---|
| **Access Token** | Short-lived JWT (1 hour) presented in the `Authorization: Bearer` header to authenticate API requests |
| **Approval Queue** | The set of time entries in "Pending" status awaiting review by a manager |
| **Audit Log** | An append-only record of every mutating operation in the system, used for forensic traceability |
| **bcrypt** | A password-hashing function based on the Blowfish cipher, with a configurable work factor; used to store passwords securely |
| **Chef de projet** | French term for project manager — the Manager role in WorkTrack |
| **DSI** | Direction des Systèmes d'Information — OCP's IT department, the organizational client |
| **Employé** | French term for employee — the Employee role in WorkTrack |
| **JWT** | JSON Web Token — a compact, signed token encoding user identity claims for stateless authentication |
| **Monorepo** | A single Git repository containing multiple distinct packages or services (here: `backend/`, `frontend/`, `docs/`) |
| **ORM** | Object-Relational Mapper — Sequelize in this project; abstracts SQL queries into JavaScript model methods |
| **RBAC** | Role-Based Access Control — restricting system operations based on the role assigned to the authenticated user |
| **Refresh Token** | Long-lived JWT (7 days) used solely to obtain a new access token without re-entering credentials |
| **RTK Query** | Redux Toolkit Query — a data-fetching and caching layer integrated into Redux Toolkit that manages API call state |
| **Sequelize** | A Promise-based Node.js ORM for MySQL, PostgreSQL, and other relational databases |
| **SPA** | Single-Page Application — a web app that loads a single HTML page and dynamically updates content via JavaScript |
| **Time Entry** | A single record submitted by an employee representing hours worked on a specific task and project for a specific date |

### 12.2 Reference Documents

| Document | Source | Notes |
|---|---|---|
| OCP DSI Internship Project Brief | Internal — provided by OSAB | Primary requirements source |
| OFPPT BT Développement Digital Curriculum | OFPPT — 2024–2026 | Academic competency framework |
| Express.js Official Documentation | https://expressjs.com | API reference |
| Sequelize Documentation | https://sequelize.org | ORM reference |
| Redux Toolkit / RTK Query Docs | https://redux-toolkit.js.org | State management reference |
| React Documentation | https://react.dev | Component and hook reference |
| Bootstrap 5 Documentation | https://getbootstrap.com/docs/5.3 | UI component reference |
| OWASP REST Security Cheat Sheet | https://cheatsheetseries.owasp.org | Security guidelines |
| JWT.io RFC 7519 | https://datatracker.ietf.org/doc/html/rfc7519 | JWT specification |
| Conventional Commits Specification | https://www.conventionalcommits.org | Commit message format |

### 12.3 Changelog

| Version | Date | Author | Changes |
|---|---|---|---|
| 0.1.0 | 2026-04-15 | Moussa Rhali | Initial draft; sections 1–3 complete |
| 0.2.0 | 2026-04-22 | Moussa Rhali | Phases 1–4 detailed; FR list drafted |
| 0.5.0 | 2026-04-29 | Moussa Rhali | FR complete (30+ items); NFR added; API endpoint table first draft |
| 0.7.0 | 2026-05-06 | Moussa Rhali | UML diagrams added (PlantUML); data models finalized |
| 0.9.0 | 2026-05-10 | Moussa Rhali | Test cases (32 total); traceability matrix; operational procedures |
| 1.0.0 | 2026-05-26 | Moussa Rhali | First formal release; all sections finalized; submitted for OSAB review |

---

*End of Document — WorkTrack FSD v1.0.0*
*Author: Moussa Rhali | Reviewer: OSAB — OCP DSI Safi | Status: Draft*
