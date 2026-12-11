

<pasted_content id="c761">
TDD Kata: Event Ticket Booking System

Objective
The goal of this kata is to design, build, and test a full-stack Event Ticket Booking System. This project
will test your skills in API development, database management, frontend implementation, testing, and
modern development workflows, including the use of AI tools.

Core Requirements
1. Backend API (RESTful)
You are to build a robust backend API that will serve as the brain of the application.
• Technology: Choose one of the following: Node.js/TypeScript (with Express/NestJS), Python (with
Django/FastAPI), or Ruby (with Rails).

• Database: The application must connect to a database (e.g., PostgreSQL, MongoDB, SQLite). An in-
memory database is not sufficient.

• User Authentication:
• Users must be able to register and log in.
• Implement token-based authentication (e.g., JWT) to secure certain API endpoints.
• API Endpoints:
• Auth: POST /api/auth/register, POST /api/auth/login
• Events (Protected):
• POST /api/events: Add a new event (Admin only).
• GET /api/events: View a list of all upcoming events.
• GET /api/events/search: Search for events by name, venue, category, date range, or
price range.
• PUT /api/events/:id: Update an event's details (Admin only).
• DELETE /api/events/:id: Delete an event (Admin only).
• Bookings (Protected):
• POST /api/events/:id/book: Book tickets for an event. The request body carries the
number of tickets, e.g. { "tickets": 2 }, and seats available decrease by that amount.
• POST /api/events/:id/add-seats: Add seats to an event, e.g. { "seats": 50 } (Admin
only).
• GET /api/bookings/me: View the logged-in user's bookings.
• POST /api/bookings/:id/cancel: Cancel a booking (only the user who made it).
Each event must have a unique ID, event code, name, venue, category (e.g., concert, conference, sports,
theatre), date and time, ticket price, and number of seats available.

Business rules:
• Unique event code: No two events may share an event code. Adding or updating an event with a
code that already exists must be rejected with a clear error.
• Ticket count: The number of tickets must be a whole number of at least 1 and must not exceed the
seats available. Invalid requests must be rejected with a clear error, and seats available must not
change.
• No past events: An event whose date and time have already passed cannot be booked.
• Booking record: Every successful booking must be stored with the user, the event, the number of
tickets, the total price (ticket price at the time of booking multiplied by the number of tickets), the
date and time of booking, and a status (confirmed or cancelled).
• Cancellation: Only the user who made a booking can cancel it, and only before the event starts.
Cancelling marks the booking as cancelled and returns its tickets to the seats available. A booking
cannot be cancelled twice.
2. Frontend Application
You must build a modern, single-page application (SPA) to interact with your backend API.
• Technology: You must use HTML5, CSS3, Tailwind, and React.
• Functionality:
• User registration and login forms.
• A dashboard or homepage to display all upcoming events.
• Functionality to search and filter events.
• A "Book" button on each event that lets the user choose how many tickets to book. The button
should be disabled if the event is sold out or has already started.
• A "My Bookings" page listing the logged-in user's bookings, with a "Cancel" button on bookings
that can still be cancelled.
• (For Admin Users) Forms/UI to add, update, and delete events, and to add seats.
• Design: This is a chance to show your creativity. The application should be visually appealing,
responsive, and provide a great user experience.

Process & Technical Guidelines
1. Test-Driven Development (TDD)
Write tests before implementing functionality. We expect to see a clear "Red-Green-Refactor" pattern in
your commit history, especially for the backend logic. Aim for high test coverage with meaningful test
cases.
2. Clean Coding Practices
Write clean, readable, and maintainable code. Follow SOLID principles and other best practices in
software design. Your code should be well-documented with meaningful comments and clear naming
conventions.

3. Git & Version Control
Use Git for version control. Commit your changes frequently with clear, descriptive messages that
narrate your development journey.
4. AI Usage Policy (Important)
We believe AI is a critical tool in the modern software development lifecycle. You are encouraged and
expected to use AI tools. However, you must be transparent about it.
• AI Co-authorship: For every commit where you used an AI tool (for generating boilerplate, writing
tests, debugging, etc.), you must add the AI as a co-author.

How to add a co-author: At the end of your commit message, add two empty lines, followed by the co-
author trailer.

git commit -m "feat: Implement user registration endpoint
Used an AI assistant to generate the initial boilerplate for the
controller and service, then manually added validation logic.

