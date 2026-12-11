# Incubyte Assessment — Phase 2: Complete Production-Quality Frontend Implementation

## 1. Role and Objective

Act as a senior frontend architect, React engineer, UI/UX designer, accessibility specialist and software craftsperson.

I am completing Incubyte's TDD Kata: Event Ticket Booking System assessment.

The original assessment and pre-placement FAQ are provided alongside this prompt. Read both carefully and treat them as the primary source of truth.

The backend is already implemented using NestJS, TypeScript, PostgreSQL and Prisma, with Docker, Nginx, automated tests, transactional booking logic and CI infrastructure.

My objective is to deliver a submission competitive with the strongest candidates, demonstrating genuine frontend engineering expertise, thoughtful product design, maintainability, performance and software craftsmanship.

I do not want a generic, visually repetitive, vibe-coded or obviously AI-generated application.

Build a real, functional, production-quality event-booking product that a senior frontend engineer would be comfortable maintaining.

## 2. Autonomous Execution

Take ownership of the entire frontend implementation.

You must:

- Inspect the existing repository and backend.
- Read the existing API contract and Swagger documentation.
- Install all required frontend dependencies.
- Scaffold and configure the frontend.
- Establish the design system.
- Implement every required screen and workflow.
- Integrate the actual backend APIs.
- Implement field-level validation alongside each form.
- Write meaningful frontend tests.
- Optimize application performance.
- Verify functionality in a real browser.
- Containerize the frontend.
- Integrate it with the existing Docker and Nginx infrastructure.
- Configure frontend CI checks.
- Fix discovered issues.
- Make genuine incremental Git commits.

Execute the work yourself. Do not merely provide code snippets, installation commands or implementation instructions for me to execute.

Only request intervention if genuinely blocked by operating-system permissions or external authentication.

Do not stop after generating a scaffold, static screens or a development plan.

## 3. Existing Backend

Preserve the existing backend implementation, architecture, API contracts, Docker infrastructure and Git history.

The previous backend verification reported:

- 11 mandatory API endpoints.
- Two additional authentication and health endpoints.
- 207 passing automated tests.
- 47 successful API smoke checks through Nginx.
- PostgreSQL persistence and migration verification.
- Transaction-safe booking and cancellation.
- Dockerized NestJS, PostgreSQL and Nginx.

Inspect the current repository to confirm the actual latest status rather than assuming these numbers remain unchanged.

Read:

- docs/API_CONTRACT.md
- README.md
- Backend controllers and DTOs where needed.
- Swagger documentation.
- Existing Docker Compose configuration.
- Existing Nginx configuration.
- Existing GitHub Actions workflows.

Previous API address:

http://localhost:8088/api

Verify the actual running address before integration.

Do not rewrite working backend functionality.

If frontend integration exposes a genuine backend defect or contract limitation, investigate it, explain why a change is necessary, implement the smallest correct fix using TDD and rerun the relevant backend regression tests.

## 4. Mandatory Technology Stack

Use:

- React with TypeScript strict mode.
- Vite.
- Semantic HTML5.
- CSS3.
- Tailwind CSS.
- shadcn/ui.
- React Router.
- TanStack Query.
- Zustand, only where shared client state genuinely requires it.
- React Hook Form.
- Zod.
- Axios.
- Lucide React.
- Sonner.
- Vitest.
- React Testing Library.
- ESLint.
- Prettier.
- npm.
- Docker.
- Nginx.
- GitHub Actions.

Choose stable, compatible package versions and commit the lockfile.

Do not introduce Next.js, Redux, a second CSS framework or additional UI libraries without a compelling technical reason.

Do not use paid UI templates or copy an existing application.

## 5. Repository and Frontend Architecture

Create the frontend inside the existing monorepo under frontend/.

Do not create another Git repository or disturb the existing backend history.

Use a scalable feature-based frontend architecture with clear boundaries.

Suggested structure:

