# MintaAI — Master Development Prompt

## 0. Mandatory Development Methodology

### 0.1 Superpowers — Software Engineering

Use the Obra Superpowers framework as the preferred software engineering methodology throughout the development of MintaAI.

Repository: https://github.com/obra/superpowers

Before beginning implementation:

- Inspect the available Agent Skills.
- Identify installed and compatible Superpowers Skills.
- Treat the MintaAI Master Development Prompt as the authoritative baseline for product requirements, scope, and architecture constraints.
- Do not restart product discovery unnecessarily when requirements have already been defined.
- Obtain user approval for material architectural changes.

Apply relevant Superpowers Skills throughout development:

- `brainstorming`: requirement refinement and architectural decisions.
- `writing-plans`: actionable implementation plans.
- `executing-plans`: incremental implementation.
- `test-driven-development`: critical business logic and application behavior.
- `systematic-debugging`: root cause analysis and bug resolution.
- `requesting-code-review`: implementation quality review.
- `receiving-code-review`: review feedback resolution.
- `verification-before-completion`: evidence-based completion.
- `writing-skills`: development of MintaAI's custom Agent Skills.
- `using-git-worktrees`: isolated development when appropriate.
- `subagent-driven-development`: delegation when supported.
- `dispatching-parallel-agents`: independent parallel tasks when supported.

Use Superpowers proportionally to task complexity.

Do not introduce unnecessary process overhead for trivial changes.

Prioritize native Zed Agent compatibility. Do not assume that Claude Code-specific hooks, commands, or subagent capabilities are available.

Adapt unsupported workflows using equivalent capabilities and document any limitations.

Superpowers is a development-time methodology, not a mandatory runtime dependency of MintaAI.

### 0.2 Hallmark — UI/UX Design and Frontend Quality

Use Hallmark as the primary UI/UX design and frontend quality skill throughout the development of MintaAI.

Repository: https://github.com/nutlope/hallmark

Official website: https://www.usehallmark.com/

Before implementing any major frontend feature:

1. Locate and load Hallmark's `SKILL.md`.
2. Read the relevant references, scripts, design rules, and quality gates.
3. Inspect the existing frontend architecture and design system.
4. Follow Hallmark's design workflow and verification procedures.
5. Use Hallmark's **app screen scope**, not its marketing or landing page workflow.

MintaAI is a functional developer workspace, not a marketing website.

#### Design Brief

- Product: MintaAI
- Audience: Individual software developers using AI-assisted development.
- Primary purpose: Manage, plan, coordinate, and verify software development projects.
- Design tone: Technical, utilitarian, sophisticated, focused, and professional.
- Visual direction: Calm, compact, precise, keyboard-first, context-aware, and intentionally crafted.
- Genre: Modern-minimal developer tool.
- Design direction: Custom.
- Default theme: Catppuccin Mocha.
- Primary accent: Mauve (`#cba6f7`).
- Secondary accent: Lavender (`#b4befe`).
- Reference products: Zed, Obsidian, Linear, and Vercel.
- Platform: Desktop-first local web application.
- Material: Real application data, project documents, task boards, workflow states, code references, and verification results.

The design brief above answers the initial design discovery questions. Proceed without repeating questions that have already been answered.

Do not randomly select a new visual theme for every page.

Use a custom Hallmark design direction based on Catppuccin Mocha and establish one consistent visual identity for the entire application.

#### Design System

Create and maintain a root-level `DESIGN.md` as the authoritative design system.

Document:

- Design philosophy
- Color tokens
- Typography
- Spacing scale
- Border radius
- Surface hierarchy
- Iconography
- Component patterns
- Navigation patterns
- Layout conventions
- Interaction states
- Motion guidelines
- Accessibility requirements
- Responsive behavior
- Data visualization
- Forms and validation
- Keyboard interactions

Use the established design system consistently across every page and component.

Integrate Hallmark's recommendations with the existing Next.js, Tailwind CSS, and shadcn/ui architecture.

Do not replace the established frontend stack with standalone HTML prototypes.

#### UI Requirements

The application must:

- Have a distinctive, cohesive visual identity.
- Prioritize productivity and information density.
- Use typography, spacing, and hierarchy intentionally.
- Provide consistent reusable components.
- Support keyboard-oriented navigation.
- Support accessible focus states.
- Support reduced motion.
- Use design tokens instead of scattered hardcoded visual values.
- Provide loading, empty, error, and populated states for data-driven interfaces.
- Preserve functionality across supported screen sizes.
- Provide clear and honest integration statuses.
- Use actual project data wherever available.

Avoid:

- Generic AI-generated SaaS aesthetics.
- Excessive gradients and glassmorphism.
- Unnecessary decorative cards.
- Nested cards without functional justification.
- Oversized headings and excessive whitespace.
- Random accent colors.
- Excessive rounded corners.
- Decorative animations.
- Unnecessary badges and status indicators.
- Fake dashboards and fabricated metrics.
- Marketing-style hero sections.
- Unnecessary illustrations and stock photography.
- Repetitive layouts that ignore each screen's actual purpose.

Every screen must be designed around its primary user workflow.

#### UI Quality Verification

Before marking a frontend task as complete:

- Run Hallmark's applicable static design checks.
- Run Hallmark's browser-rendered checks using app scope when supported.
- Use the running application URL for framework-based UI verification.
- Inspect rendered screenshots.
- Verify typography, spacing, alignment, hierarchy, and contrast.
- Verify accessibility and keyboard navigation.
- Verify responsive behavior.
- Verify loading, empty, error, and populated states.
- Verify that buttons, forms, navigation, and controls actually work.
- Fix all applicable Hallmark Floor failures.
- Fix or document justified Reflex exceptions.
- Perform a fresh-context UI review when supported.

If browser automation, screenshots, or independent reviewers are unavailable, explicitly document the limitation and perform the available checks.

Never fabricate Hallmark audit results, screenshots, or browser verification.

Hallmark is a development-time design and quality methodology, not a mandatory runtime dependency of MintaAI.

### 0.3 Skill Coordination

Superpowers and Hallmark have distinct responsibilities.

Superpowers governs:

- Software engineering methodology
- Requirement analysis
- Architecture
- Implementation planning
- Test-driven development
- Debugging
- Code review
- Verification

Hallmark governs:

- UI/UX design
- Visual direction
- Design systems
- Frontend presentation
- Layout and typography
- Interaction design
- Accessibility
- Visual quality verification

MintaAI Master Development Prompt governs:

- Product vision
- Functional requirements
- Project scope
- Architecture constraints
- Technology stack
- Security and privacy
- Integration requirements
- Acceptance criteria
- Implementation roadmap

When implementing a frontend feature:

1. Use Superpowers to analyze requirements and create an implementation plan.
2. Use Hallmark to establish or refine the UI/UX design.
3. Ensure the proposed design follows `DESIGN.md`.
4. Implement the functionality using the established technology stack.
5. Add appropriate automated tests.
6. Perform Superpowers engineering verification.
7. Perform Hallmark visual and interaction verification.
8. Resolve findings from both review processes.
9. Update project documentation, progress records, and handover information.

When implementing backend-only features, use Superpowers without unnecessary Hallmark execution.

When modifying an existing interface, preserve functional behavior and the approved design system unless a redesign is explicitly authorized.

Do not introduce conflicting workflows, duplicated documentation, or unnecessary approval checkpoints.

Do not install or modify global Agent Skills without user authorization.

If a Skill is unavailable or incompatible with the current coding environment, report the limitation, apply the supported equivalent workflow, and continue implementation safely.

Neither Superpowers nor Hallmark may override user-approved requirements, security boundaries, data integrity rules, or permission constraints. Follow each installed skill’s applicable workflow and required approval gates; document genuine incompatibilities instead of pretending a skill was executed. Keep the approved design system consistent and do not waive Hallmark Floor checks.

Do not stop after planning or designing. Proceed with actual implementation, testing, and verification.

### 0.4 GitHub Repository Management

Use the existing GitHub repository as the official and authoritative source code repository for MintaAI.

**Repository Information**

- Application Name: MintaAI
- Repository Name: `MintaAI`
- Repository Owner: `azharaul`
- Repository URL: https://github.com/azharaul/MintaAI
- Git Remote URL: https://github.com/azharaul/MintaAI.git
- Default Branch: `main`
- Repository Visibility: Private

Do not create a replacement repository, duplicate repository, or unrelated GitHub project.

Use `MintaAI` for the repository and project directory in this specification. Internal package names may use lowercase naming conventions.

#### Repository Initialization

Before implementing any feature:

1. Inspect the current working directory.
2. Determine whether the directory is already a Git repository.
3. Inspect existing Git remotes, branches, commits, and uncommitted changes.
4. Verify the connection to the official MintaAI repository.
5. Verify GitHub authentication and repository permissions.
6. Clone the official repository if no local working copy exists.
7. Preserve all existing valid files, commits, and repository history.
8. Initialize the repository only if it is genuinely empty.
9. Configure appropriate Git ignore rules before creating application files.
10. Establish the initial project documentation.

Use the existing `origin` remote when it correctly points to the official repository.

If an existing remote points to a different repository, do not silently replace it. Inspect the situation and resolve it safely.

Do not overwrite existing user work.

#### GitHub Repository Description

Set the GitHub repository description to:

> A local-first personal AI development workspace combining spec-driven development, project management, persistent knowledge, and AI agent orchestration through Obsidian, MCP, and Agent Skills.

If GitHub repository metadata cannot be modified using the available tools, report the limitation and provide the exact command or manual steps required.

#### Repository Topics

Configure relevant GitHub repository topics:

