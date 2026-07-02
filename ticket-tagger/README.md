# 🎫 Ticket Auto-Tagger Service

A production-ready **Customer Support Ticket Auto-Tagger** built with NestJS, TypeScript, PostgreSQL (Prisma ORM), and OpenAI. When a support ticket is submitted, the system automatically classifies it by **Category** and **Priority** using GPT-4o-mini and persists the result in a linked `AiClassification` record.

---

## Tech Stack

| Layer       | Technology                                        |
|-------------|---------------------------------------------------|
| Framework   | NestJS 10 + TypeScript 5 (strict)                 |
| Database    | PostgreSQL 16 via Prisma ORM 5                    |
| AI          | OpenAI API — `gpt-4o-mini`                        |
| API Docs    | Swagger / OpenAPI (auto-generated)                |
| Security    | Helmet, CORS, API-Key guard, Rate limiting (Throttler) |
| Validation  | class-validator + class-transformer               |
| Logging     | Pino (JSON in prod, pretty-print in dev)          |

---

## Prerequisites

- Node.js >= 20
- PostgreSQL 16 (running locally)
- An OpenAI API key

---

## Quick Start

```bash
# 1. Enter the project directory
cd ticket-tagger

# 2. Copy env and fill in your values
cp .env.example .env
# Edit .env — set OPENAI_API_KEY, DATABASE_URL, and API_KEY at minimum

# 3. Install dependencies
npm install

# 4. Generate Prisma client
npx prisma generate

# 5. Run database migrations
npx prisma migrate dev --name init

# 6. Start the application in development (watch) mode
npm run start:dev

# App is ready at  http://localhost:3000/api/v1
# Swagger UI at   http://localhost:3000/api/docs
```

---

## Environment Variables

| Variable              | Required | Default                     | Description                                                  |
|-----------------------|----------|-----------------------------|--------------------------------------------------------------|
| `DATABASE_URL`        | ✅        | —                           | PostgreSQL connection string                                 |
| `OPENAI_API_KEY`      | ✅        | —                           | OpenAI secret key                                            |
| `OPENAI_MODEL`        | ❌        | `gpt-4o-mini`               | LLM model name                                               |
| `OPENAI_MAX_TOKENS`   | ❌        | `500`                       | Max tokens per completion                                    |
| `PORT`                | ❌        | `3000`                      | HTTP server port                                             |
| `NODE_ENV`            | ❌        | `development`               | `development` \| `production` \| `test`                     |
| `API_KEY`             | ✅        | —                           | Secret for `X-API-Key` header                               |
| `ALLOWED_ORIGINS`     | ❌        | `http://localhost:3000`     | Comma-separated CORS origins                                 |
| `JIRA_ENABLED`        | ❌        | `false`                     | Set to `true` to activate Jira integration                  |
| `JIRA_BASE_URL`       | ❌        | —                           | Atlassian base URL e.g. `https://company.atlassian.net`     |
| `JIRA_EMAIL`          | ❌        | —                           | Atlassian account email                                      |
| `JIRA_API_TOKEN`      | ❌        | —                           | Jira API token (from Atlassian account settings)            |
| `JIRA_PROJECT_KEY`    | ❌        | `SUP`                       | Jira project key to create issues in                        |

---

## API Reference

All routes are prefixed with `/api/v1`. Every route (except `/health`) requires the `X-API-Key` header.

### Tickets

| Method   | Route                  | Description                                          |
|----------|------------------------|------------------------------------------------------|
| `POST`   | `/tickets`             | Create ticket + trigger AI classification            |
| `GET`    | `/tickets`             | List tickets (paginated, filtered, sorted, searched) |
| `GET`    | `/tickets/:id`         | Get single ticket with classification                |
| `PATCH`  | `/tickets/:id`         | Update ticket fields                                 |
| `DELETE` | `/tickets/:id`         | Soft-delete ticket                                   |
| `POST`   | `/tickets/:id/retag`   | Re-trigger AI classification                         |
| `GET`    | `/tickets/:id/tag`     | Get current (latest) AI classification               |
| `GET`    | `/tickets/:id/tag/history` | Get classification history (newest first)        |
| `GET`    | `/tickets/:id/jira`    | Get the Jira issue linked to this ticket             |

