# JetGest2 - Implementation Checklist & Quick Reference

**Status:** Pending Implementation
**Total Items:** 42 fixes across 4 phases
**Estimated Timeline:** 2-3 weeks

---

## PHASE 1: CRITICAL FIXES (IMMEDIATE - Must complete before deployment)

### 1.1 TypeScript Compilation Fixes

- [ ] **Install React type definitions**
  - Command: `npm install --save-dev @types/react @types/react-dom`
  - Files affected: All React components
  - Est. time: 30 min
  - Verification: `npm run build` succeeds

- [ ] **Fix transaction type in orders.ts**
  - File: `backend/src/routes/orders.ts`
  - Lines: Function `deductIngredientsForOrder()` definition
  - Change: `tx: typeof prisma` → `tx: Prisma.TransactionClient | typeof prisma`
  - Est. time: 45 min
  - Verification: TypeScript compiles with no errors

- [ ] **Export missing types from backend/src/types/index.ts**
  - File: `backend/src/types/index.ts`
  - Missing types: VerifiedOrderItem, OrderItemInput, OrderStatus
  - Est. time: 30 min
  - Verification: All route files compile

### 1.2 Input Validation Implementation

- [ ] **Add Zod schemas to products.ts**
  - File: `backend/src/routes/products.ts`
  - New schema: `createProductSchema`, `updateProductSchema`
  - Fields: name (string, 1-100), price (positive number), description (optional), categoryId (uuid)
  - Est. time: 1 hour
  - Verification: POST/PATCH endpoints validate input

- [ ] **Add Zod schemas to tables.ts**
  - File: `backend/src/routes/tables.ts`
  - New schema: `createTableSchema`, `updateTableSchema`
  - Fields: name (string, 1-50), capacity (positive integer), number (positive integer)
  - Est. time: 45 min

- [ ] **Add Zod schemas to customers.ts**
  - File: `backend/src/routes/customers.ts`
  - New schema: `createCustomerSchema`, `updateCustomerSchema`
  - Fields: name (string), phone (string, optional), email (string, optional)
  - Est. time: 45 min

- [ ] **Add Zod schemas to payments.ts**
  - File: `backend/src/routes/payments.ts`
  - New schema: `createPaymentSchema`
  - Fields: amount (positive number), method (enum), orderId (uuid)
  - Est. time: 45 min

- [ ] **Add Zod schemas to ingredients.ts**
  - File: `backend/src/routes/ingredients.ts`
  - New schema: `createIngredientSchema`, `updateIngredientSchema`
  - Fields: name (string), unit (string), stock (non-negative number)
  - Est. time: 1 hour

- [ ] **Add Zod schemas to remaining routes**
  - Files: cash-register.ts, analytics.ts, settings.ts, categories.ts, print.ts, locations.ts
  - Est. time: 2 hours

### 1.3 Authorization/IDOR Prevention

- [ ] **Create authorization middleware**
  - File: `backend/src/middleware/auth.ts` (NEW FILE)
  - Function: `requireRole(roles: string[])`
  - Check: Verify user role before allowing access
  - Est. time: 1 hour

- [ ] **Add authorization checks to orders.ts**
  - File: `backend/src/routes/orders.ts`
  - Lines: GET /:id, PATCH /:id, DELETE /:id
  - Check: User owns order OR is manager/admin
  - Est. time: 1 hour

- [ ] **Add authorization checks to customers.ts**
  - File: `backend/src/routes/customers.ts`
  - Lines: All endpoints
  - Check: Manager+ only
  - Est. time: 45 min

- [ ] **Add authorization checks to products.ts**
  - File: `backend/src/routes/products.ts`
  - Lines: POST, PATCH, DELETE
  - Check: Manager+ only
  - Est. time: 30 min

### 1.4 Remove Dangerous Type Assertions

- [ ] **Remove `as any` from orders.ts**
  - File: `backend/src/routes/orders.ts`
  - Instances: 7 locations (lines 69, 128, 258, 299, 379, 604, 612)
  - Replace with: Proper type definitions or runtime validation
  - Est. time: 1.5 hours

- [ ] **Remove `as any` from index.ts**
  - File: `backend/src/index.ts`
  - Instances: 8 locations
  - Replace with: `(ws.data as WebSocketContext).user` pattern
  - Est. time: 1 hour

- [ ] **Remove `as any` from print.ts**
  - File: `backend/src/routes/print.ts`
  - Instances: 3 locations
  - Est. time: 30 min

- [ ] **Remove `as any` from products.ts, tables.ts, settings.ts**
  - Total instances: 7
  - Est. time: 1 hour

**Phase 1 Total: ~5.5-6 hours**

---

## PHASE 2: SECURITY HARDENING (WEEK 1)

### 2.1 Rate Limiting Implementation

- [ ] **Create rate limiting middleware**
  - File: `backend/src/middleware/rateLimit.ts` (NEW FILE)
  - Function: `createRateLimiter(options: { windowMs, maxRequests })`
  - Data store: Use Prisma `FailedLogin` table
  - Est. time: 1 hour