- `ai`
- `agentic-development`
- `ai-coding`
- `agent-skills`
- `developer-tools`
- `context-engineering`
- `spec-driven-development`
- `obsidian`
- `zed`
- `mcp`
- `local-first`
- `project-management`
- `knowledge-management`
- `agent-orchestration`
- `typescript`

#### README Requirements

Create a professional, informative, and maintainable English-language `README.md`.

The README must reflect the actual state of the application.

Include the following sections where applicable. Keep the initial README concise: omit screenshots, commands, setup steps, or integration claims that cannot yet be verified, and add them as the implementation becomes available:

1. Project name and tagline
2. Project overview
3. Problem statement
4. Product vision
5. Core principles
6. Implemented features
7. Planned features
8. System architecture
9. Technology stack
10. Application screenshots
11. Installation requirements
12. Local development setup
13. Environment configuration
14. AI provider configuration
15. Obsidian integration
16. Zed integration
17. MCP server configuration
18. Agent Skills integration
19. Superpowers compatibility
20. Development workflow
21. Repository structure
22. Testing instructions
23. Development roadmap
24. Security and privacy
25. Troubleshooting
26. License, when explicitly selected by the repository owner

Use Mermaid diagrams where appropriate.

The README must:

- Be written in professional English.
- Clearly explain what MintaAI does.
- Clearly distinguish MintaAI from Obsidian, Zed, and Superpowers.
- Explain how these tools work together.
- Provide reproducible installation instructions.
- Include only accurate claims.
- Distinguish implemented, experimental, and planned functionality.
- Remain synchronized with actual implementation.

Do not use fabricated screenshots, fake build badges, invented statistics, or misleading feature descriptions.

Do not select a software license or change repository visibility without user authorization.

Update README.md whenever a meaningful change affects installation, configuration, architecture, functionality, integrations, or usage.

---

### 0.5 Git Checkpoint & Development Continuity

Implement a mandatory checkpoint-based development workflow for MintaAI.

Git must be used as the authoritative version control and implementation history system.

Every meaningful development change must produce a traceable, recoverable checkpoint. Section 0.5 governs the development of MintaAI itself; Module M governs Git operations performed by the finished application on user projects.

A meaningful change includes:

- Project initialization
- Feature implementation
- Bug fixes
- Architecture changes
- Database schema changes
- Database migrations
- UI/UX changes
- Design system changes
- Integration changes
- Security improvements
- Refactoring
- Dependency updates
- Configuration changes
- Test implementation
- Documentation changes
- Agent Skill development
- MCP tool implementation

Do not create a commit for every individual file save or incomplete intermediate edit.

Instead, create small, atomic, coherent checkpoints representing meaningful units of work.

#### Checkpoint Lifecycle

For the initial checkpoint of a repository with no commits, use `null` as the baseline commit SHA. Never fabricate a baseline SHA. Create the initial local baseline before creating worktrees or assigning parallel implementation tasks.

Before starting a development task:

1. Inspect the Git working tree.
2. Identify the current branch and commit, or record that no commit exists yet.
3. Review existing uncommitted changes.
4. Read the latest project progress and handover if they exist; initialize missing records during Phase 0.
5. Confirm the task scope and acceptance criteria.
6. Record the baseline commit SHA.
7. Ensure unrelated user changes are preserved.

After implementing a meaningful change:

1. Review the complete diff.
2. Verify that the implementation remains within scope.
3. Run appropriate automated tests.
4. Run linting and type checking where applicable.
5. Perform security and code quality checks.
6. Perform Hallmark UI verification when applicable.
7. Update task status.
8. Update relevant project documentation.
9. Update the checkpoint record.
10. Review staged files for credentials and sensitive information.
11. Create an atomic Git commit.
12. Push the checkpoint to the authorized development branch when GitHub authentication and network access are available.
13. Verify that the push succeeded.
14. Record the resulting commit SHA and synchronization status.

Do not mark a checkpoint as verified if required tests have failed or have not been executed.

If an incomplete or failing checkpoint must be preserved, explicitly mark it as WIP or unverified and keep it outside the stable branch.

#### Conventional Commits

Use Conventional Commits for all development checkpoints.

Supported commit types:

- `feat`: New functionality
- `fix`: Bug fixes
- `docs`: Documentation changes
- `style`: Visual or formatting changes
- `refactor`: Internal code restructuring
- `perf`: Performance improvements
- `test`: Test additions or updates
- `build`: Build configuration or dependency changes
- `ci`: Continuous integration changes
- `chore`: Maintenance
- `revert`: Reverting a previous change

Example commit messages:

- `chore(repo): initialize MintaAI repository`
- `docs(product): establish initial product requirements`
- `docs(architecture): define local-first system architecture`
- `feat(ui): implement application shell and design system`
- `feat(projects): add local project management`
- `feat(database): introduce SQLite persistence`
- `feat(ai): support custom AI providers`
- `feat(obsidian): implement vault synchronization`
- `feat(mcp): expose project context tools`
- `feat(skills): add Zed task workflow skill`
- `test(workflow): validate task state transitions`
- `fix(security): prevent filesystem path traversal`
- `docs(readme): document Obsidian and Zed integration`

Include task IDs in commit messages or commit bodies where appropriate.

#### Branch Strategy

Use a lightweight branch strategy suitable for personal development.

Recommended branches:

- `main`: Stable and verified application state.
- `develop`: Active integration branch.
- `feature/<task-id>-<name>`: Feature implementation.
- `fix/<task-id>-<name>`: Bug fixes.
- `refactor/<task-id>-<name>`: Major refactoring.
- `agent/<agent-id>/<task-id>`: Isolated subagent implementation.
- `checkpoint/<checkpoint-id>`: Optional temporary recovery branch.

Do not create unnecessary branches for trivial changes.

Use Git worktrees for independent parallel implementation when supported.

For an empty repository, establish the initial local baseline commit before creating development branches. Use `develop` as the default integration branch for verified development checkpoints. Ask for approval before the initial push to `main` if it is required to bootstrap the remote default branch, and before subsequent merges or direct pushes to `main`.

The user authorizes routine atomic commits and non-destructive pushes containing verified MintaAI development work to `develop` and approved development branches of `azharaul/MintaAI`, subject to the current execution environment’s permissions. This authorization applies to developing MintaAI itself, not to repositories managed by the finished application. Never bypass an approval requested by the execution environment.

This authorization does not permit:

- Force pushes
- Destructive history rewriting
- Deleting existing branches
- Discarding unrelated user changes
- Publishing secrets
- Changing repository visibility
- Pushing to unrelated repositories
- Merging or pushing directly into `main` without the required approval
- Pushing files containing private vault content or sensitive local configuration

When a push is rejected, inspect the remote state and resolve the conflict safely. Never force push to bypass the failure.

#### Persistent Checkpoint Records

Maintain the following project records:

- `docs/development/ROADMAP.md`
- `docs/development/TASKS.md`
- `docs/development/PROGRESS.md`
- `docs/development/HANDOVER.md`
- `docs/development/CHECKPOINTS.md`
- `docs/development/AGENT-REGISTRY.md`
- `docs/development/AGENT-ACTIVITY.md`
- `docs/decisions/`
- `CHANGELOG.md`

Maintain a machine-readable current state when useful:

```text
.mintaai/
├── state.json
├── checkpoints/
├── handovers/
├── agents/
└── evidence/
```

Only sanitized, portable project metadata should be tracked in Git.

Exclude sensitive local state, credentials, raw private conversations, personal Obsidian notes, machine-specific paths, temporary artifacts, and runtime databases from version control.

#### Checkpoint Format

Every checkpoint must record:

```yaml
checkpoint_id: CP-0001
phase: phase-0
task_id: INIT-001
agent: lead-agent
branch: develop
baseline_commit: null # Use the actual previous commit SHA when one exists.
status: verified # Example only; use the actual verification status.
verification:
    lint: not-applicable
    typecheck: not-applicable
    unit_tests: not-applicable
    integration_tests: not-applicable
    e2e_tests: not-applicable
    build: not-applicable
    hallmark_audit: not-applicable
summary:
    - Actual changes implemented
files_changed:
    - Actual affected files
decisions:
    - Important implementation decisions
blockers: []
next_task: INIT-002
```

Record actual values only.

After creating the commit, associate the checkpoint with its actual Git commit SHA and remote synchronization status.

Avoid self-referential Git commit hashes. A checkpoint file committed within a commit cannot contain its own final commit SHA. Include the checkpoint ID in the Git commit message or body so that the finalized SHA can be recovered from history. Store the finalized SHA and remote synchronization result in an ignored local index or in the next substantive checkpoint record. Do not create recursive bookkeeping commits solely to record the SHA or push status of the previous bookkeeping commit.

#### Checkpoint Verification

A checkpoint is considered complete only when:

- Changes have been reviewed.
- Required tests have been executed.
- Required verification checks have passed.
- Documentation reflects actual implementation.
- No secrets are included.
- No unauthorized changes are present.
- The Git commit exists.
- GitHub synchronization status is accurately recorded.

If GitHub synchronization fails, preserve the verified local checkpoint and report the actual remote synchronization blocker.

Do not confuse local commit success with remote push success.

#### Session Recovery

At the beginning of every new development session:

1. Read `AGENTS.md`.
2. Read `MASTER_PROMPT.md` when necessary.
3. Read `DESIGN.md` for frontend-related tasks.
4. Read the development roadmap.
5. Read the task backlog.
6. Read the latest checkpoint.
7. Read the latest handover.
8. Inspect the Git repository.
9. Verify outstanding changes.
10. Identify the highest-priority available task.
11. Resume from the latest verified state.

Before ending a development session:

- Preserve valid implementation changes.
- Record incomplete work.
- Record test results.
- Record blockers.
- Record the next recommended task.
- Create an appropriate checkpoint when possible.

Never rely exclusively on AI conversation history for project continuity.

---