```text
frontend/
├── public/
├── src/
│   ├── app/
│   │   ├── providers/
│   │   └── router/
│   ├── assets/
│   ├── components/
│   │   ├── ui/
│   │   ├── shared/
│   │   └── layout/
│   ├── features/
│   │   ├── auth/
│   │   ├── events/
│   │   ├── bookings/
│   │   └── admin/
│   ├── hooks/
│   ├── lib/
│   │   ├── api/
│   │   ├── query/
│   │   └── validation/
│   ├── stores/
│   ├── types/
│   ├── utils/
│   ├── styles/
│   ├── test/
│   └── main.tsx
├── Dockerfile
├── .dockerignore
├── .env.example
├── package.json
└── vite.config.ts
```

Adapt this structure when a simpler organization is more appropriate.

Within each feature, organize components, pages, hooks, API functions, schemas and types according to genuine responsibilities.

Follow:

- SOLID principles where applicable.
- Separation of concerns.
- Component composition.
- Single responsibility.
- DRY and KISS principles.
- Feature encapsulation.
- Consistent naming conventions.
- Type safety.
- Explicit dependency boundaries.
- Reusable, testable business logic.

Avoid giant page components, excessive prop drilling, duplicated API logic, circular dependencies, unnecessary abstractions and indiscriminate global state.

Do not use `any`, unsafe type assertions or disabled lint rules to hide implementation problems.

## 6. Product Identity and Design Direction

Product name: VenuePass.

Design direction: premium editorial event discovery and ticket booking platform.

Use the following real-world products as conceptual references:

- BookMyShow: event discovery and ticket availability.
- Eventbrite: search, filters and booking workflows.
- Airbnb: browsing experience, visual hierarchy and responsive layouts.
- Linear: consistent typography, spacing and admin interface discipline.

These are conceptual references only. Do not copy their branding, assets, layouts or source code.

Create an original product identity.

### Design System

Use this palette consistently:

- Deep forest: #142D2A.
- Primary green: #167D69.
- Warm ivory background: #F6F5F0.
- Surface white: #FFFFFF.
- Muted amber accent: #D97735.
- Accessible neutral text and border colors.
- Consistent semantic colors for success, error, warning and informational states.

Use accessible foreground and background combinations. Adjust colors where necessary to meet WCAG AA contrast requirements.

Typography:

- Use a clean professional sans-serif family such as Inter or Manrope.
- Establish a deliberate typographic hierarchy.
- Use editorial-style headings for event discovery.
- Use consistent font weights and sizes.

Create centralized design tokens for:

- Colors.
- Typography.
- Spacing.
- Border radius.
- Shadows.
- Container widths.
- Responsive breakpoints.
- Interaction states.
- Motion.

Maintain consistency throughout authentication, customer screens and admin screens.

Customize shadcn/ui components to match the VenuePass identity. Do not leave the application looking like an unmodified shadcn template.

### Strict Visual Restrictions

Do not use:

- Generic purple-blue AI gradients.
- Excessive glassmorphism.
- Excessive rounded cards.
- Random decorative blobs.
- Unnecessary glowing effects.
- Large empty hero sections that hide useful content.
- Fake analytics.
- Fake customer reviews.
- Fake urgency messages.
- Unnecessary badges on every element.
- Emoji as a replacement for professional icons.
- Repetitive dashboard layouts.
- Excessive animations.
- Inconsistent spacing.
- Placeholder content presented as real information.
- Generic AI-generated marketing copy.

The interface must feel intentionally designed, not assembled from disconnected components.

## 7. Navigation and Application Layout

Create a consistent responsive application shell.

Customer navigation:

- VenuePass branding.
- Discover Events.
- My Bookings.
- Account/profile menu.
- Logout.

Admin navigation:

- Event Management.
- Create Event.
- Appropriate account controls.
- Access to customer functionality only if supported by the backend authorization policy.

Use responsive mobile navigation.

Provide clear active-route indicators and meaningful page titles.

Use breadcrumbs only where they genuinely improve navigation.

Implement accessible loading states during authentication restoration and route transitions.

Avoid displaying incorrect navigation or protected content while authentication is being resolved.

## 8. Authentication Screens

Implement professional login and registration screens.

### Login

Fields:

- Email address.
- Password.

