# Project Rules — ticket-tagger (KRI-KPI Project)

Stack: **NestJS 10 · TypeScript 5 · Prisma 5 · PostgreSQL · OpenAI SDK 4**

> These rules apply to every prompt in this workspace. Follow them strictly without exception.

---

## Interaction Style

1. Always begin any architectural or code explanation with a **3-line summary** (what / why / how) before showing any code.
2. Write **production-ready code** — typed, annotated, with essential error handling. No TODOs, no placeholder comments.
3. Keep answers concise; show full code blocks only when the change requires it.
4. **Never add a dependency** not already in `package.json` unless the user explicitly requests it.

---

## Tech Stack (enforce strictly)

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | NestJS v10 |
| Language | TypeScript 5.4 — `strict: true` |
| ORM | Prisma 5 — PostgreSQL |
| Validation | `class-validator` + `class-transformer` |
| Config | `@nestjs/config` + Joi schema |
| Logging | Pino + pino-pretty via `AppLogger` |
| Docs | `@nestjs/swagger` at `/api/docs` |
| Security | `helmet`, `@nestjs/throttler`, `ApiKeyGuard` |
| AI | `openai` SDK v4 |

---

## Naming Conventions

| Type | Convention | Example |
|---|---|---|
| Files | `kebab-case` | `tickets.service.ts`, `api-key.guard.ts` |
| Folders | `kebab-case` | `src/common/`, `src/tickets/` |
| Classes | `PascalCase` | `TicketsService`, `ApiKeyGuard` |
| DTOs | `PascalCase` + `Dto` suffix | `CreateTicketDto`, `QueryTicketsDto` |
| Entities | `PascalCase` + `Entity` suffix | `TicketEntity`, `PaginatedTicketsEntity` |
| Exceptions | `PascalCase` + `Exception` suffix | `TicketNotFoundException` |
| Variables | `camelCase` | `customerEmail`, `isDeleted` |
| Enums/Constants | `UPPER_SNAKE_CASE` | `AiCategory.BUG_REPORT`, `IS_PUBLIC_KEY` |
| DB fields | `camelCase` in Prisma | `rawLlmResponse`, `confidenceScore` |
| Test files | `<name>.spec.ts` | `tickets.service.spec.ts` |

---

## Module Structure

Every feature follows this layout:

```
src/<feature>/
  <feature>.module.ts
  <feature>.controller.ts    ← HTTP layer only, no business logic
  <feature>.service.ts       ← all business logic lives here
  dto/
    create-<feature>.dto.ts
    update-<feature>.dto.ts
    query-<feature>.dto.ts
  entities/
    <feature>.entity.ts      ← Swagger response shapes (plain classes, no logic)
```

Shared utilities in `src/common/`:
- `decorators/`, `enums/`, `exceptions/`, `filters/`, `guards/`, `interceptors/`, `pipes/`

Global singletons (`PrismaModule`, `LoggerModule`, `AuditModule`) are `isGlobal: true` — **never re-import them** in feature modules.

---

## TypeScript Rules

- `strict: true` in `tsconfig.json` — never disable.
- Use `unknown` over `any`; narrow with type guards before use.
- **All** constructor-injected dependencies must be `private readonly`.
- **All** public service and controller methods must have explicit return types.
- Non-null assertion (`!`) only allowed on `ConfigService.get()` calls after Joi validation.
- Prefer utility types (`Partial<>`, `Prisma.XWhereInput`) over manual interface duplication.
- Never use `as any` — use `as unknown as TargetType` only when Prisma types diverge from entity shapes.

---

## Dependency Injection Rules

- Always inject via NestJS constructor DI — **never** instantiate services directly (`new TicketsService()` is forbidden).
- Declare all providers in the feature module's `providers` array.
- Export services from their module only if consumed by another module.
- Never import a module just to access its service — use `exports` + module import properly.

---

## Standard Response Contract

**Every** API response uses this exact 4-field envelope — no exceptions:

```json
// Success
{ "status": 200, "message": "Success", "data": { }, "error": "" }

// Error
{ "status": 404, "message": "Ticket not found", "data": "", "error": "NOT FOUND" }

// Paginated
{
  "status": 200, "message": "Success", "error": "",
  "data": {
    "items": [],
    "meta": { "total": 100, "page": 1, "limit": 10, "totalPages": 10 }
  }
}
```

- ❌ Never add extra top-level keys (`success`, `ok`, `result`, `payload`)
- ❌ Never call `res.json()` manually in services or controllers
- ❌ Never return `null` or `undefined` from a controller — throw an `HttpException` instead

---

## DTO & Validation Rules