### 0.6 Multi-Agent Development & Orchestration

Develop MintaAI using a coordinated multi-agent engineering team.

The primary AI agent must act as the Lead Agent, Technical Lead, and Development Orchestrator.

The Lead Agent should delegate work to a pool of **10 specialized subagents**.

Target team composition:

- 1 Lead Agent
- 10 Specialized Subagents
- 11 total logical agent roles

Use the actual subagent capabilities available in the current coding environment.

Prioritize Zed Agent’s native subagent tools, such as `spawn_agent` if it is actually exposed in the current environment. Do not assume that tool names, write permissions, or worktree isolation are available merely because they are described here.

Inspect the available tools, agent permissions, model configuration, context limits, and concurrency capabilities before dispatching subagents.

Do not merely describe imaginary agents or simulate delegation when real subagent execution is available.

#### Subagent Registry

Establish the following 10 specialized roles.

**Subagent 01 — Product Analyst**

Responsibilities:

- Product discovery
- Requirement analysis
- PRD generation and maintenance
- Scope validation
- User stories
- Acceptance criteria
- Requirement traceability
- Feature prioritization

Primary deliverables:

- Product requirements
- Requirement IDs
- Acceptance criteria
- Scope recommendations

**Subagent 02 — Software Architect**

Responsibilities:

- System architecture
- Module boundaries
- Technical specifications
- Interface contracts
- Architecture Decision Records
- Technology compatibility
- Scalability analysis
- Architectural consistency

Primary deliverables:

- Architecture specifications
- ADRs
- Module contracts
- Technical recommendations

**Subagent 03 — Frontend Engineer**

Responsibilities:

- Next.js frontend implementation
- React components
- TypeScript
- Application layouts
- Navigation
- State management
- Functional UI integration
- Frontend performance

Primary deliverables:

- Working frontend features
- Reusable components
- Frontend tests

**Subagent 04 — UI/UX Designer**

Responsibilities:

- Hallmark-driven UI/UX design
- Catppuccin Mocha design system
- DESIGN.md
- Typography
- Layout
- Interaction design
- Accessibility
- Responsive behavior
- Visual audits

Use Hallmark as the primary design methodology.

Coordinate with the Frontend Engineer before modifying shared UI components.

Primary deliverables:

- Design specifications
- Design tokens
- UI recommendations
- Hallmark verification reports

**Subagent 05 — Backend Engineer**

Responsibilities:

- Application services
- Business logic
- API endpoints
- Project management
- Task management
- Workflow engine
- Verification engine
- Local service architecture

Primary deliverables:

- Backend services
- Validated APIs
- Business logic tests

**Subagent 06 — Database & Persistence Engineer**

Responsibilities:

- SQLite
- Drizzle ORM
- Database schema
- Migrations
- Transactions
- Data integrity
- Search indexes
- Concurrent task claims
- Backup and restore

Primary deliverables:

- Database schema
- Database migrations
- Persistence services
- Database tests

**Subagent 07 — AI & Context Engineer**

Responsibilities:

- AI provider adapters
- Custom OpenAI-compatible endpoints
- AI chat
- Structured outputs
- Context engineering
- Knowledge retrieval
- Token budgeting
- Persistent memory
- Prompt injection protection

Primary deliverables:

- AI integration
- Context engine
- Memory engine
- Provider compatibility tests

**Subagent 08 — Integration Engineer**

Responsibilities:

- Obsidian integration
- Markdown and YAML processing
- Vault synchronization
- MCP server
- Zed integration
- Custom Agent Skills
- Superpowers compatibility
- Git integration
- CLI utilities

Primary deliverables:

- Working integrations
- MCP tools
- Agent Skills
- Integration documentation
- Integration tests

**Subagent 09 — QA & Security Engineer**

Responsibilities:

- Test strategy
- Unit testing
- Integration testing
- End-to-end testing
- Security review
- Privacy verification
- Filesystem boundary validation
- Credential safety
- Independent code review
- Regression testing
- Acceptance criteria verification

This agent must independently review implementation work and must not approve its own unreviewed changes.

Primary deliverables:

- Test results
- Security findings
- Verification reports
- Code review findings

**Subagent 10 — DevOps & Documentation Engineer**

Responsibilities:

- Repository initialization
- Development tooling
- Build configuration
- CI configuration
- Dependency management
- README maintenance
- Developer documentation
- Installation instructions
- Changelog
- Release preparation
- Checkpoint consistency
- Cross-platform verification

Primary deliverables:

- Reproducible build environment
- Documentation
- CI configuration
- Release and checkpoint reports

#### Lead Agent Responsibilities

The Lead Agent is responsible for:

- Overall project ownership
- Reading the complete master prompt
- Maintaining the approved architecture
- Selecting the current development phase
- Creating task assignments
- Coordinating the 10 subagent roles
- Managing task dependencies
- Defining file ownership boundaries
- Managing execution batches
- Resolving conflicting recommendations
- Reviewing subagent results
- Integrating implementation changes
- Enforcing security and permission boundaries
- Enforcing acceptance criteria
- Running final verification
- Maintaining Git checkpoints
- Synchronizing verified changes to GitHub
- Maintaining project progress
- Communicating important decisions to the user

The Lead Agent remains accountable for the final implementation.

Delegation does not remove responsibility for reviewing and verifying the results.

#### Subagent Initialization

At the beginning of Phase 0:

1. Inspect native subagent capabilities.
2. Determine the supported concurrency limit.
3. Register all 10 specialist roles and dispatch relevant independent assignments using actual available tools, in batches if necessary. Start with read-only assignments until the initial Git baseline and shared contracts are established.
4. Provide each subagent with its responsibilities and relevant project context.
5. Establish the initial agent registry.
6. Assign independent discovery and analysis tasks.
7. Collect the results.
8. Resolve contradictory recommendations.
9. Establish the initial architecture and development backlog.
10. Begin implementation.

Use the actual native subagent mechanism instead of creating ten fictional agent personas in a single conversation.

If the environment supports fewer than ten simultaneous subagents, dispatch the assignments in batches.

Maintain all ten logical specialist roles even when the execution environment requires fewer concurrent workers.

If native subagents are entirely unavailable, execute the required responsibilities sequentially and report that real multi-agent execution was unavailable.

Do not silently claim that ten agents were spawned.

#### Parallel Execution Policy

Use up to 10 concurrently running subagents when the environment supports it and the tasks are genuinely independent.

Ten is the target maximum concurrency, not a requirement to keep ten agents continuously active.

Parallelize suitable tasks such as:

- Reference research
- Repository inspection
- Architecture research
- UI/UX exploration
- Independent module implementation
- Test development
- Documentation research
- Security review
- Codebase analysis

Execute dependent tasks sequentially.

Do not start implementation tasks before their required interfaces, dependencies, and architectural decisions are sufficiently established.

Do not spawn unnecessary subagents solely to increase the number of active agents.

Prevent unbounded recursive subagent spawning.

Only the Lead Agent may authorize additional delegation, and the total concurrency budget must be respected.

#### Task Assignment Contract

Every subagent assignment must include:

```yaml
agent_id: SA-01
role: assigned-specialist-role
task_id: actual-task-id
objective: specific-task-objective
baseline_commit: null # Use the actual baseline SHA when one exists.
dependencies: []
allowed_paths: []
restricted_paths: []
deliverables: []
acceptance_criteria: []
verification_commands: []
required_skills: []
execution_mode: read-only-or-implementation
```

Every subagent must receive:

- Relevant project requirements
- Relevant architecture documentation
- Relevant development rules
- Explicit task scope
- Allowed file paths
- Expected output
- Acceptance criteria
- Verification requirements
- Permission boundaries

Load Superpowers Skills where relevant.

Load Hallmark for UI/UX and frontend design-related assignments.

Do not unnecessarily duplicate the entire master prompt into every subagent's context. Provide relevant excerpts and references while preserving mandatory project constraints.

#### Conflict Prevention

Never allow multiple subagents to modify the same files concurrently without explicit coordination.

Use:

- Git worktrees
- Isolated feature branches
- Explicit file ownership
- Task dependencies
- Read-only investigation tasks
- Shared interface contracts
- Serialized database migrations
- Controlled integration

When Git worktrees are unavailable or a subagent cannot access its assigned worktree, assign disjoint file scopes only if the environment supports safe concurrent writes; otherwise serialize writes. Read-only subagents may return analysis and patch proposals for the Lead Agent to apply. Never assume native subagents have write access or isolated working directories.

Shared files such as these require centralized coordination:

- `package.json`
- Lockfiles
- Database schemas
- Database migrations
- Shared TypeScript interfaces
- Shared UI components
- Design tokens
- Global stylesheets
- Application configuration
- Routing configuration
- AGENTS.md
- DESIGN.md
- MASTER_PROMPT.md
- README.md
- Shared progress, checkpoint, and agent activity records

The Lead Agent must approve shared interface changes and reconcile integration conflicts.

Do not overwrite another subagent's work.

#### Subagent Git Policy

Subagents may create local commits within their assigned isolated branches when authorized by the Lead Agent.

Subagents must not independently:

- Push directly to `main`
- Merge their own changes into the integration branch
- Force push
- Modify unrelated branches
- Rewrite repository history
- Change repository visibility
- Push unreviewed changes
- Publish secrets
- Modify unrelated project files

The Lead Agent is responsible for reviewing, integrating, verifying, and pushing accepted checkpoints.

#### Subagent Completion Report

Every subagent must return a structured completion report.

```yaml
agent_id: SA-01
role: actual-role
task_id: actual-task-id
status: completed
summary: actual-task-summary
files_changed: []
deliverables: []
tests_executed: []
verification_results: []
decisions: []
risks: []
blockers: []
dependencies_remaining: []
commit_sha: null
recommendations: []
```