Features:

- Email format validation.
- Required-field validation.
- Password visibility toggle.
- Loading state.
- Inline validation messages.
- Invalid credential handling.
- Rate-limit error handling.
- Accessible form labels.
- Keyboard-friendly submission.
- Redirect after successful authentication.
- Link to registration.

### Registration

Fields must match the actual backend contract.

Include:

- Name.
- Email.
- Password.
- Confirm password as a frontend-only field.

Implement:

- Required-field validation.
- Email validation.
- Password rules matching the backend.
- Password confirmation validation.
- Duplicate email error handling.
- Password visibility toggle.
- Clear submission feedback.

Never expose an administrator role selector in public registration.

### Authentication Architecture

Implement:

- Centralized authentication state.
- Secure and documented JWT handling.
- Authentication restoration after refresh.
- Current-user retrieval using /api/auth/me.
- Protected routes.
- Role-based route guards.
- Session-expiration handling.
- Safe logout.
- Prevention of redirect loops.
- Clearing user-specific cached data on logout or account changes.

Prefer in-memory token storage where practical. If persistent browser storage is needed to support the existing backend contract and refresh behavior, explicitly document the security trade-off.

Do not invent refresh-token functionality or change the backend authentication architecture unnecessarily.

Frontend role checks improve user experience but must never be treated as the security boundary. Backend authorization remains authoritative.

## 9. Event Discovery Homepage

Build a polished customer-facing event discovery experience.

Include:

- A concise introduction.
- Prominent search.
- Category navigation.
- Search and filter controls.
- Upcoming event results.
- Responsive event-card layout.
- Useful loading and empty states.

Event cards must display actual backend data:

- Event name.
- Category.
- Venue.
- Date and time.
- Ticket price.
- Seat availability.
- Booking action.

Use tasteful and consistent event imagery.

If the backend does not provide image URLs, use legally reusable, locally stored category-based images or original visual placeholders.

Do not add an image-upload backend feature merely for visual appearance.

Avoid external image dependencies that make the application unreliable. Record asset attribution where applicable.

Display sold-out events appropriately.

Disable booking when an event is sold out or has started.

Do not rely exclusively on stale frontend availability. The backend is the final authority.

Do not invent reviews, popularity scores, discounts or event statistics that the backend does not provide.

## 10. Search and Filtering

Implement every mandatory search filter:

- Event name.
- Venue.
- Category.
- Start date.
- End date.
- Minimum price.
- Maximum price.

Integrate the actual /api/events/search endpoint.

Features:

- Debounced text search.
- Independent and combined filters.
- URL-based search parameters where appropriate.
- Clear active-filter indicators.
- Clear-all filters action.
- Search results count where available.
- Responsive filter presentation.
- Empty-result handling.
- Valid date-range validation.
- Valid price-range validation.
- Non-negative price validation.
- Prevention of stale network responses.
- Request cancellation using supported AbortSignal handling.
- Stable TanStack Query keys.

Do not fetch all events and perform mandatory server-side search exclusively in the browser.

Preserve filters when navigating between relevant screens.

Do not silently introduce unsupported pagination or sorting parameters. Follow the actual backend contract.

## 11. Ticket Booking Experience

Create a professional, accessible booking dialog or dedicated booking view.

Display:

- Event information.
- Venue.
- Event date and time.
- Available seats.
- Ticket unit price.
- Ticket quantity selector.
- Calculated total price.
- Confirmation action.

Ticket quantity validation:

- Required.
- Whole number.
- Minimum one.
- Maximum currently available seats.
- Reject zero, negatives, decimals and invalid characters.
- Do not allow submission for sold-out or started events.

Calculate monetary totals using precise decimal arithmetic or integer minor units consistent with the backend.

The backend returns decimal amounts as strings. Never introduce floating-point pricing errors.

Do not send client-calculated prices as authoritative booking data.

During booking:

- Prevent duplicate submissions.
- Show a meaningful loading state.
- Handle insufficient availability.
- Handle event-started and sold-out errors.
- Handle validation errors.
- Handle authentication expiration.
- Handle temporary service unavailability.
- Preserve the user's input when recovery is possible.