- [ ] **Apply rate limiting to login endpoint**
  - File: `backend/src/routes/auth.ts`
  - Endpoint: POST /login
  - Limit: 5 attempts per 15 minutes per IP
  - Response: 429 Too Many Requests when exceeded
  - Est. time: 30 min

- [ ] **Create FailedLogin table in Prisma**
  - File: `backend/prisma/schema.prisma`
  - Fields: ip (string), createdAt (DateTime), userId (string, optional)
  - Index: (ip, createdAt)
  - Est. time: 30 min

### 2.2 Stock Validation

- [ ] **Add stock validation to ingredients deduction**
  - File: `backend/src/routes/ingredients.ts`
  - Function: Check stock >= quantity before decrement
  - Error: Throw error if insufficient stock
  - Est. time: 45 min

### 2.3 Logging & Error Handling

- [ ] **Remove console.log statements**
  - Files: orders.ts, auth.ts, print.ts, and 27 others
  - Replace with: Logger instance (pino or similar)
  - Est. time: 1.5 hours

- [ ] **Implement proper logger**
  - File: `backend/src/lib/logger.ts` (NEW FILE)
  - Features: Log levels, structured logging, exclude sensitive data
  - Integration: Use in all route handlers
  - Est. time: 1 hour

- [ ] **Standardize error responses**
  - All routes: Return consistent error format
  - Format: `{ success: false, error: { code: string, message: string } }`
  - Update all routes (14 route files)
  - Est. time: 2 hours

### 2.4 Fix Race Condition

- [ ] **Make table occupation atomic**
  - File: `backend/src/routes/orders.ts`
  - Lines: 175-180
  - Fix: Use database-level constraint or SELECT FOR UPDATE
  - Est. time: 1 hour

- [ ] **Fix missing await on printer**
  - File: `backend/src/routes/orders.ts`
  - Line: 228-230
  - Fix: `await triggerKitchenPrint()` with try-catch
  - Est. time: 30 min

**Phase 2 Total: ~8 hours**

---

## PHASE 3: CODE QUALITY (WEEK 2-3)

### 3.1 Type Safety Improvements

- [ ] **Fix implicit `any` parameters**
  - Files: All React components (15 files)
  - Fix: Add proper interface definitions
  - Est. time: 2 hours

- [ ] **Add strict TypeScript flags to backend**
  - File: `backend/tsconfig.json`
  - Flags: `noUnusedLocals: true`, `noUnusedParameters: true`, `noImplicitReturns: true`
  - Est. time: 30 min

### 3.2 Database Optimization

- [ ] **Add missing indexes to Prisma schema**
  - File: `backend/prisma/schema.prisma`
  - Indexes to add:
    - Order: createdAt, (statusId, createdAt)
    - OrderItem: orderId, productId
    - Product: categoryId
    - Session: userId
    - Ingredient: stock
  - Est. time: 30 min

- [ ] **Create and deploy Prisma migration**
  - Command: `npx prisma migrate dev --name add-indexes`
  - Verification: `npx prisma db push` succeeds
  - Est. time: 30 min

### 3.3 Unused Code Cleanup

- [ ] **Remove unused imports**
  - Run: `npm run lint -- --fix`
  - Files: All route files and type files
  - Verification: ESLint passes
  - Est. time: 30 min

- [ ] **Remove dead code**
  - Files: Check OrderSidebarV2.tsx, OrdersPage.tsx
  - Fix: Remove unreachable code blocks
  - Est. time: 30 min

### 3.4 Pagination Implementation

- [ ] **Add pagination to orders.ts**
  - Endpoint: GET /
  - Parameters: page (default 1), limit (default 50, max 100)
  - Response: Include pagination metadata
  - Est. time: 1 hour

- [ ] **Add pagination to customers.ts**
  - Est. time: 45 min

- [ ] **Add pagination to products.ts**
  - Est. time: 45 min

### 3.5 Magic Strings Extraction

- [ ] **Create constants file**
  - File: `backend/src/constants/index.ts` (NEW FILE)
  - Contents: COURSES, PERIODS, API_DEFAULTS, ROLE_PERMISSIONS
  - Est. time: 45 min

- [ ] **Replace magic strings throughout codebase**
  - Files: All route files
  - Est. time: 1 hour

### 3.6 Order Status State Machine

- [ ] **Implement order status validation**
  - File: `backend/src/lib/orderStatus.ts` (NEW FILE)
  - Function: `isValidStatusTransition(from, to): boolean`
  - Usage: Validate all status updates
  - Est. time: 45 min

- [ ] **Apply status validation to PATCH /orders/:id**
  - File: `backend/src/routes/orders.ts`
  - Line: Status update logic
  - Est. time: 30 min

**Phase 3 Total: ~10-11 hours**

---

## PHASE 4: PRODUCTION READINESS (MONTH 2)

### 4.1 Documentation

- [ ] **Create API documentation**
  - Format: OpenAPI 3.0 specification
  - Include: All endpoints, request/response schemas, error codes
  - Est. time: 3-4 hours

