# 🚨 URGENT: Critical Security Fixes - Action Checklist

**Status**: ⚠️ **BLOCKING PRODUCTION DEPLOYMENT**
**Priority**: 🔴 **CRITICAL**
**Estimated Time**: 5-8 hours
**Deadline**: ASAP (before any production release)

---

## Pre-Implementation

- [ ] Read full `REMEDIATION_GUIDE.md` for implementation details
- [ ] Read `AUDIT_REPORT.md` for context on each issue
- [ ] Backup database before migrations
- [ ] Ensure team access to backend server
- [ ] Have bcrypt documentation ready: https://github.com/kelektiv/node.bcrypt.js

---

## CRITICAL FIX #1: PIN Hashing ⏱️ ~2-3 hours

### Setup (15 min)
- [ ] `cd backend && npm install bcrypt @types/bcrypt`
- [ ] Create `backend/src/lib/pin.ts` (copy from REMEDIATION_GUIDE)
- [ ] Verify file created with hashPin and verifyPin functions

### Database (30 min)
- [ ] Update `backend/prisma/schema.prisma`:
  - [ ] Change `pin String @unique` → `pinHash String @unique`
  - [ ] Add `pinSalt String`
- [ ] Run: `npx prisma migrate dev --name add_pin_hashing`
- [ ] Verify migration file created
- [ ] Review migration SQL before applying

### Code Updates (1.5 hours)
- [ ] Update `backend/src/routes/auth.ts`:
  - [ ] Import hashPin and verifyPin
  - [ ] Update login endpoint to use verifyPin()
  - [ ] Test that it compiles: `npx tsc --noEmit`
- [ ] Create/Update `backend/src/routes/users.ts`:
  - [ ] Add user creation with PIN hashing
  - [ ] Add user update with PIN hashing
- [ ] Verify no TypeScript errors

### Data Migration (30 min)
- [ ] Create `backend/migrate-pins.ts`
- [ ] Run: `npx ts-node migrate-pins.ts`
- [ ] Verify existing users migrated successfully
- [ ] Check database: all users have pinHash values

### Testing (30 min)
- [ ] Start backend: `bun run dev`
- [ ] Test login with new PIN:
  ```bash
  curl -X POST http://localhost:3020/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"pin":"1234"}'
  ```
  - [ ] Success with correct PIN (200 with session)
  - [ ] Fails with wrong PIN (401)

- [ ] Test user creation:
  ```bash
  curl -X POST http://localhost:3020/api/users \
    -H "Content-Type: application/json" \
    -d '{"name":"TestUser","pin":"5678","role":"WAITER"}'
  ```

---

## CRITICAL FIX #2: CORS Configuration ⏱️ ~30 minutes

### Environment Setup (10 min)
- [ ] Update `backend/.env`:
  ```
  FRONTEND_URL=http://localhost:5173
  ALLOWED_ORIGINS=http://localhost:5173
  NODE_ENV=development
  ```
- [ ] For production, add:
  ```
  ALLOWED_ORIGINS=https://yourrestaurant.com,https://app.yourrestaurant.com
  ```

### Code Update (15 min)
- [ ] Update `backend/src/index.ts`:
  - [ ] Add CORS origin validation function (see REMEDIATION_GUIDE)
  - [ ] Replace `origin: true` with whitelist check
  - [ ] Verify TypeScript compiles

### Testing (5 min)
- [ ] Restart backend
- [ ] Frontend still connects (allowed origin)
- [ ] Test curl from different origin → should fail

---

## CRITICAL FIX #3: WebSocket Authentication ⏱️ ~1-2 hours

### Code Update (1 hour)
- [ ] Update `backend/src/index.ts` WebSocket handler:
  - [ ] Add session validation in `open()` handler
  - [ ] Add user data attachment to ws.data
  - [ ] Add role-based channel subscription
  - [ ] Validate channel names in `message()` handler
- [ ] Create `getChannelsForRole()` helper function
- [ ] Verify TypeScript compiles

### Frontend Update (30 min)
- [ ] Update `src/hooks/useWebSocket.ts`:
  - [ ] Add message parsing
  - [ ] Add handler registration
  - [ ] Update reconnection logic
- [ ] Test in browser

### Testing (30 min)
- [ ] Start backend and frontend
- [ ] Login successfully
- [ ] WebSocket connects (check Network tab)
- [ ] Receive real-time updates
- [ ] Test unauthorized access:
  - [ ] Open DevTools → Console
  - [ ] Try to create WebSocket without auth → should close with 1008 code

---

## Post-Implementation Verification

### Security Verification
- [ ] Attempt login with wrong PIN → 401 error
- [ ] Attempt login with correct PIN → success with session
- [ ] Try CORS from different origin → blocked
- [ ] Check session cookie: HttpOnly flag set (in dev tools)
- [ ] Try WebSocket without auth → immediate close