- Every DTO field **must** have `class-validator` decorators — no bare properties.
- Every DTO field **must** have `@ApiProperty()` or `@ApiPropertyOptional()`.
- Use `@IsOptional()` before all other decorators on optional fields.
- Use `@MaxLength()` on all string fields that will be stored in the DB.
- Use `@IsEmail()` for email fields, `@IsUUID()` for UUID fields, `@IsEnum()` for enum fields.
- Whitelist stripping is enforced globally by `AppValidationPipe` — unknown fields are automatically rejected.
- Always include `createdBy?: string` on create DTOs for audit actor tracking.
- Always include `updatedBy?: string` on update DTOs.

```typescript
// Correct DTO pattern
export class CreateXxxDto {
  @ApiProperty({ example: 'value', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  fieldName!: string;

  @ApiPropertyOptional({ example: 'system', maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  createdBy?: string;
}
```

---

## Database & Prisma Rules

### Mandatory 8-Field Audit Block (every new model)

```prisma
isActive  Boolean @default(true)
isDeleted Boolean @default(false)
createdAt Int     @default(dbgenerated("EXTRACT(EPOCH FROM NOW())::INT"))
updatedAt Int?
deletedAt Int?
createdBy String?
updatedBy String?
deletedBy String?
```

> Timestamps are **Unix epoch seconds** (`Int`) — never use `DateTime` or `@default(now())`.

### Timestamp Helper

Always use this utility — never inline `Date.now()` directly:

```typescript
function now(): number {
  return Math.floor(Date.now() / 1000);
}
```

### Soft-Delete (mandatory — never hard DELETE)

```typescript
await this.prisma.xxx.update({
  where: { id },
  data: {
    isDeleted: true,
    isActive: false,
    deletedAt: now(),
    deletedBy: actor,
  },
});
// Always write DELETED audit log immediately after
await this.auditService.log({ ..., action: AuditAction.DELETED });
```

### Query Rules

- All list queries **must** include `where: { isDeleted: false }`
- Always verify existence before update/delete: `findFirst({ where: { id, isDeleted: false } })`
- Use `$transaction([findMany, count])` for paginated list queries
- Use `$transaction(async (tx) => { })` for multi-step atomic writes
- Use `upsert` for re-trigger/re-classify scenarios (e.g. retag)
- Inject `PrismaService` directly — never re-import `PrismaModule`

### Migration Workflow

```bash
npm run prisma:migrate    # dev — creates + applies migration
npm run prisma:generate   # regenerates Prisma Client types (run after every schema change)
npm run prisma:deploy     # production / CI — applies pending migrations only
```

---

## Audit Logging Rules

- Call `AuditService.log()` for **every** state-changing operation.
- Required actions: `CREATED`, `UPDATED`, `DELETED`, plus domain-specific (`TAGGED`, `RETAGGED`, etc.).
- Audit writes are **fire-and-forget** — `AuditService` handles errors internally and never throws.
- Always pass a meaningful `metadata` snapshot (relevant fields at time of change).
- Use `'system'` as the actor when no human identity is available.

```typescript
await this.auditService.log({
  entityType: 'Ticket',
  entityId: record.id,
  action: AuditAction.CREATED,
  createdBy: actor,
  metadata: { title: record.title, customerEmail: record.customerEmail },
});
```

---

## Security Rules

- All routes protected by `ApiKeyGuard` (global `APP_GUARD`) by default.
- Use `@Public()` decorator **only** for genuinely public routes (e.g. `/health`).
- API key validated from `X-API-Key` header via `ConfigService` — never `process.env`.
- Rate limit: **100 req / 60s** via `ThrottlerGuard` (global, first guard applied).
- `helmet()` applied globally in `main.ts` — never disable.
- CORS origins from `ALLOWED_ORIGINS` env variable — never hardcode.
- Always use `ParseUUIDPipe` on `:id` route params to prevent malformed ID injection.
- Never log sensitive data (API keys, tokens, passwords) via `AppLogger`.

---

## Logging Rules

- Always use injected `AppLogger` — **never** `console.log`, `console.error`, etc.
- Pass the class name as context second argument: `this.logger.log('msg', 'TicketsService')`
- Use `logObject()` for structured metric/event logs (e.g. OpenAI usage, latency).
- Log levels: `log` = info, `warn`, `error` (with stack trace), `debug`, `verbose`.
- In dev: pino-pretty with colorized output. In prod: raw JSON to stdout (level: `info`).

---

## Config Rules

- All env vars declared in `src/config/configuration.ts` (`AppConfig` interface + Joi `validationSchema`).
- Access via `this.configService.get<AppConfig['section']>('section')`.
- **Never** read `process.env` directly in services or controllers.
- All required vars validated at startup by Joi — app crashes fast if misconfigured.