- [ ] **Document authentication flow**
  - File: `docs/AUTHENTICATION.md`
  - Content: PIN login, session management, WebSocket auth
  - Est. time: 1 hour

- [ ] **Document deployment process**
  - File: `docs/DEPLOYMENT.md`
  - Content: Environment variables, database setup, build process
  - Est. time: 1 hour

### 4.2 Testing & CI/CD

- [ ] **Set up pre-commit hooks**
  - Tool: husky
  - Hooks: ESLint, TypeScript compile, format check
  - Est. time: 1 hour

- [ ] **Add GitHub Actions CI/CD**
  - Jobs: Lint, TypeScript check, test, build
  - Branches: Main, develop
  - Est. time: 2 hours

- [ ] **Create unit tests for critical functions**
  - Files: pin.ts, orderStatus.ts, auth.ts
  - Framework: Vitest
  - Coverage: >80%
  - Est. time: 4-5 hours

### 4.3 Monitoring & Logging

- [ ] **Set up structured logging**
  - Replace all console.log with logger
  - Log levels: debug, info, warn, error
  - Integration: CloudWatch, DataDog, or similar
  - Est. time: 2-3 hours

- [ ] **Add performance monitoring**
  - Tools: OpenTelemetry or similar
  - Metrics: Response times, error rates, database queries
  - Est. time: 2-3 hours

**Phase 4 Total: ~16-18 hours**

---

## QUICK FIX REFERENCE

### For Each File Category:

**🔴 CRITICAL (Do first)**
- backend/src/routes/orders.ts - Transaction type, IDOR, race condition
- backend/src/routes/auth.ts - Rate limiting
- backend/src/routes/products.ts - Input validation
- backend/src/routes/tables.ts - Input validation
- backend/src/routes/customers.ts - Input validation + IDOR
- backend/src/routes/ingredients.ts - Stock validation

**🟠 HIGH (Do second)**
- backend/src/index.ts - Remove `as any`
- backend/src/routes/print.ts - Error handling
- backend/src/routes/payments.ts - Input validation
- backend/src/lib/pin.ts - Rate limiting integration

**🟡 MEDIUM (Do third)**
- All other route files - Input validation + pagination
- Prisma schema - Add indexes
- Type files - Export missing types
- Component files - Fix implicit `any`

**🟢 LOW (Do last)**
- Remove unused imports (auto-fixable)
- Extract magic strings
- Remove console.log statements
- Add documentation

---

## VERIFICATION CHECKLIST

After completing each phase:

### Phase 1 Verification
- [ ] `npm run build` succeeds with zero errors
- [ ] `npm run type-check` passes for backend
- [ ] All POST/PATCH endpoints have input validation
- [ ] All data endpoints have ownership checks
- [ ] Zero instances of `as any` (except intentional type narrowing)

### Phase 2 Verification
- [ ] Can't brute force login (rate limiting works)
- [ ] Can't access other users' orders (authorization works)
- [ ] Stock never goes negative
- [ ] Table occupation is atomic (no duplicates)
- [ ] No console.log statements in production code

### Phase 3 Verification
- [ ] `npm run lint` passes
- [ ] All implicit `any` has explicit types
- [ ] Database indexes created
- [ ] Pagination works on list endpoints
- [ ] Order status transitions validated

### Phase 4 Verification
- [ ] API documentation complete and accurate
- [ ] Pre-commit hooks prevent commits with errors
- [ ] CI/CD pipeline green
- [ ] Test coverage >80% on critical paths
- [ ] Production logs contain no sensitive data

---

## COMMAND REFERENCE

```bash
# Build & Type Check
npm run build
npm run type-check
npm run lint
npm run lint -- --fix  # Auto-fix some issues

# Database
npx prisma migrate dev --name <migration-name>
npx prisma migrate deploy
npx prisma generate  # Regenerate client

# Testing
npm test
npm run test:watch
npm run coverage

# Deploy
npm run build
npm prune --production
docker build -t jetgest2:latest .
```

---

## DEPENDENCIES TO INSTALL

**Development:**
```bash
npm install --save-dev @types/react @types/react-dom @types/node typescript eslint
npm install --save-dev prettier husky lint-staged
npm install --save-dev vitest @vitest/ui
```

**Production:**
```bash
npm install pino pino-http  # Logging
npm install helmet-csp      # Security headers
npm install express-rate-limit  # Rate limiting (or implement via middleware)
```

---

## NOTES

- **Estimated Total Effort:** 23-25 hours Phase 1-3, +16-18 hours Phase 4
- **Recommended Pace:** Phase 1 (1 day), Phase 2 (1 week), Phase 3 (1 week), Phase 4 (month 2)
- **Critical Path:** Phase 1 MUST complete before any deployment
- **Risk:** Current code has multiple production-breaking bugs
- **ROI:** Completing Phase 1-3 makes project deployment-ready

---

**Last Updated:** January 21, 2026
**Status:** Ready for Implementation