### Functionality Verification
- [ ] All existing users can still login
- [ ] New users created with hashed PIN
- [ ] PIN changes work correctly
- [ ] WebSocket receives updates
- [ ] Kitchen receives orders
- [ ] All roles work correctly

### Database Verification
```bash
# In Prisma Studio or database client:
# Verify NO plaintext PINs remain
SELECT id, name, pinHash FROM "User" WHERE pinHash IS NULL;
# Should return: 0 rows
```

### Build Verification
- [ ] `npm run build` (frontend) - no errors
- [ ] Backend starts without errors
- [ ] No console warnings about auth
- [ ] No TypeScript errors: `npx tsc --noEmit`

---

## Deployment Checklist

### Before Deployment
- [ ] All code changes merged to main
- [ ] All tests passing (once implemented)
- [ ] Peer review completed
- [ ] Backup of production database taken
- [ ] Rollback plan documented

### Deployment Steps
1. [ ] Stop backend service
2. [ ] Deploy new code
3. [ ] Run database migrations: `npx prisma migrate deploy`
4. [ ] Start backend service
5. [ ] Verify services healthy
6. [ ] Test critical user flows:
   - [ ] Login
   - [ ] Order creation
   - [ ] Kitchen updates (WebSocket)
7. [ ] Monitor logs for errors

### Post-Deployment
- [ ] Verify no auth errors in logs
- [ ] Verify no CORS errors in browser console
- [ ] Test on production frontend
- [ ] Monitor for 24 hours
- [ ] Get team sign-off

---

## Rollback Plan (If Issues)

### Quick Rollback (< 30 min)
If critical issues detected:

1. **PIN Issue**:
   - Keep both plaintext and hashed login logic
   - Feature flag the new hashing
   - Disable hash check, use plaintext temporarily

2. **CORS Issue**:
   - Restore `origin: true` temporarily
   - Allows time to debug whitelist logic

3. **WebSocket Issue**:
   - Comment out auth check in `open()` handler
   - Allows connections without authentication (temporary)
   - Re-enable after debugging

### Full Rollback (> 30 min)
- [ ] Restore from backup
- [ ] Revert code changes
- [ ] Restart services

---

## Daily Progress Tracking

### Day 1 - Implementation
- [ ] PIN hashing implemented & tested
- [ ] CORS configured & tested
- [ ] WebSocket auth implemented & tested
- [ ] All code reviews completed

### Day 2 - Integration Testing
- [ ] Full end-to-end tests
- [ ] Load testing with multiple users
- [ ] WebSocket under load
- [ ] Database performance verified

### Day 3 - Deployment Preparation
- [ ] Documentation updated
- [ ] Team trained on changes
- [ ] Rollback plan verified
- [ ] Production deployment scheduled

### Day 4 - Production Deployment
- [ ] Deploy to staging (if available)
- [ ] Test on staging
- [ ] Deploy to production
- [ ] Monitor closely

---

## Resources & Support

### Documentation
- Remediation Guide: `REMEDIATION_GUIDE.md`
- Audit Report: `AUDIT_REPORT.md`
- Bcrypt docs: https://github.com/kelektiv/node.bcrypt.js
- Elysia docs: https://elysiajs.com
- Prisma docs: https://www.prisma.io/docs

### Key Contacts
- Backend Lead: [Assign]
- Database Admin: [Assign]
- DevOps/Deployment: [Assign]
- Security Review: [Assign]

### Emergency Contacts
- If stuck on PIN hashing: Review REMEDIATION_GUIDE section 1
- If stuck on CORS: Review REMEDIATION_GUIDE section 2
- If stuck on WebSocket: Review REMEDIATION_GUIDE section 3

---

## Sign-Off

### Implementation Team
- [ ] Implementation Lead: _________________ Date: _______
- [ ] Code Reviewer 1: _________________ Date: _______
- [ ] Code Reviewer 2: _________________ Date: _______

### Testing Team
- [ ] QA Lead: _________________ Date: _______
- [ ] Security Reviewer: _________________ Date: _______

### Deployment Team
- [ ] DevOps Lead: _________________ Date: _______
- [ ] Product Manager: _________________ Date: _______

---

## Success Criteria

✅ Project is production-ready when:

1. ✅ PIN hashing implemented (no plaintext PINs in DB)
2. ✅ CORS restricted to known origins
3. ✅ WebSocket requires authentication
4. ✅ All 3 fixes tested and verified
5. ✅ No security violations found in testing
6. ✅ Performance meets baseline
7. ✅ All team members signed off
8. ✅ Documentation complete

---

**Status Updates**
- Started: [Date]
- Completed PIN: [Date]
- Completed CORS: [Date]
- Completed WebSocket: [Date]
- Deployed: [Date]

**Notes**: [Add team notes here as progress is made]