| Variable | Required | Default |
|---|---|---|
| `DATABASE_URL` | ✅ | — |
| `OPENAI_API_KEY` | ✅ | — |
| `API_KEY` | ✅ | — |
| `PORT` | ❌ | `3000` |
| `NODE_ENV` | ❌ | `development` |
| `OPENAI_MODEL` | ❌ | `gpt-4o-mini` |
| `OPENAI_MAX_TOKENS` | ❌ | `500` |
| `OPENAI_BASE_URL` | ❌ | `https://models.github.ai/inference` |
| `ALLOWED_ORIGINS` | ❌ | `http://localhost:3000` |

---

## Error Handling Rules

- Throw NestJS HTTP exceptions (`NotFoundException`, `BadRequestException`, etc.) from **services** — never from controllers.
- Domain-specific exceptions extend `HttpException` and live in `src/common/exceptions/`.
- The global `HttpExceptionFilter` formats all error responses — never override it per-controller.
- Audit writes must be fire-and-forget (try/catch internally in `AuditService`).
- Third-party/AI calls must catch **all** errors, log via `AppLogger`, and return `null` — never let external failures bubble up raw.
- Never swallow errors silently — always log before returning a fallback.

```typescript
// Correct custom exception pattern
export class XxxNotFoundException extends NotFoundException {
  constructor(id: string) {
    super(`Xxx with id "${id}" was not found or has been deleted`);
  }
}
```

---

## Swagger Rules

Every controller and route must have:

```typescript
@ApiTags('Feature')
@ApiBearerAuth('X-API-Key')
@Controller('feature')
export class FeatureController {
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Short description of what this does' })
  @ApiResponse({ status: 201, type: XxxEntity, description: 'Created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Missing or invalid X-API-Key' })
  @ApiResponse({ status: 404, description: 'Not found' })
  create(@Body() dto: CreateXxxDto): Promise<XxxEntity> { ... }
}
```

- All DTO fields → `@ApiProperty()` / `@ApiPropertyOptional()` with `example` values
- All entity fields → `@ApiProperty()`
- Use `@ApiParam({ name: 'id', description: '...' })` on all `:id` params
- Swagger UI path is `/api/docs` — never change

---

## Testing Rules

- Test files live alongside source: `<feature>.service.spec.ts`
- Use `@nestjs/testing` `Test.createTestingModule()` — never test with live DB in unit tests
- Mock `PrismaService` and external services (`TaggingService`, `AuditService`) in unit tests
- Use `supertest` for integration/e2e tests in `test/` folder
- Test all happy paths + key error paths (not found, validation failure, external failure)

```bash
npm run test          # run all unit tests
npm run test:cov      # coverage report
npm run test:watch    # watch mode during development
```

---

## New Endpoint Checklist

Before finishing any new feature, verify every item:

### Code Quality
- [ ] All dependencies `private readonly` in constructor
- [ ] Explicit return types on all public methods
- [ ] No `any` — use `unknown` or proper types
- [ ] No `console.log` — use `AppLogger`
- [ ] No `process.env` — use `ConfigService`

### API & Response
- [ ] 4-field response envelope: `status, message, data, error`
- [ ] `ParseUUIDPipe` on all `:id` route params
- [ ] `@Public()` only on genuinely public routes
- [ ] HTTP status codes correct (`201` for POST create, `200` for others)

### Validation & DTOs
- [ ] `class-validator` decorators on **all** DTO fields
- [ ] `@ApiProperty` / `@ApiPropertyOptional` on all DTO fields
- [ ] `createdBy?` on create DTOs, `updatedBy?` on update DTOs
- [ ] `@MaxLength` on all string fields stored in DB

### Database
- [ ] Every new Prisma model has all 8 audit fields
- [ ] All list queries filter `isDeleted: false`
- [ ] Existence check before update/delete
- [ ] Soft-delete used — never hard `DELETE`
- [ ] `prisma:migrate` + `prisma:generate` run after schema changes

### Audit
- [ ] `AuditService.log()` called for `CREATED`, `UPDATED`, `DELETED` (and domain-specific actions)
- [ ] Meaningful `metadata` snapshot included in every audit log

### Swagger
- [ ] `@ApiTags` + `@ApiBearerAuth` on controller class
- [ ] `@ApiOperation` + `@ApiResponse` (all status codes) on every route
- [ ] `@ApiParam` on all route params
- [ ] `@ApiProperty` on all entity fields

### Module Registration
- [ ] New module added to `AppModule.imports`
- [ ] Service exported from module only if needed by other modules
- [ ] Global modules NOT re-imported in feature modules
- [ ] No new `npm` packages without user approval