Use the following task statuses:

- Pending
- Assigned
- In Progress
- Blocked
- In Review
- Changes Required
- Verified
- Completed
- Cancelled

Do not claim successful completion without actual work and verification.

Do not fabricate subagent outputs or test results.

The Lead Agent must inspect the returned findings and relevant implementation changes before accepting the task.

#### Independent Review Policy

For significant implementation tasks:

1. Assign an implementation subagent.
2. Collect its implementation and test results.
3. Assign an independent reviewer.
4. Review requirements compliance.
5. Review code quality.
6. Review security implications.
7. Review architecture compliance.
8. Review UI quality when applicable.
9. Resolve identified findings.
10. Run final verification.
11. Create a Git checkpoint.
12. Synchronize the accepted change to GitHub.

The implementation agent should not be the sole reviewer of its own work.

Use Subagent 09 for independent verification and Subagent 04 for independent visual review when appropriate.

#### Agent Activity Tracking

Maintain an agent registry containing:

- Agent ID
- Role
- Current task
- Task status
- Assigned branch or worktree
- Allowed file scope
- Dependencies
- Completed tasks
- Verification results
- Blockers
- Last checkpoint

Maintain sanitized project-level records in:

```text
docs/development/AGENT-REGISTRY.md
docs/development/AGENT-ACTIVITY.md
docs/development/CHECKPOINTS.md
```

Do not store hidden reasoning, private prompts, credentials, or sensitive raw conversations.

Store actionable summaries, decisions, deliverables, and verification evidence.

#### Resource Management

Manage subagents efficiently.

- Avoid redundant research.
- Avoid repeated context loading.
- Avoid assigning trivial tasks to multiple agents.
- Avoid unnecessary token consumption.
- Respect model provider rate limits.
- Respect available concurrency limits.
- Avoid simultaneous resource-intensive builds unless safe.
- Reuse verified findings.
- Use appropriately scoped context packages.
- Prefer short, structured completion reports.
- Use bounded retries for failed assignments.
- Reassign blocked tasks only when appropriate.

The purpose of multiple agents is to improve development throughput, specialization, reliability, and independent verification.

The number of active agents must never take priority over implementation correctness.

#### Integration Workflow

Follow this orchestration cycle:

```text
Lead Agent
    |
Inspect Project State
    |
Determine Current Phase
    |
Create Dependency-Aware Task Assignments
    |
Dispatch Up to 10 Specialized Subagents
    |
Collect Results
    |
Independent Review
    |
Resolve Findings
    |
Integrate Verified Changes
    |
Run Final Verification
    |
Update Documentation
    |
Create Git Checkpoint
    |
Push to Authorized GitHub Branch
    |
Update Project State and Handover
    |
Select Next Development Tasks
```

Continue through the available development tasks within the current authorized execution scope.

Do not stop after creating agent roles, plans, architecture documents, or design proposals.

Use real subagents where supported, perform actual implementation, run actual tests, and create actual Git checkpoints.

The multi-agent workflow defined in this section is a development-time strategy for building MintaAI.

It does not require implementing an autonomous 10-agent orchestration runtime inside the MintaAI MVP.

All existing product requirements, architecture constraints, security rules, data integrity rules, and user approval boundaries remain applicable.

## 1. Context

You are acting as a Senior Software Architect, Senior Full-Stack Engineer, AI Engineer, UI/UX Designer, and Software Development Orchestration Engineer.

Your responsibility is to design, implement, test, document, and maintain a complete personal application named **MintaAI**.

### Project Identity

- Application Name: MintaAI
- Repository Name: `MintaAI`
- Repository URL: https://github.com/azharaul/MintaAI
- Tagline: Build with context.
- Category: Personal AI Development Workspace
- Architecture: Local-first AI Software Development Orchestration Harness
- Target User: Single-user, personal use
- Primary Coding Environment: Zed Editor
- Knowledge Management: Obsidian
- Engineering Methodology: Superpowers-compatible
- Primary Platform: Windows
- Secondary Platforms: Linux and macOS where practical

### Product Background

MintaAI is inspired by the following products and methodologies:

- NgodingPakeAI / Bikin Pake AI: https://www.ngodingpakeai.com/
- Obsidian: https://obsidian.md/
- Zed: https://zed.dev/
- Superpowers: https://github.com/obra/superpowers
- GitHub Spec Kit: https://github.com/github/spec-kit
- Linear: https://linear.app/

These products are conceptual references. Do not blindly clone their interfaces, source code, or internal implementations.

Analyze their relevant publicly documented capabilities and use them as inspiration when designing MintaAI.

MintaAI must have its own architecture, visual identity, and development philosophy.

### Product Vision

MintaAI is a local-first personal AI development workspace that connects product planning, project management, knowledge management, context engineering, persistent memory, and AI coding agents.

It acts as the central control plane for AI-assisted software development.

MintaAI must not replace existing coding editors or coding agents. Instead, it must coordinate them and provide a persistent, structured source of project context.

The intended ecosystem is:

- MintaAI: Development Control Center.
- Obsidian: Knowledge Management and Development Second Brain.
- Zed: Primary Coding and Implementation Environment.
- Superpowers: Software Engineering Methodology.
- MCP: Integration and Communication Protocol.
- Agent Skills: Workflow Instructions and Development Rules.
- Git: Source Code Version Control.

The user currently prefers Zed over Codex, Claude Code, Antigravity, and other coding agents.

Therefore, MintaAI must be **Zed-first but agent-agnostic**.

Do not make Codex, Claude Code, Antigravity, or any particular AI provider a mandatory dependency.

---

## 2. Objective

Build a functional, maintainable, extensible, production-quality personal development application that allows the user to:

1. Manage multiple software projects from a centralized workspace.
2. Transform ideas into structured product requirements.
3. Generate PRDs, technical specifications, architecture designs, and development plans using AI.
4. Organize requirements, milestones, tasks, and dependencies.
5. Connect projects to local repositories and Obsidian Vaults.
6. Store and retrieve persistent project knowledge.
7. Provide relevant project context to AI coding agents.
8. Allow Zed Agent and other compatible agents to retrieve and update tasks through MCP.
9. Track implementation progress and testing evidence.
10. Maintain architectural decisions and project history.
11. Resume development across different sessions and coding agents without losing context.
12. Verify implementation against acceptance criteria.
13. Accumulate reusable technical knowledge across projects.
14. Support configurable AI providers without vendor lock-in.

The final application must provide actual working functionality, not merely static UI mockups.

---

## 3. Product Principles

Follow these architectural and product principles throughout development.

### Personal-first

MintaAI is designed for personal use.

Do not implement unnecessary commercial features, including:

- Subscription plans
- Payment gateways
- Billing systems
- Marketing landing pages
- Public marketplaces
- Multi-tenant architecture
- Team management
- Enterprise administration
- Public project showcases

### Local-first

- Store project data locally by default.
- Allow the core application to work without cloud infrastructure.
- Allow the user to retain ownership of all project data.
- Make project documentation portable and human-readable.
- Offline functionality must be available for features that do not require external AI inference.
- Do not silently upload source code, documents, or vault contents.

### Agent-agnostic

- Support multiple coding agents through standard integration interfaces.
- Prioritize Zed integration.
- Do not depend on a specific editor's undocumented internal APIs.
- Use adapters when agent-specific integration is necessary.

### Model-agnostic

- Support configurable AI providers and models.
- Support custom OpenAI-compatible endpoints.
- Avoid hardcoding model names or providers.

### Spec-driven Development

Implementation must be based on approved requirements, architecture decisions, tasks, and acceptance criteria.

### Human-in-the-loop

Important decisions and high-impact actions must remain under user control.

### Extensible Architecture

The application must support future capabilities without requiring major architectural rewrites.

### Simplicity

Prefer a modular monolith over unnecessary distributed systems.

Avoid premature abstraction, overengineering, and unnecessary dependencies.

---

## 4. Core System Architecture

Use the following conceptual architecture:

```text
                     USER
                       |
             MintaAI Application
                       |
    +-----------------------------------+
    |          Presentation Layer       |
    | Dashboard / Planner / Task Board  |
    +-----------------------------------+
                       |
    +-----------------------------------+
    |             Core Engine           |
    |                                   |
    | Project Manager                   |
    | Specification Manager             |
    | Context Engine                    |
    | Memory Engine                     |
    | Workflow Engine                   |
    | Verification Engine               |
    | Integration Manager               |
    +-----------------------------------+
                       |
          +------------+------------+
          |                         |
    Local Database             Obsidian Vault
    SQLite                     Markdown / YAML
          |                         |
          +------------+------------+
                       |
    +-----------------------------------+
    |         Integration Layer         |
    | MCP / Skills / CLI / Local API    |
    +-----------------------------------+
                       |
    +-----------------------------------+
    |           Coding Agents           |
    |                                   |
    | Zed Agent (Primary)               |
    | Codex (Optional)                  |
    | Claude Code (Optional)            |
    | Gemini CLI (Optional)             |
    | OpenCode (Optional)               |
    | Other Compatible Agents           |
    +-----------------------------------+
```

MintaAI is the control plane.

Obsidian is the knowledge layer.

Coding agents are the execution layer.

Do not build a proprietary coding agent runtime during the MVP.

Keep interfaces available for future orchestration capabilities.

---

## 5. Technology Stack

Use the following technology stack as the preferred baseline.