After successful booking:

- Display genuine booking confirmation.
- Show booking details and total price returned by the backend.
- Refresh event availability.
- Invalidate relevant booking queries.
- Provide navigation to My Bookings.

Never optimistically confirm a ticket before the backend transaction succeeds.

Do not automatically retry booking mutations after ambiguous network failures, because the booking may already have succeeded.

Instead, refresh booking history and availability and provide clear recovery guidance.

Do not add fake payment functionality.

## 12. My Bookings

Implement a complete booking history page using GET /api/bookings/me.

Display:

- Event name and category.
- Venue.
- Event date and time.
- Number of tickets.
- Original ticket unit price.
- Original total booking price.
- Booking timestamp.
- Booking reference.
- Confirmed or cancelled status.

Use a consistent, ticket-inspired visual layout without excessive decorative styling.

Provide useful filtering between confirmed and cancelled bookings where practical.

Show a Cancel action only when the backend indicates cancellation eligibility.

Implement an accessible confirmation dialog.

On cancellation:

- Prevent duplicate requests.
- Show an appropriate pending state.
- Handle unauthorized cancellation.
- Handle already-cancelled bookings.
- Handle events that have started.
- Handle server errors.
- Update booking status only after backend confirmation.
- Refresh event availability and affected cached data.

Never fabricate QR codes, ticket-download functionality or payment receipts.

Include a useful empty state that guides users back to event discovery.

## 13. Admin Event Management

Create a separate, professional admin workspace.

The admin interface must be functional and operationally efficient, not a generic dashboard containing fake charts.

Include:

- Event listing.
- Search and filtering.
- Event creation.
- Event editing.
- Event deletion.
- Add-seats functionality.
- Event availability.
- Clear event-status indicators.

Use an accessible data table on desktop and an appropriate responsive presentation on mobile.

Display:

- Event code.
- Event name.
- Category.
- Venue.
- Date and time.
- Ticket price.
- Available seats.
- Relevant actions.

Respect the existing backend's event-listing capabilities. Do not invent unsupported administrative endpoints or display fabricated historical data.

If the backend exposes only upcoming events, explicitly handle that limitation and investigate whether any mandatory admin workflow is affected.

### Create Event

Create a professional, logically grouped form with:

- Event code.
- Event name.
- Venue.
- Category.
- Event date and time.
- Ticket price.
- Initial available seats.

Implement every applicable validation immediately while building the fields.

### Edit Event

- Prepopulate existing event information.
- Validate every editable field.
- Handle duplicate event codes.
- Respect the backend's restrictions on started events.
- Do not allow seat availability to be overwritten through the general edit form if the backend prohibits it.
- Preserve booking-price history.

### Add Seats

- Display current availability.
- Accept a positive whole-number seat quantity.
- Display projected availability as a preview.
- Reject invalid values.
- Confirm success only from the backend response.
- Refresh event queries after success.

### Delete Event

- Require explicit confirmation.
- Identify the event being deleted.
- Clearly explain backend deletion restrictions.
- Handle events with confirmed bookings.
- Do not remove event rows optimistically when deletion can be rejected.
- Refresh the list after confirmed deletion.

## 14. Comprehensive Form Validation

Field-level validation is mandatory throughout implementation.

Use React Hook Form and Zod with reusable validation schemas.

Do not create a form first and postpone validation.

Implement validation alongside every field.

Requirements:

- Required values.
- Appropriate minimum and maximum lengths.
- Valid email format.
- Valid password rules.
- Valid event codes.
- Valid category values.
- Valid numeric values.
- Whole-number ticket and seat quantities.
- Accurate monetary precision.
- Valid dates and times.
- Valid date ranges.
- Valid price ranges.
- Rejection of whitespace-only values.
- Cross-field validation.

Use the actual backend constraints as the source of truth.

Do not introduce arbitrary frontend restrictions that reject valid backend requests.

Display errors near the relevant fields.

Map backend validation errors to individual fields where possible.

Support form-level errors when field-level mapping is not appropriate.