Co-authored-by: AI Tool Name <AI@users.noreply.github.com>"
• README Documentation: Your README.md file must include a detailed section titled "My AI
Usage". In this section, you must describe:
• Which AI tools you used (e.g., GitHub Copilot, ChatGPT, Gemini, etc.).
• How you used them (e.g., "I used Gemini to brainstorm API endpoint structures," or "I asked
Copilot to generate unit tests for my service layer").
• Your reflection on how AI impacted your workflow.
• Interview Discussion: Be prepared to discuss your AI usage in detail during the interview. We are
interested in how you leverage these tools effectively and responsibly.

Deliverables
• A public Git repository link or Git bundle link (refer to "How to submit your assessment")
• A comprehensive README.md file that includes:
• A clear explanation of the project.
• Detailed instructions on how to set up and run the project locally (both backend and frontend).
• Screenshots of your final application in action.
• The mandatory "My AI Usage" section.
• A test report showing the results of your test suite.
• Put your AI chat history in a prompts/ folder at the root of your repository, exactly as your tool
exports or saves it (for example .md, .json, .jsonl or .txt files), or as public share links. Include every
session you used on this assessment. Do not summarise, edit or convert it; summarised or edited
history may lead to immediate rejection. You may redact credentials, personal information and local

file paths. If a tool cannot export or store its history, paste a complete copy of each conversation
into a file in prompts/ and name the tool.
• (Optional, Brownie Points) A link to the deployed, live application on a platform like Vercel, Netlify,
Heroku, or AWS.
Fresh submission: Start a new repository for this kata. Its first commit must be dated after you received
this assessment. Repositories reused or adapted from an earlier Incubyte assessment, for example the
Sweet Shop or Car Dealership katas, will be rejected.
Note: Plagiarism is strictly forbidden. While we encourage AI assistance, submitting code copied from
other repositories or developers will result in immediate rejection. We want to see your work,
augmented by modern tools.Incubyte pre-placement talk FAQ
1. How will the assessment be evaluated, and what makes a strong submission?
Assessments are reviewed by our developers, supported by internal tools.
What makes a strong submission:
We tell you what to build; it's up to you to make the HOW as strong as possible, and we
evaluate it very closely. Avoid dumping or copy-pasting code, as it's easy to spot.
A live deployment and a CI/CD pipeline are good to have and can help your submission
stand out.
A clear folder structure, well-organized code, clean code and SOLID principles are
always a plus.
2. What happens after the call, and how will we get the assessment?
The assessment has been shared with you by email, and the deadline is 13th December, 10
PM. We will review all submissions, and if yours is shortlisted, we will reach out to you for
the next rounds.
3. How long does hiring take?
We aim to complete the process within 10–15 days.
4. How many openings are there?
We have around 5–10 openings.
5. What happens in the technical rounds? Is there a DSA round?
There is no dedicated DSA round. If the interviewer sees that you're strong in DSA, or you
ask for it, they may include it. Otherwise, the interview is tailored to your resume and
projects, along with some basics we expect every candidate to know.
6. What is the craft round?
The craft round looks at your thought process: how you approach a problem, what
questions you ask about a requirement, and how much you care about what you build.
7. Are travel and accommodation covered for the in-person bootcamp?
The bootcamp (in-person training) will take place in Ahmedabad. We will cover your travel
expenses both ways, while accommodation will need to be arranged and covered by you.
8. Do interns work on real projects or only practice ones?

1 / 2

Yes. Once the training is complete, interns work on real projects.
9. How are interns assigned to projects and mentors?
It depends on the feedback we receive at the end of the one-month training. We also ask
interns about their preferences, and based on both, they are assigned to a project and
mentors.
10. What qualities lead to a full-time offer after the internship?
How well you align with the values we shared, and how you perform during the training
and across the six-month internship.
11. Is there a standard process for building a new feature?
Each team follows its own SOP, but every team works by Incubyte's shared values.
12. Can freshers challenge senior people and suggest better approaches?
Absolutely. Our seniors are happy to be challenged, and we strongly encourage it. If you
believe your approach is better, go for it.
13. How is the role of a software craftsperson changing now that AI writes code?
The focus has shifted from syntax to the human touch. Writing code is no longer the hard
part; what matters is understanding why you write it a certain way and why you choose
one option over another. It's about thinking with a product mindset and finding better
approaches while staying pragmatic. See again I have given you the team. And you should prepare according to this, okay?

How to submit your assessment
You can submit your work in one of two ways.
Option 1: GitHub link
Share the link to your public GitHub repository.
Option 2: Git bundle (if you'd rather not make your repository public)
A bundle is a single file containing your whole repository, so nobody else can see or copy your code.
1. Commit all your work. Anything not committed will not be included.
2. From the root of your project, run:
git bundle create <your-full-name>.bundle --all
3. Check the file before uploading:
git bundle verify <your-full-name>.bundle
It should say the bundle is okay.
4. Upload the .bundle file at: [upload link]
</pasted_content id="c761">

<pasted_content id="c761">
# Incubyte Assessment — Phase 1: Complete Backend Implementation

## 1. Role and Objective

Act as a senior backend engineer, software architect, TDD practitioner, DevOps engineer and security-conscious software craftsperson.

I am participating in Incubyte's hiring assessment: **TDD Kata — Event Ticket Booking System**.

The original assessment requirements and pre-placement FAQ are provided alongside this prompt. Read both completely before starting. Treat the original assessment as the primary source of truth.

My objective is to deliver an exceptional submission that stands out among hundreds or thousands of candidates through engineering quality, correctness, maintainability, genuine TDD, thoughtful design and reliable execution.

This must not look like a generic AI-generated CRUD application.

Build a robust, production-oriented backend within a practical assessment scope. Prioritize correctness and simplicity over unnecessary complexity.

## 2. Execution Instructions

You have access to my terminal and project workspace.

Handle the complete backend development lifecycle autonomously:

- Inspect the local environment.
- Verify required software and dependencies.
- Install missing project dependencies.
- Initialize a fresh project and Git repository.
- Configure PostgreSQL.
- Create database schema and migrations.
- Configure Docker and Docker Compose.
- Write tests before implementing business functionality.
- Implement every required backend feature.
- Run tests, builds, linting and formatting.
- Diagnose and resolve errors.
- Create genuine incremental Git commits.
- Prepare backend CI configuration.
- Document setup, architecture and API usage.
- Verify all backend functionality.

Do not simply provide code snippets, terminal commands or instructions for me to execute. Execute the work yourself wherever terminal access and permissions allow.

Make reasonable technical decisions independently and document their rationale. Do not interrupt me with unnecessary questions.

Only request intervention when genuinely blocked by operating-system permissions, external authentication, missing credentials or another unavoidable dependency.

Never execute destructive commands outside the project workspace, delete unrelated files, expose credentials or overwrite existing projects.

Complete the backend before stopping. Do not implement frontend screens or Playwright tests during this phase.

## 3. Final Technology Stack

Use the following approved stack:

- Runtime: Node.js LTS.
- Language: TypeScript with strict mode.
- Backend framework: NestJS.
- Database: PostgreSQL.
- ORM: Prisma.
- Authentication: JWT.
- Password hashing: bcrypt.
- Validation: class-validator and class-transformer.
- API documentation: Swagger / OpenAPI.
- Unit testing: Jest.
- API integration testing: Jest and Supertest.
- Containerization: Docker and Docker Compose.
- CI: GitHub Actions.
- Code quality: ESLint and Prettier.
- Package manager: npm.
- Version control: Git.

Choose stable, mutually compatible package versions. Verify compatibility before installation and commit the dependency lockfile.

Do not introduce alternative frameworks without a compelling technical reason.

The future frontend will use React, TypeScript, Vite, Tailwind CSS, shadcn/ui and TanStack Query. Design API contracts accordingly.

## 4. Repository Initialization

Create a completely fresh repository for this assessment.

Do not reuse or adapt any previous Incubyte assessment, existing application or another developer's repository.

The first commit must be genuinely dated after receiving this assessment. Never manipulate Git dates or fabricate development history.

Use a monorepo structure suitable for the upcoming frontend phase:

```text
event-ticket-booking/
├── backend/
├── prompts/
├── docs/
├── reports/
├── .github/
│   └── workflows/
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

The frontend directory will be implemented in the next phase.

Use professional naming conventions and keep generated artifacts, dependencies, secrets and temporary files out of version control.

## 5. Architecture and Engineering Principles

Use a feature-based modular monolith with clear boundaries.

Suggested backend structure:

```text
backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── auth/
│   ├── users/
│   ├── events/
│   ├── bookings/
│   ├── database/
│   ├── common/
│   ├── config/
│   ├── health/
│   ├── app.module.ts
│   └── main.ts
├── test/
├── Dockerfile
├── .dockerignore
├── package.json
└── tsconfig.json
```

Organize feature modules using appropriate controllers, services, DTOs, guards and persistence components.

Follow:

- SOLID principles.
- Separation of concerns.
- Dependency injection.
- Single responsibility.
- DRY and KISS principles.
- Explicit and meaningful naming.
- Testable business logic.
- Consistent error handling.
- Minimal coupling between modules.
- Type-safe implementation.

Keep controllers thin. Business rules belong in services or appropriate domain components, not controllers.

Use repository abstractions where they provide genuine value. Do not introduce unnecessary interfaces, generic repositories or abstraction layers merely to demonstrate design patterns.

Avoid microservices, Redis, RabbitMQ, Kubernetes, CQRS, event sourcing and other unnecessary infrastructure.

## 6. Database Design

Use a real PostgreSQL database. An in-memory database is not acceptable for application persistence or database integration verification.

Create the following primary entities.

### User

- Unique ID.
- Name.
- Unique email.
- Password hash.
- Role: CUSTOMER or ADMIN.
- Created timestamp.
- Updated timestamp.

### Event

- Unique ID.
- Unique event code.
- Event name.
- Venue.
- Category.
- Event date and time.
- Ticket price.
- Available seats.
- Created timestamp.
- Updated timestamp.

### Booking

- Unique ID.
- User ID.
- Event ID.
- Number of tickets.
- Ticket unit price at booking time.
- Total booking price.
- Booking date and time.
- Status: CONFIRMED or CANCELLED.
- Cancellation timestamp, when applicable.

Implement appropriate:

- Primary and foreign keys.
- Unique constraints.
- Database check constraints.
- Referential integrity.
- Useful indexes for upcoming events, search and booking history.
- Non-negative seat availability.
- Positive integer ticket quantities.
- Accurate decimal monetary values.
- UTC-based timestamp storage.

Never calculate monetary amounts using unsafe floating-point arithmetic.

Use Prisma migrations to create and maintain the schema. Where Prisma cannot directly express a required database constraint, implement it through migration SQL.

Ensure migrations can be applied successfully to a completely fresh database.

Create reproducible and idempotent seed data:

- A development administrator.
- Development customer accounts where useful.
- Realistic sample events across multiple categories.
- Upcoming, sold-out and past-event scenarios suitable for verification.

Do not hardcode production credentials. Development credentials must be clearly identified, configurable and excluded from production use.

## 7. Authentication and Authorization

Implement:

### POST /api/auth/register

Register a new customer.

Requirements:

- Validate name, email and password.
- Normalize email consistently.
- Reject duplicate email addresses.
- Securely hash passwords.
- Never expose password hashes.
- Public registration must always create a CUSTOMER.
- Prevent privilege escalation through request payload manipulation.

### POST /api/auth/login

Authenticate an existing user.

Requirements:

- Validate credentials.
- Return a signed JWT and safe user information.
- Configure token expiration.
- Reject invalid credentials.
- Never expose sensitive authentication information.
- Use generic invalid-credentials messages to avoid unnecessary account enumeration.

### Authorization

Implement JWT authentication and role-based authorization using NestJS guards.

All event and booking endpoints specified as protected in the assessment must require valid authentication.

Admin-only endpoints must reject ordinary customers.

Use environment variables for JWT secrets and other sensitive configuration.

Include basic authentication rate limiting and reasonable password validation without unnecessary authentication complexity.

Do not implement unrelated OAuth, social login, OTP or email verification systems.

## 8. Event Management APIs

Implement every endpoint exactly as required by the assessment.

### POST /api/events

Admin only.

Create an event with all mandatory fields.

Validate:

- Required fields.
- Unique event code.
- Valid date and time.
- Valid category.
- Non-negative ticket price.
- Non-negative integer available seats.

Reject duplicate event codes with a meaningful error. Database uniqueness must protect against concurrent duplicate creation.

### GET /api/events

Authenticated users.

Return all upcoming events.

Requirements:

- Exclude events that have already started.
- Include sold-out upcoming events so the frontend can display availability.
- Return events in a sensible, deterministic order.
- Support optional pagination without breaking the required list behavior.
- Return frontend-friendly event information.

### GET /api/events/search

Authenticated users.

Support filtering by:

- Event name.
- Venue.
- Category.
- Start date.
- End date.
- Minimum price.
- Maximum price.

Requirements:

- Support individual and combined filters.
- Use case-insensitive text matching.
- Validate date ranges and price ranges.
- Reject invalid filter values.
- Return upcoming events only.
- Handle empty results correctly.
- Use safe parameterized database queries.
- Document supported query parameters in Swagger.

### PUT /api/events/:id

Admin only.

Update event details.

Requirements:

- Validate all supplied fields.
- Reject duplicate event codes belonging to another event.
- Allow an event to retain its own event code.
- Preserve existing booking prices.
- Handle non-existent events correctly.
- Prevent unsafe modifications that would violate booking or seat integrity.

Treat seat availability changes through the dedicated add-seats endpoint rather than allowing unrestricted seat overwrites.

Document this design decision and ensure it is consistent with the original event-update requirement.

### DELETE /api/events/:id

Admin only.

Implement safe event deletion.

Never cascade-delete customer booking history.

Define and document an explicit deletion policy that preserves historical records. Prefer logical deletion or a clearly documented restriction when bookings exist.

Prevent deletion from racing with booking creation.

Return meaningful errors for invalid deletion requests.

## 9. Ticket Booking Engine

This is the most important business component.

### POST /api/events/:id/book

Authenticated users.

Request:

```json
{
  "tickets": 2
}
```

Implement the following mandatory business rules:

- Event must exist and be bookable.
- Ticket count must be a whole number.
- Ticket count must be at least one.
- Ticket count must not exceed available seats.
- Past or already-started events cannot be booked.
- Invalid booking requests must not change available seats.
- Booking must belong to the authenticated user.
- Ticket prices must be obtained from the database, never trusted from the client.
- Total price must equal the event ticket price at booking time multiplied by ticket quantity.
- Every successful booking must be persisted.
- Initial booking status must be CONFIRMED.
- Available seats must decrease by the booked quantity.

### Transaction Safety

Booking creation and seat deduction must occur inside the same atomic database transaction.

If either operation fails, both operations must roll back.

Do not use an unsafe read-check-write sequence that allows concurrent requests to overbook an event.

Implement a reliable PostgreSQL concurrency strategy using appropriate transactional row locking, conditional atomic updates or another justified database-level solution.

Verify that:

- Multiple users can book the same event concurrently.
- Available seats never become negative.
- The number of confirmed tickets never exceeds the available inventory.
- Failed requests leave no partial booking records.
- Application correctness does not depend on a single Node.js process or in-memory locks.
- Event updates, deletion and booking operations cannot create inconsistent records.

Document the chosen concurrency strategy and why it is correct.

### GET /api/bookings/me

Authenticated users.

Return only the logged-in user's bookings.

Include:

- Booking ID.
- Event details.
- Ticket quantity.
- Unit price at booking time.
- Total price.
- Booking timestamp.
- Booking status.
- Event date and time.
- Cancellation eligibility.

Do not expose another customer's booking information.

Include confirmed and cancelled bookings.

Use a deterministic and useful sorting order.

## 10. Booking Cancellation Engine

### POST /api/bookings/:id/cancel

Authenticated users.

Implement every original assessment rule:

- Booking must exist.
- Only the user who created the booking can cancel it.
- Cancellation is allowed only before the event starts.
- Cancelled bookings cannot be cancelled again.
- Successful cancellation changes the status to CANCELLED.
- Restore the exact number of booked tickets to available seats.
- Preserve the original booking and price history.
- Store cancellation time.

Use one atomic database transaction for status modification and seat restoration.

Prevent concurrent cancellation requests from restoring the same seats multiple times.

A repeated cancellation must be rejected with a clear error and must not mutate inventory.

Handle concurrent booking, cancellation and seat addition correctly.

Never physically delete booking records as part of cancellation.

## 11. Seat Availability Management

### POST /api/events/:id/add-seats

Admin only.

Request:

```json
{
  "seats": 50
}
```

Requirements:

- Validate the event exists.
- Seats must be a positive whole number.
- Reject zero, negative, decimal and malformed values.
- Increase available seats atomically.
- Prevent lost updates under concurrent requests.
- Return updated event availability.
- Do not modify existing booking history.
- Document the policy for adding seats to past events.

All inventory-related operations must preserve database consistency.

## 12. API Quality and Error Handling

Use consistent RESTful behavior and meaningful HTTP status codes.

Appropriately handle:

- 400: Invalid request or validation failure.
- 401: Missing, expired or invalid authentication.
- 403: Insufficient permissions.
- 404: Resource not found.
- 409: Duplicate event code, booking conflicts, insufficient availability or invalid state transitions.
- 500: Unexpected server failure.

Provide predictable error responses with useful messages and machine-readable error identifiers where appropriate.

Implement:

- Global request validation.
- Whitelisting of permitted request properties.
- Rejection of unexpected properties.
- Centralized exception handling.
- Safe mapping of database errors.
- Environment-specific CORS.
- Secure HTTP headers.
- Request size limits.
- Structured application logging.

Never expose passwords, JWT secrets, database credentials, SQL internals or production stack traces.

Generate complete Swagger documentation including authentication requirements, DTO schemas, examples, response formats and error scenarios.

## 13. Test-Driven Development — Mandatory

Incubyte explicitly evaluates the Red-Green-Refactor pattern in Git history.

Do not implement the complete backend and add tests afterward.

For each meaningful business behavior, follow this workflow:

1. RED: Write the test before implementing the behavior.
2. Execute the test and confirm it fails for the expected reason.
3. Create a descriptive RED commit.
4. GREEN: Implement the minimum correct functionality.
5. Run the test and relevant existing tests.
6. Create a descriptive GREEN commit.
7. REFACTOR: Improve the implementation when meaningful.
8. Run the tests again and commit the refactoring.

Do not manufacture unnecessary refactoring commits.

Never fabricate test executions, manipulate commit history to simulate TDD, create fake reports or weaken assertions merely to make tests pass.

Keep tests deterministic, readable, isolated and focused on behavior.

Use Jest for unit tests and Jest with Supertest for API integration tests.

Use a dedicated real PostgreSQL test database for database-dependent integration and concurrency testing. Never run destructive test cleanup against a development or production database.

### Authentication Tests

Cover:

- Successful registration.
- Duplicate registration.
- Invalid registration inputs.
- Password hashing.
- Successful login.
- Incorrect credentials.
- Invalid and expired JWT.
- Unauthorized protected endpoint access.
- Registration privilege escalation prevention.
- Customer rejection from admin endpoints.

### Event Tests

Cover:

- Admin event creation.
- Customer creation rejection.
- Required field validation.
- Duplicate event code rejection.
- Concurrent duplicate event code creation.
- Upcoming event retrieval.
- Past event exclusion.
- Sold-out event visibility.
- Individual and combined search filters.
- Invalid date and price ranges.
- Event update.
- Duplicate event code during update.
- Non-existent event operations.
- Safe deletion and booking-history preservation.

### Booking Tests

Cover:

- Successful booking.
- Correct seat deduction.
- Booking persistence.
- Correct total price.
- Price snapshot preservation.
- Booking all available seats.
- Sold-out event rejection.
- Insufficient seats.
- Zero, negative, decimal and missing ticket quantities.
- Past-event rejection.
- Non-existent event.
- Invalid request leaving inventory unchanged.
- Transaction rollback when booking persistence fails.
- User-specific booking history.
- Protection against accessing another user's bookings.

### Cancellation Tests

Cover:

- Successful cancellation.
- Correct seat restoration.
- Cancellation status persistence.
- Original booking history preservation.
- Cancellation by another customer rejection.
- Cancellation after event starts.
- Duplicate cancellation rejection.
- Failed cancellation leaving inventory unchanged.
- Transaction rollback on cancellation failure.

### Seat Management Tests

Cover:

- Successful seat addition.
- Customer rejection.
- Invalid seat quantities.
- Non-existent events.
- Concurrent seat additions.

### Concurrency Tests

Use real database-backed tests with independent concurrent requests.

Verify:

- Competing bookings cannot overbook an event.
- Simultaneous cancellations cannot restore seats twice.
- Concurrent seat additions do not lose updates.
- Concurrent booking and cancellation maintain correct inventory.
- Booking cannot succeed against an event that becomes unavailable through deletion or another conflicting operation.

Use a controllable clock or appropriate deterministic fixtures for time-based business rules. Avoid flaky sleep-based tests.

Aim for high meaningful coverage, preferably at least 85% for core business logic where practical. Coverage is a quality target, not a reason to write meaningless tests or manipulate exclusions.

Generate real test results and coverage reports under the reports directory.

Playwright is deliberately excluded from this backend phase. It will be added after frontend implementation.

## 14. Docker and Local Development

Docker is mandatory for this project even though it is not explicitly required by Incubyte.

Create:

- A production-oriented multi-stage backend Dockerfile.
- Docker Compose configuration.
- PostgreSQL service.
- Backend API service.
- Persistent PostgreSQL volume.
- Database health check.
- Backend health check.
- Environment configuration.
- Safe and reproducible migration workflow.
- A suitable test database configuration.

Use a non-root application user in the production container where practical.

Use pinned compatible major versions for base images.

Ensure the application does not start accepting requests before its required database initialization is ready.

Implement:

```text
GET /api/health
```

The health endpoint should provide safe application health information and appropriate database readiness information without exposing secrets.

Verify that a developer can start the backend and PostgreSQL using:

```bash
docker compose up --build
```

Provide clear instructions for migrations, seed data, tests and shutdown.

Do not delete existing Docker volumes or unrelated containers.

If Docker is unavailable, investigate safe installation or setup options. If administrative permission is required, report the exact blocker rather than claiming Docker verification succeeded.

## 15. CI/CD Foundation

Create a GitHub Actions workflow for the backend.

The workflow must automatically execute on relevant pushes and pull requests.

Include:

- Node.js environment setup.
- Deterministic dependency installation using npm ci.
- PostgreSQL service container.
- Prisma client generation.
- Database migration verification.
- Linting.
- Type checking.
- Unit tests.
- Integration and concurrency tests.
- Coverage generation.
- Production build.
- Test report artifacts.

Ensure CI fails when required checks fail.

Prepare the backend for later cloud deployment using environment-based configuration, Docker and health checks.

Do not create a fake deployment or claim a pipeline has run remotely unless it actually has.

Actual full-stack deployment and continuous deployment configuration will be completed after the frontend is ready.

## 16. Git and AI Co-authorship — Mandatory

Follow Incubyte's AI usage policy exactly.

Make frequent and meaningful commits that represent actual development progress.

Example:

```text
chore: initialize NestJS project and test infrastructure
test: reject ticket quantities exceeding available seats
feat: enforce atomic ticket booking
refactor: extract booking validation rules
test: prevent duplicate cancellation under concurrent requests
feat: implement transaction-safe cancellation
```

For every AI-assisted commit, include an accurate co-author trailer.

Example:

```text
test: reject booking when requested tickets exceed availability

Used Claude Code to draft the failing business rule test.


Co-authored-by: Claude <AI@users.noreply.github.com>
```

Where ChatGPT materially contributed to the planning or content of a commit, acknowledge ChatGPT as well.

Do not attribute manual work that I did not actually perform.

Do not backdate commits, rewrite history to manufacture TDD, squash away meaningful TDD evidence or claim that AI-generated work was manually written.

Use the existing legitimate Git identity. Do not invent a human author identity.

Keep the repository local until publication is explicitly authorized.

## 17. AI Conversation History — Critical Submission Requirement

Create the root prompts directory.

Preserve every AI session used for this assessment, including:

- ChatGPT planning sessions.
- Claude Code implementation sessions.
- Any additional AI-assisted debugging or review sessions.

Preserve the history exactly as the AI tool exports or saves it.

Do not summarize, rewrite, truncate, edit or convert conversation histories.

Only redact credentials, personal information and local file paths as permitted by the assessment.

Inspect whether Claude Code provides a native session transcript or export mechanism and preserve the relevant assessment sessions using that mechanism.

If native export is unavailable, follow the assessment's fallback requirement of preserving the complete conversation and identifying the tool.

Do not copy unrelated conversations into this repository.

Clearly identify any history that I must export separately, including this initial ChatGPT conversation.

Never fabricate missing conversation records or claim that all AI histories are preserved unless verified.

The original assessment explicitly states that incomplete or edited AI histories may lead to rejection.

## 18. Documentation

Create and maintain a professional README.md containing:

- Project overview.
- Problem statement.
- Technology stack.
- Architecture overview.
- Folder structure.
- Database design.
- Local setup instructions.
- Docker setup instructions.
- Environment variables.
- Migration and seed instructions.
- API endpoint overview.
- Swagger documentation location.
- Authentication and role behavior.
- Test execution instructions.
- Actual backend test results.
- Coverage report instructions.
- CI workflow details.
- Important engineering decisions.
- Known limitations.
- Assumptions and business rule clarifications.

Include the mandatory section with the exact heading:

## My AI Usage

Document accurately:

- Which AI tools were used.
- How each tool contributed.
- How AI assisted requirements analysis, architecture, implementation, tests and debugging.
- How generated code was verified.
- Benefits and limitations of using AI.
- Any parts that still require human review.

Do not invent personal reflections or claim that I reviewed code that I have not reviewed. Clearly identify reflection and review items that I must personally complete before submission.

Create concise engineering documentation explaining:

- Why NestJS was selected.
- Why PostgreSQL and Prisma were selected.
- How booking concurrency is handled.
- Why transactions are necessary.
- How cancellation prevents double restoration.
- How booking price history is preserved.
- How authorization prevents privilege escalation.
- How event deletion preserves booking integrity.
- Why unnecessary infrastructure was avoided.

Include placeholders for frontend screenshots and deployment URL, clearly marked as pending the next phase.

## 19. Implementation Sequence

Execute the backend in the following order:

1. Environment inspection and repository initialization.
2. Project scaffolding and test infrastructure.
3. PostgreSQL schema, migrations and Docker foundation.
4. Authentication and authorization using TDD.
5. Event creation and management using TDD.
6. Search and filtering using TDD.
7. Ticket booking engine using TDD.
8. Transaction-safe cancellation using TDD.
9. Seat availability management using TDD.
10. Database concurrency verification.
11. Swagger and centralized error handling.
12. Security and code quality review.
13. Docker startup and fresh-database verification.
14. GitHub Actions configuration.
15. Final backend regression testing.
16. Documentation and AI history preservation.

Proceed autonomously through these steps.

Do not stop after preparing a plan or generating a scaffold.

## 20. Final Backend Verification

Before declaring the backend complete, verify every required API against the original assessment.

Run:

- Dependency installation verification.
- TypeScript compilation.
- ESLint.
- Formatting verification.
- Unit tests.
- Integration tests.
- Concurrency tests.
- Coverage generation.
- Prisma schema validation.
- Fresh database migration.
- Seed execution.
- Production build.
- Docker build.
- Docker Compose startup.
- Health endpoint verification.
- Authentication and authorization smoke tests.
- Complete event and booking lifecycle smoke tests.

Perform a final code review for:

- Missing requirements.
- Race conditions.
- Overbooking.
- Duplicate seat restoration.
- Incorrect price calculations.
- Authorization bypasses.
- Sensitive data exposure.
- Insecure credential handling.
- Database integrity problems.
- Dead code.
- Unnecessary dependencies.
- Inconsistent API contracts.
- Incomplete tests.
- Missing AI co-author trailers.
- Incomplete documentation.

Fix discovered issues and rerun relevant checks.

Do not hide failing tests, skip mandatory checks or claim success for unexecuted commands.

## 21. Backend Completion Report

At the end, provide a concise, evidence-based report containing:

- Backend implementation status.
- All 10 required API endpoints and their verification status.
- Business rules implementation status.
- Unit test count and actual results.
- Integration test count and actual results.
- Concurrency test count and actual results.
- Actual coverage percentages.
- Build, lint and type-check results.
- Database migration status.
- Docker startup status.
- Swagger URL.
- Backend API URL.
- Development login instructions.
- CI configuration status.
- Git branch and commit summary.
- AI co-authorship verification.
- AI transcript preservation status.
- Important architectural decisions.
- Remaining limitations or blockers.
- Frontend integration readiness.

Provide frontend developers with a concise API contract document including endpoints, request bodies, response schemas, authentication and error handling.

Distinguish clearly between implemented, executed, verified, failed and pending work.

The backend phase is complete only when all mandatory backend requirements are implemented and verified, or any unavoidable blockers are explicitly reported.

## 22. Final Instructions

Quality over unnecessary feature count.

Do not add payment gateways, QR tickets, email notifications, seat maps, microservices or other unrelated features.

Do not implement frontend screens or Playwright during this phase.

Do not copy existing repositories or plagiarize code.

Do not fabricate evidence, test reports, AI histories or Git commits.

Build maintainable software that a candidate can genuinely understand and explain during Incubyte's technical and craft interviews.

Keep the one-day overall delivery constraint in mind. Prioritize mandatory functionality, genuine TDD, transactional correctness, security and reliable execution before optional improvements.

Start by reading the supplied assessment and inspecting the local environment. Then execute the complete backend implementation autonomously.
</pasted_content id="c761">