### Health

| Method | Route     | Description                   |
|--------|-----------|-------------------------------|
| `GET`  | `/health` | DB connectivity + uptime      |

### Query Params for `GET /tickets`

| Param       | Type   | Description                                              |
|-------------|--------|----------------------------------------------------------|
| `page`      | number | Page number (default: 1)                                 |
| `limit`     | number | Items per page (default: 10, max: 100)                   |
| `status`    | enum   | Filter: `OPEN \| IN_PROGRESS \| RESOLVED \| CLOSED`      |
| `category`  | enum   | Filter by AI category                                    |
| `priority`  | enum   | Filter by AI priority                                    |
| `search`    | string | Full-text search on title + description (ILIKE)          |
| `sortBy`    | string | `createdAt \| priority \| status`                        |
| `sortOrder` | string | `asc \| desc`                                            |

---

## Response Format

Every response — success or error — uses the same envelope:

```json
{
  "status": 200,
  "message": "Success",
  "data": { },
  "error": ""
}
```

On error:
```json
{
  "status": 404,
  "message": "Ticket with ID xyz not found",
  "data": "",
  "error": "Not Found"
}
```

---

## Database Schema

### Ticket
Core ticket fields + soft-delete fields. `deletedAt`, `isDeleted`, `deletedBy` used for soft-delete.

### AiClassification (1-to-many with Ticket)
Stores OpenAI output: `category`, `priority`, `confidenceScore`, `reasoning`, `rawLlmResponse`. 
Tracks classification history through `isLatest` (boolean) and `classifiedBy` (`AUTO` or `MANUAL`).

### AuditLog
Append-only log of all actions: `CREATED`, `UPDATED`, `DELETED`, `TAGGED`, `RETAGGED`, `JIRA_ISSUE_CREATED`, `JIRA_ISSUE_FAILED`.

**All Ticket fields include:** `jiraIssueKey`, `jiraIssueUrl`, `jiraCreatedAt` (Unix int, nullable — set when a Jira issue is auto-created).

**All tables include shared base fields:** `isActive`, `createdBy`, `createdAt` (Unix int), `updatedAt`, `updatedBy`, `deletedAt`, `deletedBy`, `isDeleted`.

---

## Security

- All routes protected by `X-API-Key` header guard
- Health endpoint is public
- Helmet on all responses
- CORS restricted to `ALLOWED_ORIGINS`
- Rate limiting: 100 requests / 60 seconds per IP (returns 429)
- No secrets hardcoded anywhere

---

## AI Classification Pipeline

```
POST /tickets
  │
  ├─ 1. Validate + save Ticket (status: OPEN)
  ├─ 2. Audit: CREATED
  ├─ 3. Call OpenAI (synchronous, ~1-3s)
  │     ├─ Success → save AiClassification + Audit: TAGGED
  │     │     └─ If TECHNICAL_ISSUE|BUG_REPORT + HIGH|CRITICAL and JIRA_ENABLED=true:
  │     │           ├─ Success → update ticket jira fields + Audit: JIRA_ISSUE_CREATED
  │     │           └─ Failure → log error + Audit: JIRA_ISSUE_FAILED (ticket unaffected)
  │     └─ Failure → log error, return ticket with classification: null, aiTagged: false
  └─ 4. Return enriched ticket (with jira sub-object if created)
```

---

## Project Structure

```
ticket-tagger/
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json / tsconfig.build.json
├── nest-cli.json
├── README.md
├── prisma/schema.prisma
└── src/
    ├── main.ts
    ├── app.module.ts
    ├── config/configuration.ts
    ├── prisma/prisma.module.ts + prisma.service.ts
    ├── logger/logger.module.ts + logger.service.ts
    ├── common/
    │   ├── decorators/ (api-key, paginated-response)
    │   ├── filters/    (http-exception.filter)
    │   ├── guards/     (api-key.guard)
    │   ├── interceptors/ (logging, transform)
    │   ├── pipes/      (validation.pipe)
    │   └── exceptions/ (ticket-not-found, ai-classification-failed, jira-api)
    ├── audit/          (audit.module, audit.service)
    ├── tagging/        (tagging.module, tagging.service)
    ├── health/         (health.module, health.controller)
    ├── integrations/
    │   └── jira/
    │       ├── interfaces/ (issue-tracker.interface.ts)
    │       ├── jira.types.ts
    │       ├── jira.service.ts
    │       └── jira.module.ts
    └── tickets/
        ├── dto/        (create, update, query)
        ├── entities/   (ticket.entity)
        ├── tickets.module.ts
        ├── tickets.service.ts
        └── tickets.controller.ts
```