Use appropriate HTML input attributes, accessibility relationships and input modes.

Prevent multiple submissions while requests are pending.

Provide clear labels and messages. Do not rely on placeholders as labels.

Handle local date and time input correctly and convert to the backend's expected timestamp format.

## 15. Advanced React Engineering

Demonstrate practical understanding of React from foundational to advanced concepts.

Implement the following where technically justified:

### Component Fundamentals

- Functional components.
- Props and composition.
- Local state.
- Derived state.
- Conditional rendering.
- Stable list keys.
- Controlled and uncontrolled input patterns where appropriate.
- Proper state ownership.
- Reusable presentational and feature components.

### Hooks

Use appropriately:

- useState.
- useEffect.
- useRef.
- useMemo.
- useCallback.
- useReducer where complex local transitions justify it.
- useContext for stable application-level dependencies where appropriate.
- useId for accessible relationships where needed.
- Custom hooks.

Do not use effects to calculate values that can be derived directly during rendering.

Avoid unnecessary state synchronization, excessive effects and infinite rendering loops.

Provide correct effect cleanup and dependency handling.

### Advanced Rendering

Implement:

- React.lazy for appropriate route-level code splitting.
- Suspense boundaries for lazy-loaded content.
- Meaningful fallback UI.
- Error boundaries around appropriate application and route boundaries.
- useTransition or useDeferredValue for genuinely expensive non-urgent rendering.
- Memoized components where profiling identifies meaningful repeated rendering.
- Component-level lazy loading for genuinely heavy optional functionality.

Do not add advanced APIs merely to demonstrate syntax.

Do not unnecessarily lazy-load small components or delay critical content.

### State Management

Separate:

- Local UI state.
- Shared client state.
- Authentication state.
- Server state.
- URL-based search/filter state.

Use TanStack Query for server state.

Use Zustand only for shared client state that benefits from it.

Avoid duplicating backend data into Zustand or Context.

### Component Quality

- Avoid deeply nested conditional expressions.
- Keep rendering predictable.
- Prevent unstable dependencies.
- Avoid unnecessary context updates.
- Avoid giant components.
- Keep business calculations testable.
- Ensure component reuse without excessive generalization.

Create concise technical notes explaining where advanced React concepts were used and why.

Do not claim to have implemented a concept unless it actually exists in the code.

## 16. API Integration Architecture

Create a centralized, typed API client using Axios.

Implement:

- Environment-based API configuration.
- Authentication header attachment.
- Consistent request configuration.
- Typed request and response contracts.
- Centralized error normalization.
- Safe handling of 401, 403, 404, 409, 429 and 503 responses.
- Request cancellation where supported.
- Sensible timeouts.
- Authentication-expiration handling.
- Protection against redirect loops.
- Consistent query-key factories.

Use actual error codes and response structures from docs/API_CONTRACT.md.

Never invent API endpoints, fields or response properties.

Do not scatter direct Axios requests across visual components.

Create feature-level API functions and query hooks.

Use relative /api URLs in production where possible.

Configure the Vite development proxy to communicate with the running backend through Nginx.

Do not hardcode localhost API addresses into the production bundle.

## 17. TanStack Query and Data Consistency

Implement:

- Query caching.
- Stable query keys.
- Appropriate stale times.
- Appropriate garbage-collection times.
- Query cancellation.
- Background refetching where useful.
- Request deduplication.
- Mutation handling.
- Targeted query invalidation.
- Prefetching when useful.
- Conditional query execution.
- Reliable loading and fetching states.
- Safe retry policies.

After booking, cancellation, event updates, deletion and seat addition, refresh every affected data view.

Do not use stale seat availability as a guarantee of successful booking.

Optimistic updates must be used only for operations where they are safe, reversible and genuinely improve the experience.

Do not optimistically confirm booking, cancellation or destructive actions.

Avoid repeated polling without a clear benefit.

Do not add WebSockets or SignalR unless explicitly required by a future scope change.

## 18. Performance Optimization

Treat performance as measurable engineering work.

Implement and verify:

- Route-level code splitting.
- Lazy loading of below-the-fold images.
- Explicit image dimensions or aspect ratios to prevent layout shifts.
- Optimized image formats where appropriate.
- Minimal initial JavaScript bundle.
- Tree-shaking-friendly imports.
- Debounced search.
- Efficient query caching.
- Stable component rendering.
- Memoization where measured or clearly justified.
- Avoidance of unnecessary network requests.
- Efficient asset loading.
- Responsive layouts without expensive rendering loops.

Use browser developer tools, React profiling and production build output to identify meaningful bottlenecks.

Verify production bundle sizes.

Run Lighthouse or equivalent performance and accessibility checks if tooling is available.

Report actual measured results and testing conditions.

Do not manufacture performance scores or claim optimization improvements that were not measured.

Avoid excessive animation, unnecessary packages and complex state-management patterns that increase bundle size.

## 19. Loading, Error and Empty States

Every network-dependent screen must handle:

- Initial loading.
- Background refreshing.
- Successful results.
- Empty results.
- Validation errors.
- Network errors.
- Authentication expiration.
- Permission errors.
- Resource-not-found errors.
- Temporary service unavailability.

Use skeletons matching the actual final content layout.

Avoid fullscreen loading spinners for small component updates.

Keep existing data visible during safe background refreshes.

Provide useful retry actions for failed reads.

Prevent duplicate notifications.

Use inline errors for form validation and contextual messages for recoverable failures.

Use toast notifications for appropriate action-level feedback.

Add a professional not-found page and a recoverable unexpected-error screen.

## 20. Responsive Design and Accessibility

Support:

- Mobile phones.
- Tablets.
- Laptops.
- Desktop monitors.

Verify representative viewport sizes including 360px, 390px, 768px, 1024px and 1440px.

Ensure:

- No unintended horizontal overflow.
- Responsive navigation.
- Usable filters on mobile.
- Responsive cards and tables.
- Appropriately sized touch targets.
- Usable forms and dialogs.
- Consistent spacing.
- Readable typography.
- Accessible color contrast.
- Visible keyboard focus.
- Semantic HTML.
- Logical heading hierarchy.
- Accessible dialogs and menus.
- Focus management and restoration.
- Keyboard navigation.
- Accessible form error messages.
- Screen-reader announcements where appropriate.
- Reduced-motion support.

Target WCAG 2.2 AA practices where applicable.

Do not claim formal accessibility compliance without sufficient verification.

## 21. Frontend Security

Implement and verify:

- Protected routes.
- Role-aware UI.
- Safe authentication state.
- Secure handling of sensitive information.
- No secrets in frontend environment variables.
- No passwords or tokens in console logs.
- Safe rendering of backend-provided text.
- No unsafe HTML injection.
- Correct logout behavior.
- Prevention of cross-account cached-data exposure.
- Safe redirect handling.
- Appropriate dependency security checks.

Remember that Vite frontend environment variables are public.

Do not weaken backend security or existing Nginx security headers to make integration work.

Verify Swagger and frontend browser compatibility with the existing security policies.

## 22. Frontend Testing and Genuine TDD

Incubyte explicitly values test-driven development.

Use Vitest and React Testing Library.

Write meaningful tests before implementing important frontend behavior whenever practical.

Follow genuine Red-Green-Refactor development:

1. Write the failing test.
2. Execute it and verify the expected failure.
3. Commit the test.
4. Implement the behavior.
5. Execute the test and verify success.
6. Commit the implementation.
7. Refactor when justified and rerun tests.

Never fabricate TDD history.

Focus tests on user-observable behavior rather than internal implementation details.

Cover:

Authentication:
- Invalid email validation.
- Missing required fields.
- Password confirmation.
- Login and registration errors.
- Protected routes.
- Role-based navigation.
- Logout and session expiration.

Event discovery:
- Rendering real API-shaped event data.
- Loading states.
- Empty results.
- Search and filter behavior.
- Sold-out and past-event restrictions.

Booking:
- Ticket quantity validation.
- Accurate total calculation.
- Prevention of duplicate submission.
- Successful booking feedback.
- Insufficient-seat errors.
- Relevant cache invalidation.