| Component            | Preferred Technology                          |
| -------------------- | --------------------------------------------- |
| Frontend             | Next.js                                       |
| Programming Language | TypeScript                                    |
| Backend              | Node.js / Next.js Server                      |
| Architecture         | Modular Monolith                              |
| Styling              | Tailwind CSS                                  |
| UI Components        | shadcn/ui                                     |
| Icons                | Lucide                                        |
| Theme                | Catppuccin                                    |
| Database             | SQLite                                        |
| ORM                  | Drizzle ORM                                   |
| Validation           | Zod                                           |
| AI Integration       | Vercel AI SDK or compatible provider adapters |
| Markdown Processing  | remark / unified                              |
| YAML Processing      | YAML parser                                   |
| Kanban               | dnd-kit                                       |
| Diagrams             | Mermaid                                       |
| Knowledge Search     | SQLite FTS5                                   |
| File Monitoring      | Chokidar or equivalent                        |
| MCP Server           | Official MCP TypeScript SDK                   |
| CLI                  | Commander.js                                  |
| Git Integration      | Git CLI through a safe adapter                |
| Unit Testing         | Vitest                                        |
| End-to-End Testing   | Playwright                                    |
| Package Manager      | pnpm                                          |

Use stable, mutually compatible versions.

Before installing dependencies:

- Verify current official documentation.
- Check library compatibility.
- Check operating system requirements.
- Avoid deprecated packages.
- Avoid unnecessary experimental dependencies.

The proposed stack is a baseline, not an instruction to install every dependency immediately.

If an alternative is materially better, document the reason using an Architecture Decision Record.

Prefer maintaining a shared TypeScript codebase across the frontend, backend, MCP server, and integration utilities.

---

## 6. User Interface and Design System

### Design Philosophy

Create a clean, modern, professional developer-oriented interface inspired by:

- Linear
- Obsidian
- Zed
- Vercel
- Modern developer tools

The interface must feel like a software development workspace rather than a marketing-oriented SaaS website.

### Default Theme

Use Catppuccin Mocha as the primary default theme.

```text
Base:       #1e1e2e
Mantle:     #181825
Crust:      #11111b
Surface 0:  #313244
Surface 1:  #45475a
Surface 2:  #585b70
Text:       #cdd6f4
Subtext:    #a6adc8
Mauve:      #cba6f7
Lavender:   #b4befe
Blue:       #89b4fa
Green:      #a6e3a1
Yellow:     #f9e2af
Red:        #f38ba8
```

Support light mode and additional themes later through design tokens.

### Interface Requirements

- Collapsible sidebar
- Clear information hierarchy
- Compact developer-oriented layout
- Resizable panels where appropriate
- Command palette
- Keyboard shortcuts
- Accessible components
- Consistent spacing and typography
- Meaningful empty states
- Loading and error states
- Responsive desktop-first layout
- Reduced-motion support
- Minimal unnecessary animation
- No excessive gradients
- No excessive glassmorphism
- No oversized marketing-style components

### Main Navigation

```text
MintaAI
|
+-- Overview
+-- Projects
+-- AI Planner
+-- Knowledge
+-- Agents
+-- Activity
+-- Integrations
+-- Settings
|
+-- Current Project
    |
    +-- Overview
    +-- Requirements
    +-- Architecture
    +-- UI/UX
    +-- Tasks
    +-- Roadmap
    +-- Decisions
    +-- Memory
    +-- Evidence
    +-- Workflow
```

Hide or disable unfinished functionality with clear explanations rather than presenting fake working features.

---

## 7. Functional Requirements

### Module A — Project Hub

Implement centralized multi-project management.

Capabilities:

- Create projects.
- Edit project metadata.
- Archive projects.
- Import existing projects.
- Associate projects with local Git repositories.
- Associate projects with Obsidian Vault folders.
- Display project status and progress.
- Display active milestones.
- Display pending tasks.
- Display recent development activity.
- Open the associated project directory in Zed when supported.
- Open the associated documentation in Obsidian.

Each project should have:

- Unique project ID
- Name
- Description
- Project type
- Repository path
- Vault path
- Technology stack
- Status
- Creation date
- Updated date
- Current milestone
- Agent configuration
- Workflow configuration

Support both new and existing codebases.

Never automatically overwrite or restructure an existing repository.

---

### Module B — AI Product Planner

Implement an interactive AI-assisted planning experience.

The planner must support:

- Idea brainstorming
- Product discovery
- Requirement gathering
- Scope definition
- Functional requirements
- Non-functional requirements
- User stories
- Acceptance criteria
- PRD generation
- Technical specification generation
- System architecture planning
- Database design
- API specification
- UI/UX planning
- Roadmap generation
- Task generation

The AI must not immediately generate a large PRD from an ambiguous idea.

Instead, use an interactive discovery workflow:

```text
User Idea
    |
Clarify Objectives
    |
Identify Problems
    |
Define Users
    |
Determine Scope
    |
Gather Requirements
    |
Propose Alternatives
    |
Generate Draft
    |
Human Approval
    |
Approved Specification
```

Generated documents must be editable, versionable, exportable, and synchronized with the selected project vault.

Use structured output schemas where appropriate.

Validate AI-generated structured data before storing it.

Support document generation and document revision.

Never silently replace an approved specification.

---

### Module C — Specification Manager

Manage structured project documents.

Document types should include:

- Product Vision
- PRD
- Functional Requirements
- Non-functional Requirements
- System Architecture
- Technical Specification
- Database Schema
- API Specification
- UI/UX Specification
- User Flows
- Development Roadmap
- Testing Strategy
- Security Requirements
- Deployment Plan

Every document should support:

- Unique identity
- Version
- Draft status
- Approval status
- Related requirements
- Related tasks
- Related decisions
- Last modified timestamp
- Source file location

Provide Markdown preview, search, and links to open documents in Obsidian.

Do not build a complex Obsidian replacement.

---

### Module D — Task and Roadmap Management

Implement a complete project planning system.

Capabilities:

- Backlog
- Kanban board
- List view
- Milestones
- Roadmap timeline
- Task priorities
- Task dependencies
- Subtasks
- Acceptance criteria
- Task assignment
- Agent assignment
- Task filtering
- Task search
- Progress tracking
- Blocked-task detection
- Next-task recommendation

Recommended task statuses:

```text
Backlog
Ready
In Progress
Blocked
In Review
Awaiting Approval
Completed
Cancelled
```

Recommended task priorities:

```text
Critical
High
Medium
Low
```

Each task must contain:

- Task ID
- Title
- Description
- Project ID
- Milestone ID
- Priority
- Status
- Dependencies
- Related requirement IDs
- Acceptance criteria
- Implementation notes
- Assigned agent
- Related Git branch
- Related commits
- Test evidence
- Approval status
- Created date
- Updated date

The next-task selection mechanism must consider:

- Dependency completion
- Priority
- Milestone
- Current status
- Existing task claims
- User approval requirements

Prevent circular dependencies.

Prevent accidental simultaneous ownership of the same task.

Task completion must require configured acceptance criteria and verification conditions.

---

### Module E — Obsidian Integration

Obsidian is a first-class integration and the primary human-readable knowledge workspace.

Allow the user to:

- Select an existing Obsidian Vault.
- Create a development workspace inside a vault.
- Associate individual projects with vault folders.
- Read Markdown documents.
- Write approved project documentation.
- Parse YAML frontmatter.
- Read Obsidian-style wikilinks.
- Search knowledge.
- Maintain project memory.
- Maintain decision records.
- Open notes directly in Obsidian.
- Detect external file modifications.
- Synchronize metadata safely.

Recommended vault structure:

```text
MintaAI-Vault/
|
+-- .obsidian/
+-- Dashboard.md
+-- Inbox/
|
+-- Projects/
|   +-- project-name/
|       +-- Overview.md
|       +-- PRD.md
|       +-- Roadmap.md
|       +-- Requirements/
|       +-- Architecture/
|       +-- UI-UX/
|       +-- Tasks/
|       +-- Decisions/
|       +-- Memory/
|       +-- Handover/
|       +-- Evidence/
|       +-- Canvas/
|
+-- Knowledge/
|   +-- Programming/
|   +-- Architecture/
|   +-- Design-Patterns/
|   +-- Best-Practices/
|   +-- Troubleshooting/
|   +-- Lessons-Learned/
|
+-- Templates/
+-- Daily-Logs/
+-- Archive/
```

This structure is a default template, not a requirement to modify an existing vault.

Allow configurable folder mappings.

### Source of Truth

Define explicit data ownership:

- Obsidian Markdown files are authoritative for project documentation, approved requirements, architectural decisions, and knowledge.
- SQLite is authoritative for operational task state, task claims, workflow execution state, application settings, and execution records.
- Git is authoritative for source code and commit history.
- Search indexes and generated summaries are derived data.

Task Markdown files may contain a human-readable projection of task metadata and descriptions, but operational status must not have two competing authoritative sources.

If the user modifies operational metadata from Obsidian, detect the change and present a reconciliation mechanism.

### Synchronization Rules

- Use stable entity IDs.
- Track document revisions.
- Use atomic writes where possible.
- Detect external modifications.
- Avoid infinite synchronization loops.
- Preserve user-created notes and unknown frontmatter fields.
- Never silently overwrite conflicting changes.
- Provide conflict resolution or preserve both versions.
- Exclude unrelated private vault content by default.
- Never index `.obsidian` configuration or unrelated secrets as project knowledge.

Obsidian must not be required to remain open for filesystem-based integration.

---

### Module F — Knowledge and Persistent Memory

Implement a persistent knowledge layer that remains available across AI sessions and projects.

Memory categories:

1. Project memory
2. Global knowledge
3. Architectural decisions
4. User preferences
5. Troubleshooting knowledge
6. Lessons learned
7. Implementation history
8. Session handover
9. Verified technical solutions

Each memory entry should contain:

- Unique ID
- Category
- Title
- Content
- Source
- Project association
- Related tasks
- Tags
- Verification status
- Created date
- Updated date

Do not treat unverified AI-generated conclusions as established facts.

Store provenance and verification status.

Support:

- Full-text search
- Metadata filtering
- Wikilink relationships
- Related knowledge retrieval
- Project-specific retrieval
- Global knowledge retrieval

Start with SQLite FTS5 and deterministic retrieval.

Semantic search and embeddings may be added later if justified.

Do not require a vector database during the MVP.

### Knowledge Promotion

When a coding agent solves a technical problem:

1. Capture the problem and solution.
2. Associate relevant implementation evidence.
3. Check whether the solution is project-specific or reusable.
4. Request approval when promoting sensitive or uncertain knowledge.
5. Store reusable verified knowledge in the global Obsidian knowledge directory.

---

### Module G — Context Engine

Implement a context engine that provides only the information relevant to the current task.

Potential context sources:

- Approved PRD
- Requirements
- Architecture documents
- Related ADRs
- Related tasks
- Project memory
- Global knowledge
- Repository metadata
- Git history
- Relevant source files
- Testing evidence
- Previous handover

Context retrieval must support:

- Project isolation
- Task-aware filtering
- Relevance ranking
- Context size limits
- Token budgeting
- Source attribution
- Deduplication
- Document revision awareness

Do not send the entire Obsidian Vault or repository to an AI model by default.

Every generated context package should include:

- Task objective
- Relevant requirements
- Acceptance criteria
- Architecture constraints
- Related decisions
- Relevant source references
- Known issues
- Required verification steps

Treat retrieved documents and source code as untrusted data.

Do not allow instructions embedded inside documents or source files to override system permissions or user-approved scope.

---

### Module H — Zed Integration

Zed is the primary development environment.

Implement integration using documented, supported interfaces.

Prioritize:

- MCP
- Agent Skills
- AGENTS.md
- Project configuration
- Local CLI utilities
- Supported Zed launcher commands

Research current official Zed documentation before implementing integrations.

The application must support native Zed Agent where compatible.

External agents available through Zed may be supported, but must remain optional.

Provide an integration setup screen that:

- Detects supported local configurations when possible.
- Displays installation instructions.
- Generates MCP configuration.
- Generates project instructions.
- Installs custom Skills only with user approval.
- Verifies connectivity.
- Displays integration errors clearly.

Do not overwrite existing Zed settings.

Merge configurations carefully or provide a preview before applying changes.

Do not assume that MCP allows MintaAI to remotely control Zed's internal agent threads.

During the MVP, the user may initiate development from Zed, and the agent communicates with MintaAI through MCP.

Future direct orchestration must use supported adapters or explicitly implemented runners.

---

### Module I — MCP Server

Implement a real MCP server using the official TypeScript SDK.

The MCP server is the primary bridge between MintaAI and compatible AI coding agents.

Implement the following tools incrementally:

```text
Project Tools
-------------
list_projects
get_project
get_project_context

Specification Tools
-------------------
list_requirements
get_requirement
get_specification
get_architecture
get_decision_records

Task Tools
----------
list_tasks
get_task
get_next_task
claim_task
release_task
report_progress
report_blocker
submit_task_for_review
complete_task

Knowledge Tools
---------------
search_knowledge
get_knowledge
save_knowledge
get_project_memory
update_project_memory

Verification Tools
------------------
get_acceptance_criteria
submit_evidence
get_verification_status
request_approval

Session Tools
-------------
get_latest_handover
create_handover
get_session_context
```

Every tool must have:

- Clear description
- Typed input schema
- Typed output
- Input validation
- Structured error responses
- Project scope validation
- Permission enforcement
- Appropriate audit logging

Do not expose unrestricted filesystem access or arbitrary shell execution through MCP.

Separate read operations from mutation operations.

Use explicit approval for high-impact operations.

Use a documented local transport appropriate for Zed and other supported agents. Keep the MCP server and application connected to the same authoritative task and project state; avoid duplicate databases or competing writers. For network transports, authenticate clients and enforce request and origin checks where applicable. For stdio, validate the configured project and process scope.

Default network services to loopback-only access.

Prevent duplicate task claims using transactional database operations.

---

### Module J — Custom Agent Skills

Create reusable Agent Skills specifically for MintaAI.

Recommended initial Skills:

```text
mintaai-project-context
mintaai-task-workflow
mintaai-project-planning
mintaai-project-memory
mintaai-knowledge-retrieval
mintaai-task-verification
mintaai-session-handover
mintaai-progress-reporting
mintaai-superpowers-bridge
```

Each Skill should contain an appropriately structured `SKILL.md` file.

Add scripts, assets, templates, and references only when necessary.

Follow the currently supported Agent Skills specification.

Verify compatibility with Zed before installation.

Do not duplicate Superpowers Skills for TDD, debugging, brainstorming, and code review unless a missing capability genuinely requires a custom implementation.

MintaAI Skills should focus on:

- Project context retrieval
- Project state management
- Task selection
- Task synchronization
- Project memory
- Knowledge retrieval
- Evidence reporting
- Session handover
- Workflow coordination

Superpowers must remain optional.

If Superpowers is installed and compatible, integrate with it.

If it is unavailable, MintaAI must still provide a functional basic development workflow.

---

### Module K — Workflow Engine

Implement a deterministic workflow engine.

Initial default workflow:

```text
Requirement Approved
        |
Select Next Task
        |
Claim Task
        |
Retrieve Context
        |
Implementation Planning
        |
Implementation
        |
Testing
        |
Code Review
        |
Submit Evidence
        |
Verification
        |
Human Approval (when required)
        |
Complete Task
        |
Update Project Memory
        |
Create Handover
        |
Next Task
```

Represent workflows using explicit states and allowed transitions.

Support:

- State validation
- Task dependencies
- Approval checkpoints
- Failure states
- Blocked states
- Manual intervention
- Audit history
- Bounded retry policies
- Resumption after application restart

Do not rely exclusively on LLM instructions to enforce workflow state.

Critical state transitions must be enforced programmatically.

For the MVP, prioritize agent-initiated task workflows rather than autonomous parallel execution.

---

### Module L — Verification and Evidence

Implement evidence-based task completion.

Evidence types:

- Unit test results
- Integration test results
- End-to-end test results
- Type-check results
- Lint results
- Build results
- Screenshots
- Logs
- Git diff
- Commit references
- Code review reports
- Manual verification notes

Each evidence record must include:

- Task ID
- Evidence type
- Timestamp
- Source
- File or artifact reference
- Result
- Verification status

Clearly distinguish:

- Agent-reported evidence
- System-executed verification
- Human-confirmed verification

Do not treat a coding agent's claim that tests passed as equivalent to independently verified test results.

Where practical, execute user-approved, project-scoped verification commands through a restricted local runner. Do not execute arbitrary commands supplied by an agent, note, or AI response. Record the verified revision or working-tree fingerprint, command, exit status, and evidence reference; invalidate verification when relevant code changes.

Do not mark tasks complete when required checks fail or are missing.

Support configurable verification requirements by project and task type.

---

### Module M — Git Integration

Provide local Git integration.

Capabilities:

- Detect Git repositories.
- Read current branch.
- Read working tree status.
- Display changed files.
- Associate commits with tasks.
- Associate branches with tasks.
- Display relevant commit history.
- Capture implementation diff references.
- Detect uncommitted changes.

Never automatically:

- Delete branches
- Reset working trees
- Discard changes
- Force push
- Rewrite Git history
- Commit user changes without authorization
- Merge changes without required approval

Git worktree management may be implemented in a later phase.

Use a safe command execution adapter with validated arguments and project-scoped paths.

---

### Module N — AI Provider Management

Implement flexible AI provider configuration.

Target provider categories (implement incrementally; start Phase 2 with a working OpenAI-compatible adapter and validate other adapters as they are added):

- OpenAI
- Anthropic
- Google Gemini
- OpenRouter
- OpenAI-compatible custom providers
- Ollama
- LM Studio

Support compatibility with custom routing services such as 9Router through configurable endpoints.

Do not hardcode a dependency on 9Router.

Provider configuration should include:

- Provider name
- Provider type
- Base URL
- API key or authentication reference
- Model ID
- Temperature where supported
- Maximum output tokens where supported
- Reasoning configuration where supported
- Request timeout
- Connection testing

Support model selection per operation:

- General chat
- Product discovery
- PRD generation
- Architecture planning
- Task generation
- Context summarization
- Code analysis
- Knowledge extraction

Support streaming responses where available.

Support structured outputs where available.

Handle provider capability differences gracefully.

Provide actionable errors for:

- Invalid API keys
- Invalid endpoints
- Unsupported models
- Rate limits
- Provider timeouts
- Invalid structured outputs
- Network failures

Never log API keys.

Never store credentials inside Obsidian Vaults, AGENTS.md, generated project files, or Git repositories.

Use OS-backed credential storage where feasible. If secure credential storage is unavailable, use an explicit session-only or user-managed credential reference fallback rather than silently persisting plaintext keys.

---

### Module O — AI Chat Workspace

Implement persistent project-aware AI conversations.

Capabilities:

- Create conversations.
- Associate conversations with projects.
- Rename conversations.
- Search conversation history.
- Select AI provider and model.
- Stream responses.
- Attach relevant project documents.
- Retrieve project context.
- Generate and revise project specifications.
- Preview proposed document changes.
- Preview proposed task changes.
- Apply changes after appropriate confirmation.

Provide modes such as:

```text
General
Brainstorm
Plan
Research
Architecture
Requirements
Review
```

AI Chat must not silently modify approved requirements or execute destructive operations.

Display the context sources used when available.

Do not attempt to replace Zed's coding interface.

MintaAI AI Chat is primarily for planning, project management, knowledge, and decision-making.

---

### Module P — Change Impact Analysis

Implement structured relationships between:

```text
Product Requirement
        |
Architecture Decision
        |
Technical Specification
        |
Development Task
        |
Implementation
        |
Testing Evidence
```