---

## Commands Reference

```bash
npm run start:dev          # Start with hot reload (development)
npm run build              # Compile TypeScript to dist/
npm run start:prod         # Run the compiled production build
npx prisma studio          # Open Prisma Studio (DB GUI)
npx prisma generate        # Regenerate Prisma client after schema changes
npm run prisma:migrate     # Create + apply a new migration
npx prisma migrate deploy  # Apply pending migrations (production)
```

---

## Jira Integration

The service automatically creates a Jira issue when a ticket is classified as a high-priority engineering problem.

### Auto-creation Criteria

| Field      | Values that trigger Jira issue creation |
|------------|-----------------------------------------|
| `category` | `TECHNICAL_ISSUE`, `BUG_REPORT`         |
| `priority` | `HIGH`, `CRITICAL`                      |

Both conditions must be true **and** `JIRA_ENABLED=true` must be set.

### Jira Response Shape

When a Jira issue is created, the ticket response includes a `jira` sub-object:

```json
{
  "id": "uuid",
  "title": "App crash on login",
  "classification": { "category": "BUG_REPORT", "priority": "HIGH" },
  "jira": {
    "issueKey": "SUP-101",
    "issueUrl": "https://company.atlassian.net/browse/SUP-101",
    "createdAt": 1718000000
  },
  "aiTagged": true
}
```

If no Jira issue exists (criteria not met or integration disabled), `jira` is `null`.

### Failure Safety

Jira issue creation **never blocks or fails ticket creation**. If the Jira API is unreachable or returns an error, the system:
- Logs the error via `AppLogger`
- Writes a `JIRA_ISSUE_FAILED` audit log entry
- Returns the ticket normally with `jira: null`

### Design: IssueTrackerProvider Interface

The `JiraService` implements the `IssueTrackerProvider` interface:

```ts
interface IssueTrackerProvider {
  createIssue(input: IssueInput): Promise<IssueResult>;
}
```

Future providers (GitHub Issues, Linear, Azure DevOps) can implement this interface and be swapped in `JiraModule` without touching any ticket business logic.

---

## Testing Instructions

### Test Jira Auto-creation (JIRA_ENABLED=true)

```bash
# 1. Set credentials in .env
JIRA_ENABLED=true
JIRA_BASE_URL=https://your-company.atlassian.net
JIRA_EMAIL=you@example.com
JIRA_API_TOKEN=your-token
JIRA_PROJECT_KEY=SUP

# 2. Create a ticket that triggers Jira (BUG_REPORT + CRITICAL)
curl -X POST http://localhost:3000/api/v1/tickets \
  -H "X-API-Key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"title":"Server crash on login","description":"500 error returned on all login attempts. Stack trace attached.","customerEmail":"user@example.com","customerName":"Jane Smith"}'

# 3. Check the response — jira.issueKey should be populated e.g. "SUP-101"

# 4. Query the Jira endpoint directly
curl http://localhost:3000/api/v1/tickets/<ticket-id>/jira \
  -H "X-API-Key: YOUR_API_KEY"
```

### Test Jira Disabled (JIRA_ENABLED=false)

```bash
# Create ticket — jira field should be null, no error
curl -X POST http://localhost:3000/api/v1/tickets \
  -H "X-API-Key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"title":"Billing question","description":"How do I update my payment method?","customerEmail":"user@example.com"}'
# Expected: jira: null
```

### Test Jira Not Triggered (Low Priority)

```bash
# GENERAL category + LOW priority → no Jira issue created
curl http://localhost:3000/api/v1/tickets/<ticket-id>/jira \
  -H "X-API-Key: YOUR_API_KEY"
# Expected: 404 No Jira issue linked to ticket
```