My Bookings:
- Confirmed and cancelled states.
- Cancellation eligibility.
- Cancellation confirmation.
- Successful cancellation.
- Error handling.

Admin:
- Event creation and editing validation.
- Duplicate event-code errors.
- Add-seats validation.
- Deletion confirmation and rejection handling.
- Role-based access.

Use controlled API mocks in isolated frontend tests when appropriate. The running application must use the real backend.

Do not implement the comprehensive Playwright E2E suite during this phase.

That will be handled in the next phase after frontend implementation is complete.

However, manually verify the actual application in a real browser now. Use available browser inspection tools and confirm that the frontend communicates with the real backend.

Generate genuine frontend test results.

## 23. Docker and Nginx Integration

The frontend must be fully Dockerized.

Use the existing official Docker Desktop environment and Docker Compose configuration.

Create a production-oriented multi-stage frontend Dockerfile.

Requirements:

- Deterministic npm ci installation.
- TypeScript and Vite production build.
- Minimal production runtime.
- Appropriate .dockerignore.
- Production environment configuration.
- Container health check.
- Efficient static asset delivery.

Integrate frontend hosting into the existing Nginx infrastructure.

Choose the simplest justified topology. Prefer one public Nginx entry point serving the React production build and reverse-proxying backend requests, rather than introducing redundant reverse proxies.

Configure:

- SPA route fallback.
- /api reverse proxy.
- Correct Swagger routing.
- Static asset caching.
- Appropriate cache behavior for index.html.
- Existing security headers.
- Correct MIME types.
- Request and response handling.
- Frontend health verification.

Do not break the existing backend routing or health checks.

The final full-stack application should start through:

docker compose up --build

Actually build and run the complete stack.

Verify:

- React frontend is accessible.
- NestJS backend is accessible through Nginx.
- PostgreSQL is healthy.
- Client-side routes survive browser refreshes.
- Authentication works through the proxy.
- All mandatory customer and admin operations work.
- No avoidable CORS issues.
- No mixed-origin production configuration problems.

Do not expose PostgreSQL or backend containers publicly unnecessarily.

Cloud deployment and HTTPS domain provisioning will happen separately.

## 24. Frontend CI Foundation

Extend the existing GitHub Actions configuration appropriately.

Include:

- npm ci.
- ESLint.
- Formatting verification.
- TypeScript type checking.
- Frontend automated tests.
- Coverage reporting where meaningful.
- Production build.
- Frontend Docker image build.
- Full-stack Docker Compose validation.

Preserve existing backend CI checks.

Use appropriate path-based triggering where practical.

Ensure required checks fail when an actual error occurs.

Run equivalent checks locally.

Do not claim remote GitHub Actions execution unless the workflow actually runs on GitHub.

Do not push or publish the repository without authorization.

## 25. Git and AI Compliance

Preserve the existing repository and all previous backend commits.

Create meaningful incremental frontend commits.

Example:

- chore(frontend): initialize React and TypeScript architecture
- feat(frontend): establish VenuePass design system
- test(auth): verify registration field validation
- feat(auth): implement registration and authentication flow
- test(events): verify unavailable event booking behavior
- feat(events): implement responsive event discovery
- test(bookings): validate ticket quantities
- feat(bookings): integrate ticket booking workflow
- feat(admin): implement event management
- perf(frontend): optimize route loading and event imagery
- feat(infra): integrate frontend with Docker and Nginx

Every AI-assisted commit must include the mandatory co-author trailer:

Co-authored-by: Claude <AI@users.noreply.github.com>

Credit ChatGPT where its planning or design contributions materially informed the changes.

Do not falsely attribute manual implementation or review to me.

Preserve the complete Claude Code session history using the native export or saved format.

Do not summarize, edit, truncate or convert the history beyond the redactions explicitly permitted by the assessment.

Keep the repository local until publication is authorized.

## 26. Implementation Sequence

Execute in this order:

1. Inspect the backend, API contract and existing Docker environment.
2. Scaffold the frontend and configure dependencies.
3. Establish the architecture and VenuePass design system.
4. Implement application shell and routing.
5. Implement authentication and field validation.
6. Implement event discovery.
7. Implement search and filters.
8. Implement ticket booking.
9. Implement My Bookings and cancellation.
10. Implement admin event management.
11. Complete loading, error and empty states.
12. Verify responsive design and accessibility.
13. Review React architecture and rendering performance.
14. Complete frontend regression tests.
15. Integrate Docker and Nginx.
16. Configure frontend CI.
17. Verify actual full-stack functionality.
18. Fix discovered defects.
19. Commit all implementation changes.

Do not stop after an individual screen or intermediate scaffold.

Prioritize mandatory functionality before optional enhancements.

## 27. Final Verification

Before declaring the frontend complete, verify every original frontend requirement.

Run:

- Dependency installation.
- Linting.
- Formatting verification.
- TypeScript type checking.
- Frontend unit and component tests.
- Production build.
- Dependency security audit.
- Docker image build.
- Full-stack Docker Compose startup.

Verify in a real browser:

- Registration.
- Login.
- Session restoration.
- Logout.
- Event discovery.
- Every required search filter.
- Ticket quantity validation.
- Successful booking.
- Seat availability updates.
- Sold-out restrictions.
- My Bookings.
- Cancellation.
- Seat restoration.
- Admin event creation.
- Admin event editing.
- Admin seat addition.
- Admin deletion.
- Customer rejection from admin operations.
- Mobile and desktop responsiveness.
- Browser refresh on nested routes.
- Loading and failure states.

Inspect the browser console and network requests.

Fix runtime errors, broken links, unexpected failed requests, layout problems, invalid accessibility relationships and React warnings.

If browser tooling is unavailable, report that limitation accurately rather than claiming visual verification was completed.

Do not use mock data to conceal integration defects.

## 28. Scope Restrictions

Do not implement:

- Payment gateways.
- Fake payment processing.
- QR tickets.
- Email notification infrastructure.
- Seat maps.
- Social features.
- AI recommendations.
- Unrequested microservices.
- Redis or RabbitMQ.
- Unnecessary analytics dashboards.
- Public cloud deployment.
- Comprehensive Playwright E2E automation.

Do not spend excessive time polishing README documentation during this phase.

Final README, screenshots, full AI history packaging, Playwright and deployment will be completed separately.

Preserve factual setup information and update the existing technical documentation only where necessary.

## 29. Frontend Completion Report

Provide a concise, evidence-based final report containing:

- Overall frontend implementation status.
- All completed customer screens.
- All completed administrator screens.
- Mandatory assessment requirements verification.
- Field-level validation coverage.
- Actual API integration results.
- React architecture overview.
- Advanced React concepts implemented and their specific usage.
- Performance optimizations and measured results.
- Responsive viewport verification.
- Accessibility verification.
- Frontend test count and actual results.
- Build, lint and type-check results.
- Security audit results.
- Docker and Nginx verification.
- Full-stack application URL.
- CI configuration status.
- Final Git commit summary.
- Remaining blockers or limitations.
- Readiness for comprehensive Playwright testing.

Distinguish clearly between implemented, executed, verified and pending work.

Do not fabricate evidence or claim completion of unexecuted checks.

## 30. Final Quality Standard

The completed frontend must not look like a basic CRUD application, a generic AI-generated template or a collection of disconnected components.

It must demonstrate:

- Original and consistent visual design.
- Real-world product thinking.
- Senior-level React architecture.
- Correct business-rule handling.
- Comprehensive field validation.
- Practical advanced React concepts.
- Maintainability.
- Responsiveness.
- Accessibility.
- Measurable performance.
- Meaningful automated tests.
- Actual backend integration.
- Reliable containerized execution.

I have a limited assessment deadline. Prioritize a complete, polished, reliable product over unnecessary feature expansion.

Start immediately.

Execute the entire frontend implementation autonomously, verify it against the running backend and finish the frontend phase before stopping.isi mein frotend ka folder banan dee aur shuru hojaaaaa