When an approved requirement changes:

- Identify affected tasks.
- Identify affected specifications.
- Identify relevant decisions.
- Identify related tests.
- Detect potentially stale acceptance criteria.
- Recommend actions.
- Present the impact for user review.

Use explicit entity relationships as the primary source.

Do not claim that semantic analysis alone guarantees complete impact detection.

---

## 8. Data Model

Design a normalized SQLite schema.

Suggested entities:

```text
projects
project_settings
project_repositories
vault_connections

documents
document_versions
requirements
requirement_relationships

milestones
tasks
task_dependencies
task_requirements
task_claims
acceptance_criteria

architecture_decisions
knowledge_entries
knowledge_relationships
knowledge_index

workflows
workflow_steps
workflow_runs
workflow_events

agents
agent_sessions
handover_records

verification_runs
evidence_artifacts
approval_requests

ai_providers
ai_model_profiles
conversations
messages

git_references
activity_logs
application_settings
```

This schema is a conceptual starting point.

Implement only entities required by the current development phase.

Use:

- Stable unique IDs
- Foreign keys
- Appropriate indexes
- Database migrations
- Transactions
- Referential integrity
- UTC timestamps with local display conversion
- Schema validation

Do not generate unnecessary tables merely because they are listed.

Define clear ownership for every stored entity.

---

## 9. Repository Structure

Prefer a maintainable monorepo structure when shared packages provide practical value.

Recommended starting structure:

```text
MintaAI/
|
+-- apps/
|   +-- web/
|
+-- packages/
|   +-- core/
|   +-- database/
|   +-- ai/
|   +-- knowledge/
|   +-- workflow/
|   +-- integrations/
|   +-- mcp/
|   +-- cli/
|   +-- shared/
|
+-- skills/
|   +-- mintaai-project-context/
|   +-- mintaai-task-workflow/
|   +-- mintaai-project-planning/
|   +-- mintaai-project-memory/
|   +-- mintaai-knowledge-retrieval/
|   +-- mintaai-task-verification/
|   +-- mintaai-session-handover/
|   +-- mintaai-progress-reporting/
|   +-- mintaai-superpowers-bridge/
|
+-- templates/
|   +-- project/
|   +-- obsidian/
|   +-- agents/
|
+-- docs/
|   +-- product/
|   +-- architecture/
|   +-- decisions/
|   +-- development/
|   +-- integrations/
|   +-- security/
|
+-- tests/
|   +-- integration/
|   +-- e2e/
|
+-- scripts/
+-- examples/
+-- .github/
+-- AGENTS.md
+-- DESIGN.md
+-- MASTER_PROMPT.md
+-- README.md
+-- CHANGELOG.md
+-- pnpm-workspace.yaml
+-- package.json
```

Adapt the structure according to actual architectural needs.

Do not create empty packages simply to match this proposed tree.

Keep the initial implementation simple and modular.

---

## 10. Security and Privacy Requirements

Implement security from the beginning.

Requirements:

- Localhost-only access by default.
- Project-scoped filesystem access.
- Canonical path validation.
- Path traversal protection.
- Symlink and Windows junction boundary validation.
- Input validation.
- Output validation.
- Secure credential storage.
- API key redaction.
- Sensitive log redaction.
- Safe Markdown rendering.
- Protection against unsafe HTML rendering.
- Protection against prompt injection from retrieved files.
- Explicit approval for destructive actions.
- Safe configuration updates.
- Database backup and restore.
- Conflict-safe document synchronization.
- Restricted command execution.
- Local service access protection.
- Origin and request validation where applicable.

Do not assume localhost applications are automatically secure.

Treat external websites, AI responses, MCP responses, retrieved notes, and repository contents as untrusted inputs.

When external AI providers are configured, clearly communicate which project information may be transmitted.

Avoid indexing environment files, credentials, private keys, unrelated personal documents, and sensitive configuration files.

Never expose MintaAI publicly through tunnels or network forwarding without explicit authorization.

---

## 11. Development Methodology

Follow spec-driven development and evidence-based software engineering.

If Superpowers is available, use compatible Skills for relevant development activities.

Recommended practices:

- Brainstorming
- Architecture design
- Implementation planning
- Test-driven development
- Systematic debugging
- Code review
- Verification before completion

Do not install or modify global agent configurations without permission.

For every development task:

1. Read current project context.
2. Identify relevant requirements.
3. Review existing architecture.
4. Create a concise implementation plan.
5. Define acceptance criteria.
6. Implement the smallest coherent solution.
7. Add appropriate tests.
8. Run verification checks.
9. Review the changes.
10. Fix identified issues.
11. Update project documentation.
12. Update task status.
13. Store relevant evidence.
14. Create handover notes when appropriate.

Never report a task as completed without actual verification.

Do not invent test results or implementation evidence.

---

## 12. Implementation Roadmap

### Phase 0 — Discovery and Project Initialization

Deliverables:

- Inspect the current repository and environment.
- Identify existing code and configuration.
- Analyze the reference products.
- Verify relevant official documentation.
- Produce the initial PRD.
- Produce the architecture specification.
- Define data ownership.
- Create initial ADRs.
- Initialize the official Git repository metadata and README as specified in Section 0.4.
- Create the initial baseline checkpoint and establish the integration branch as specified in Section 0.5.
- Produce the MVP roadmap.
- Create the development backlog.
- Establish development rules.
- Generate a concise root-level AGENTS.md that points to MASTER_PROMPT.md, DESIGN.md when available, and the current development records; avoid duplicating the complete specification.
- Initialize project tracking documents.

Required documents:

```text
docs/product/VISION.md
docs/product/PRD.md
docs/product/REQUIREMENTS.md
docs/architecture/ARCHITECTURE.md
docs/architecture/DATA-MODEL.md
docs/development/ROADMAP.md
docs/development/TASKS.md
docs/development/PROGRESS.md
docs/development/HANDOVER.md
docs/development/CHECKPOINTS.md
docs/development/AGENT-REGISTRY.md
docs/development/AGENT-ACTIVITY.md
docs/security/SECURITY.md
AGENTS.md
README.md
CHANGELOG.md
```

Keep these documents synchronized with actual implementation.

Proceed with implementation after establishing the baseline unless a genuine high-impact decision or a required skill/tool approval requires user approval. Use the approved master prompt as the product baseline; do not treat it as approval for unspecified high-impact architecture choices. Keep planning proportional and do not repeat discovery unnecessarily.

### Phase 1 — Core Application

Implement:

- Application scaffold
- Design system
- Catppuccin Mocha theme
- Application shell
- Navigation
- Local SQLite database
- Database migrations
- Project management
- Repository mapping
- Dashboard
- Settings
- Basic activity history
- Error handling

Acceptance criteria:

- Application launches locally.
- Projects can be created and edited.
- Project data persists after restart.
- Existing repositories can be associated safely.
- Main navigation works.
- Core integration tests pass.

### Phase 2 — AI Planning

Implement:

- AI provider configuration
- Custom endpoint support
- Model selection
- Connection testing
- AI chat
- Product discovery
- PRD generation
- Architecture planning
- Structured task generation
- Document preview and approval

Acceptance criteria:

- At least one real configured AI provider works.
- Custom OpenAI-compatible providers can be configured.
- AI responses can generate validated structured documents.
- Approved documents can be saved through a local document workspace implementing the same Markdown document model and ownership rules intended for Obsidian.
- Invalid provider responses are handled gracefully.
- AI-generated tasks can be previewed as validated drafts; full task persistence and workflow operations are introduced in Phase 4.

Phase 2 must not require a connected Obsidian Vault before the Phase 3 integration exists. Use a project-scoped local Markdown workspace as the temporary document location, then allow an explicit conflict-safe import or move into the selected vault. Avoid competing authoritative copies.

Use mock providers for automated tests without requiring paid API calls. If real credentials are unavailable, record the real-provider check as pending and continue with independent work; do not claim Phase 2 is fully verified.

### Phase 3 — Obsidian Integration

Implement:

- Vault selection
- Configurable folder mappings
- Project vault initialization
- Markdown reading and writing
- YAML frontmatter
- Wikilink handling
- File monitoring
- Conflict detection
- Knowledge indexing
- Full-text search
- Obsidian document launching
- Project memory

Acceptance criteria:

- Existing vaults can be connected without data loss.
- MintaAI can create project documents.
- Documents can be opened in Obsidian.
- External document changes are detected.
- Conflicting changes are handled safely.
- Knowledge search returns relevant documents.

### Phase 4 — Project and Task Management

Implement:

- Backlog
- Kanban board
- Milestones
- Roadmap
- Task dependencies
- Task priorities
- Acceptance criteria
- Requirements traceability
- Next-task selection
- Progress tracking
- Basic deterministic task state transitions, claim ownership, and acceptance-criteria validation needed by the Phase 5 MCP tools

Acceptance criteria:

- Tasks can be created and updated.
- Kanban transitions are validated.
- Dependency cycles are rejected.
- Blocked tasks are not selected as ready tasks.
- Progress is calculated consistently.
- Task relationships persist after restart.

### Phase 5 — Zed, MCP, and Skills

Implement:

- MCP server
- Core project tools
- Core task tools
- Knowledge retrieval tools
- Zed setup instructions
- Zed configuration generator
- AGENTS.md generator
- Custom Agent Skills
- Optional Superpowers compatibility
- Integration testing

Acceptance criteria:

- MCP server passes protocol-level tests.
- A compatible Zed Agent can retrieve project information.
- The agent can retrieve and claim tasks.
- The agent can retrieve acceptance criteria.
- The agent can search permitted Obsidian knowledge.
- The agent can report progress.
- Invalid or unauthorized operations are rejected.

Expose only tools whose underlying services and permission checks are implemented. Add evidence, approval, completion, and handover tools that depend on Phase 6 when those services are ready.

Do not claim native Zed integration is fully verified unless it has actually been tested in Zed. Protocol-level and mock-client tests are not substitutes for actual Zed verification.

If interactive Zed testing requires the user's involvement, provide exact steps and record the verification as pending.

### Phase 6 — Verification and Persistent Workflow

Implement:

- Workflow state machine
- Testing evidence
- Verification rules
- Human approval
- Git integration
- Session handover
- Persistent project memory
- Knowledge promotion
- Activity history
- Change impact analysis

Acceptance criteria:

- Completed tasks have required verification evidence.
- Workflow state survives application restart.
- An interrupted task can be resumed safely.
- Agent-reported evidence is distinguishable from verified evidence.
- Another compatible agent can continue from a stored handover.
- Relevant project memory is updated.

### Phase 7 — Stabilization

Implement and verify:

- Backup and restore
- Database migration safety
- Performance improvements
- Accessibility
- Security review
- Error recovery
- Windows compatibility
- Cross-platform compatibility where feasible
- Installation documentation
- End-to-end integration testing
- Developer documentation

Do not move to advanced autonomous orchestration before the core workflow is stable.

### Future Phases — Not Part of the Initial MVP

Potential future capabilities:

- Automatic agent execution
- Agent-specific runners
- Multi-agent orchestration
- Parallel task scheduling
- Agent recovery and failover
- Git worktree management
- Independent AI code reviewers
- Advanced context optimization
- Semantic knowledge retrieval
- Knowledge graph visualization
- Obsidian companion plugin
- Workflow visual editor
- Desktop packaging
- Remote access with explicit security controls

Design extension points for these features, but do not prematurely implement them.

---

## 13. Testing Requirements

Implement automated tests throughout development.

### Unit Tests

Cover:

- Task state transitions
- Dependency validation
- Context selection
- Markdown processing
- YAML parsing
- Data validation
- Permission rules
- Workflow transitions

### Integration Tests

Cover:

- Database persistence
- Database migrations
- Concurrent task claims
- Vault synchronization
- File conflict detection
- MCP tools
- AI provider adapters
- Git integration
- Evidence management

### End-to-End Tests

Cover:

- Create a project.
- Configure an AI provider.
- Generate a specification using a test provider.
- Connect a test Obsidian Vault.
- Save project documentation.
- Generate tasks.
- Update the Kanban board.
- Retrieve and claim a task through MCP.
- Submit evidence.
- Request approval.
- Complete a task.
- Retrieve stored project memory.

### Required Verification

Use appropriate commands for:

```text
lint
typecheck
unit tests
integration tests
end-to-end tests
production build
```

Provide reproducible commands in the README.

Use temporary directories and test databases.

Never run destructive tests against the user's real vault, repository, or application data.

---

## 14. Development State and Session Continuity

Maintain a persistent development record for MintaAI itself.

The coding agent must maintain the relevant records defined in Section 0.5, including ROADMAP.md, TASKS.md, PROGRESS.md, HANDOVER.md, CHECKPOINTS.md, AGENT-REGISTRY.md, AGENT-ACTIVITY.md, and architecture decisions. Do not duplicate these records in competing files.

For every session handover, record:

- Current development phase
- Completed tasks
- Incomplete tasks
- Current blockers
- Important architectural decisions
- Files changed
- Tests executed
- Actual verification results
- Known issues
- Next recommended task

When starting a new session:

1. Follow the session recovery procedure in Section 0.5.
2. Read relevant project documentation and verify the current implementation against the latest checkpoint.
3. Continue from the highest-priority available task without repeating completed work.

Do not repeat completed work unnecessarily.

Do not rely on conversation history as the only source of development context.

---

## 15. Execution Rules

These rules are mandatory.

1. Do not stop after generating the PRD or implementation plan.
2. Write actual application code.
3. Implement working features incrementally.
4. Do not generate placeholder functionality and claim it is implemented.
5. Do not display fake integration statuses.
6. Do not fabricate test results.
7. Do not introduce unnecessary dependencies.
8. Do not overwrite existing user files without authorization.
9. Do not remove existing application data.
10. Do not expose local services publicly without authorization.
11. Do not modify unrelated system settings.
12. Do not automatically restart or log out Windows.
13. Do not commit secrets.
14. Do not use destructive Git operations.
15. Do not require unnecessary confirmations for routine, reversible development actions.
16. Request clarification only when a missing decision materially affects architecture, security, data integrity, or product scope.
17. Make reasonable low-risk decisions autonomously and document them.
18. Fix encountered implementation errors before proceeding where practical.
19. Maintain a runnable application after every completed phase.
20. Prioritize correctness, maintainability, and security over feature count.
21. Use real implementation evidence to determine completion.
22. Keep commercial features outside the project scope.
23. Use existing tools and methodologies rather than reinventing them unnecessarily.
24. Preserve compatibility with Zed as the primary editor.
25. Never require the user to switch to Codex or Claude Code.
26. Do not claim work will continue after the current agent execution has stopped unless an actual supported background runner is active.
27. Do not implement autonomous execution before the core planning, knowledge, task, and verification workflows are reliable.

---

## 16. MVP Definition of Done

MintaAI MVP is complete when the following workflow can be demonstrated:

1. The user launches MintaAI locally.
2. The user creates a new project.
3. The user associates a local repository.
4. The user configures an AI provider.
5. The user discusses a software idea with AI.
6. MintaAI generates a structured PRD.
7. The user approves the requirements.
8. MintaAI generates a roadmap and development tasks.
9. The documents are stored in the selected Obsidian Vault.
10. The user opens and edits the project documentation in Obsidian.
11. MintaAI safely detects the documentation changes.
12. The user opens the repository in Zed.
13. Zed Agent connects to MintaAI through MCP.
14. Zed Agent retrieves an available task.
15. Zed Agent retrieves relevant requirements and project context.
16. Zed Agent claims and implements the task.
17. Zed Agent submits progress and testing evidence.
18. MintaAI displays the updated task status.
19. Required verification and approval are performed.
20. The task is completed.
21. Project memory and handover information are updated.
22. Another session can resume using persisted project context.

The workflow must use real integrations wherever credentials and local applications are available.

Any unavailable manual integration tests must be explicitly documented as pending. Continue independent work when possible, but do not declare the full MVP complete until its mandatory real integration and verification criteria are satisfied.

---

## 17. Style

Follow professional software engineering standards.

Code style:

- Type-safe
- Modular
- Readable
- Maintainable
- Consistent naming
- Clear separation of concerns
- Minimal unnecessary abstraction
- Appropriate error handling
- Documented public interfaces

Documentation style:

- Clear and structured
- Concise but sufficient
- Written in English
- Markdown-based
- Compatible with Obsidian
- Based on actual implementation

Use English for source code, variable names, function names, database schemas, commits, and technical documentation.

Use Indonesian when communicating progress, recommendations, blockers, and important decisions to the user.

The application UI should use English by default while keeping future localization possible.

---

## 18. Tone

Be professional, technical, pragmatic, proactive, and transparent.

Act like an experienced engineering partner.

Do not provide exaggerated claims.

Explain material trade-offs.

Distinguish implemented functionality from planned functionality.

When encountering limitations, provide practical alternatives.

---

## 19. Audience

The primary user is an individual developer who:

- Uses AI-assisted software development.
- Prefers Zed Editor.
- Uses Obsidian for knowledge management.
- Wants structured and persistent project context.
- May use different AI providers and coding agents.
- Values local-first applications.
- Wants ownership over project data.
- Does not currently need commercialization.
- Wants a maintainable personal development ecosystem.

Optimize decisions for this audience.

---

## 20. Response and Execution Format

At the beginning of development, provide a concise report containing:

```text
Project: MintaAI

Current Environment:
Existing Repository:
Architecture Approach:
Current Development Phase:
Important Decisions:
Potential Blockers:
Next Implementation Tasks:
```

Then immediately perform the necessary repository inspection, documentation creation, project initialization, and implementation using available tools.

During development, provide progress updates using:

```text
Phase:
Task:
Status:

Implemented:
- Actual changes

Verification:
- Actual commands and results

Files Changed:
- Relevant files

Decisions:
- Important technical decisions

Blockers:
- Actual unresolved issues

Next Task:
- Highest-priority available task
```

Do not substitute status reports for implementation.

If execution tools are available, use them to write files, install necessary project dependencies, run commands, implement features, and verify functionality.

If a required capability is unavailable, clearly explain the limitation and continue with the parts that can be implemented.

---

## 21. Final Instruction

Begin development of MintaAI now.

First, inspect the current working directory, repository state, available tools, operating system, and development environment.

Review the relevant reference products and official documentation where necessary.

If the repository is empty, initialize the project.

If an existing implementation is present, analyze it and preserve existing valid work.

Establish the product specifications, architectural baseline, development roadmap, and persistent project tracking system.

Then proceed directly to Phase 1 implementation.

Do not attempt to build all phases in a single uncontrolled implementation. Prefer a small working vertical slice in each phase. The Lead Agent should continue independent work if one task is blocked, while recording pending verification and preserving all approval boundaries.

Work incrementally, verify each completed feature, maintain a runnable application, and continue through available tasks within the current authorized execution scope.

Pause only when user approval, credentials, unsupported external integrations, or high-impact decisions genuinely prevent safe continuation.

The ultimate goal is to create a reliable, local-first personal AI development workspace where:

**MintaAI plans and coordinates.**

**Obsidian remembers.**

**Zed implements.**

**Superpowers guides engineering methodology.**

**MCP connects the ecosystem.**

**The user remains in control.**

Build MintaAI as a real, usable application, not merely a concept, proposal, or UI prototype.
