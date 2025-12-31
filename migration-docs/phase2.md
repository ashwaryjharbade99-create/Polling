# Polling Application - Phase 2: Risk Classification & Migration Strategy

**Date:** January 1, 2026  
**Status:** Migration Planning Phase  
**Branch:** `migration-phase2`  
**Previous Phase:** Phase 1 - Architecture Analysis ✅ COMPLETE

---

## Executive Summary

Phase 2 focuses on **risk assessment** and **incremental migration planning**. Each component is classified by migration complexity and risk. An optimized migration order is proposed to minimize disruption, maximize testing coverage, and ensure backward compatibility at each step.

**Key Principle:** Migrate high-impact, low-risk items first to build confidence. Save risky, complex migrations for last when team expertise is highest.

---

## 1. Component Risk Classification

### 1.1 Risk Matrix Overview

```
                    HIGH IMPACT
                        ↑
                        │
        ┌───────────────┼───────────────┐
        │               │               │
LOW     │  Quick Wins   │  Big Bets     │  HIGH
RISK    │  (Do First)   │  (Plan Hard)  │  RISK
        │               │               │
        ├───────────────┼───────────────┤
        │               │               │
        │  Low Value    │  Risky Small  │
        │  Items        │  Changes      │
        │               │               │
        └───────────────┼───────────────┘
                        ↓
                    LOW IMPACT
```

### 1.2 Component Classification Table

| # | Component | Type | Scope | Risk | Impact | Effort | Priority | Dependencies |
|---|-----------|------|-------|------|--------|--------|----------|---|
| 1 | Remove Mongoose | Dependency | Global | 🟢 Low | 🟢 Low | 1h | P0 | None |
| 2 | HTTP Constants (403) | Utility | Local | 🟢 Low | 🟢 Low | 15m | P0 | ✅ Done |
| 3 | Input Validation | Middleware | Global | 🟠 Medium | 🔴 High | 4h | P1 | API endpoints |
| 4 | Error Handling | Infrastructure | Global | 🟠 Medium | 🔴 High | 6h | P1 | All endpoints |
| 5 | Logging System | Infrastructure | Global | 🟠 Medium | 🟠 Medium | 3h | P2 | None |
| 6 | Poll Data Abstraction | Architecture | Core | 🟠 Medium | 🟠 Medium | 2h | P1 | DB layer |
| 7 | CORS & Security | Middleware | Global | 🟠 Medium | 🔴 High | 3h | P1 | None |
| 8 | Database Abstraction | Architecture | Core | 🔴 High | 🔴 High | 8h | P2 | All DB ops |
| 9 | Authentication (JWT) | Feature | API | 🔴 High | 🔴 High | 8h | P2 | All endpoints |
| 10 | Rate Limiting | Middleware | Global | 🟠 Medium | 🟠 Medium | 2h | P2 | None |
| 11 | Structured Logging | Infrastructure | Global | 🟠 Medium | 🟠 Medium | 4h | P2 | Error handling |
| 12 | TypeScript Migration | DevEx | Global | 🔴 High | 🟠 Medium | 16h | P3 | All code |
| 13 | Database Persistence | Data Layer | Core | 🔴 High | 🔴 High | 12h | P3 | DB abstraction |
| 14 | API Documentation | DevEx | Docs | 🟢 Low | 🟠 Medium | 4h | P3 | All endpoints |
| 15 | Performance Tuning | Optimization | Core | 🟠 Medium | 🟠 Medium | 6h | P3 | DB layer |

---

## 2. Detailed Risk Analysis by Component

### 2.1 LOW RISK - Quick Wins (Do First)

#### 2.1.1 Remove Mongoose Dependency

**Current State:**
```json
{
  "dependencies": {
    "mongoose": "^6.1.6"  // ⚠️ Unused, creates confusion
  }
}
```

**Risk Level:** 🟢 **LOW**
- Not used in codebase
- No active connections
- Safe to remove immediately

**Impact:** 🟢 **LOW**
- Reduces package size
- Reduces security surface
- Improves clarity

**Migration Steps:**
```bash
1. npm uninstall mongoose
2. Verify no imports in codebase
3. Run all tests (should pass)
4. Commit: "refactor: remove unused mongoose dependency"
```

**Effort:** ⏱️ 15 minutes

**Why Do First:** Zero risk, immediate cleanup, builds confidence.

**Validation:**
```bash
grep -r "mongoose" . --include="*.js"  # Should find nothing
npm test                               # All tests should pass
```

---

#### 2.1.2 HTTP Constants - Add Missing Status Codes

**Current State:**
```javascript
// ✅ DONE in Phase 1
module.exports = {
  success: 200,
  created: 201,
  bad_request: 400,
  unauthorized: 401,
  forbidden: 403,        // ✅ Added
  not_found: 404,
  server_error: 500,
};
```

**Risk Level:** 🟢 **LOW**
- Already completed in Phase 1
- Tests verify correctness

**Status:** ✅ **COMPLETE**

---

#### 2.1.3 Collection Constants

**Current State (RISKY):**
```javascript
// ⚠️ Magic strings scattered throughout
dbWrapper.find("polls", query)
dbWrapper.save("polls", data)
dbWrapper.update("polls", query, data)
```

**Proposed Solution (SAFE):**
```javascript
// utils/constants/collections.js
const COLLECTIONS = {
  POLLS: 'polls',
  USERS: 'users',      // For future
  VOTES: 'votes'       // For future
};

module.exports = COLLECTIONS;
```

**Usage:**
```javascript
const COLLECTIONS = require('../../utils/constants/collections');
dbWrapper.find(COLLECTIONS.POLLS, query)
```

**Risk Level:** 🟢 **LOW**
- Simple refactoring
- No behavior change
- Can verify with string search
- Tests remain unchanged

**Effort:** ⏱️ 30 minutes

**Migration:**
1. Create `utils/constants/collections.js`
2. Replace all magic strings with constants
3. Run tests to verify
4. Verify `grep "\"polls\"" api/index.js` returns nothing

---

### 2.2 MEDIUM RISK - Core Foundation (Do Second)

#### 2.2.1 Input Validation

**Current State (RISKY):**
```javascript
server.post("/polls", async (req, res) => {
  const { statement, options, pollType, email } = req.body;
  // ⚠️ No validation!
  // - Missing fields accepted
  // - Wrong types accepted
  // - Invalid email accepted
  // - Empty arrays accepted
});
```

**Proposed Solution:**
```javascript
const { body, validationResult } = require('express-validator');

// Middleware: Validation rules
const validateCreatePoll = [
  body('statement')
    .trim()
    .notEmpty().withMessage('Statement is required')
    .isString().withMessage('Statement must be a string')
    .isLength({ max: 500 }).withMessage('Statement max 500 chars'),
  
  body('options')
    .isArray({ min: 2, max: 10 })
    .withMessage('Provide 2-10 options'),
  
  body('options.*')
    .trim()
    .notEmpty().withMessage('Each option must be non-empty')
    .isLength({ max: 100 }).withMessage('Option max 100 chars'),
  
  body('email')
    .trim()
    .isEmail().withMessage('Valid email required')
    .normalizeEmail(),
  
  body('pollType')
    .optional()
    .isIn(['Public', 'Private'])
    .withMessage('Invalid poll type')
];

// Error handler middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      meta: { status: 400, message: 'Validation failed' },
      errors: errors.array().map(e => ({
        field: e.param,
        message: e.msg
      }))
    });
  }
  next();
};

// Route
server.post('/polls', validateCreatePoll, handleValidationErrors, async (req, res) => {
  // Safe to use req.body here - validated
});
```

**Risk Level:** 🟠 **MEDIUM**
- Adds new dependency: express-validator
- Changes request contract (may reject previously accepted invalid data)
- Test all clients sending requests

**Impact:** 🔴 **HIGH**
- Prevents invalid data persistence
- Protects system integrity
- Better error messages to clients

**Effort:** ⏱️ 4-6 hours

**Migration Steps:**
1. `npm install express-validator`
2. Create validation middleware for each endpoint
3. Add validation handler middleware
4. Update tests for error cases
5. Test with Postman/Insomnia to verify error responses

**Backward Compatibility:** ⚠️ **BREAKING**
- Clients sending invalid data will now get 400 errors
- Update client-side validators accordingly
- Add migration guide for API consumers

**Testing Strategy:**
```javascript
describe('POST /polls - Input Validation', () => {
  test('rejects missing statement', async () => {
    const res = await request(app).post('/polls')
      .send({ options: ['A', 'B'], email: 'test@example.com' });
    expect(res.status).toBe(400);
  });
  
  test('rejects email format', async () => {
    const res = await request(app).post('/polls')
      .send({
        statement: 'Q?',
        options: ['A', 'B'],
        email: 'invalid-email'
      });
    expect(res.status).toBe(400);
  });
});
```

---

#### 2.2.2 Error Handling & Try-Catch

**Current State (RISKY):**
```javascript
server.get("/polls/:pollId", async (req, res) => {
  const poll = await dbWrapper.find("polls", { pollId: req.params.pollId });
  // ⚠️ No try-catch!
  // - dbWrapper errors bubble up unhandled
  // - Server crashes on database errors
  // - No 500 error response
});
```

**Proposed Solution:**
```javascript
server.get("/polls/:pollId", async (req, res) => {
  try {
    const poll = await dbWrapper.find("polls", { pollId: req.params.pollId });
    if (!poll) {
      return res.status(404).json(
        apiResponse(httpConstants.not_found, "Poll not found")
      );
    }
    res.status(200).json(
      apiResponse(httpConstants.success, "Poll retrieved successfully", poll)
    );
  } catch (error) {
    logger.error('Failed to retrieve poll', {
      pollId: req.params.pollId,
      error: error.message,
      stack: error.stack
    });
    res.status(500).json(
      apiResponse(
        httpConstants.server_error,
        "Internal server error",
        null,
        { code: 'INTERNAL_ERROR' }
      )
    );
  }
});

// Global error handler middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error', {
    url: req.url,
    method: req.method,
    error: err.message,
    stack: err.stack
  });
  res.status(500).json(
    apiResponse(httpConstants.server_error, "Internal server error")
  );
});
```

**Risk Level:** 🟠 **MEDIUM**
- Changes error response format
- May mask bugs during development
- Requires careful logging setup

**Impact:** 🔴 **HIGH**
- Prevents server crashes
- Improves API reliability
- Better client error handling

**Effort:** ⏱️ 6-8 hours

**Migration Template:**
```javascript
// Standard pattern for all endpoints
try {
  // Validation
  // Business logic
  // Response
} catch (error) {
  logger.error('Operation failed', {
    operation: 'descriptive_name',
    input: sanitizedInput,
    error: error.message
  });
  res.status(500).json(
    apiResponse(httpConstants.server_error, 'Operation failed')
  );
}
```

**Testing Strategy:**
```javascript
describe('Error Handling', () => {
  test('handles database errors gracefully', async () => {
    // Mock dbWrapper to throw error
    jest.spyOn(dbWrapper, 'find').mockRejectedValue(new Error('DB error'));
    
    const res = await request(app).get('/polls/test');
    expect(res.status).toBe(500);
    expect(res.body.meta.status).toBe(500);
  });
});
```

---

#### 2.2.3 CORS & Security Headers

**Current State (RISKY):**
```javascript
// ⚠️ No CORS configuration
// Cross-origin requests from browser apps will fail
// No security headers
```

**Proposed Solution:**
```javascript
const cors = require('cors');
const helmet = require('helmet');

const app = express();

// Security headers
app.use(helmet());

// CORS configuration
const corsOptions = {
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));

// Rate limiting
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100,                   // 100 requests per window
  message: 'Too many requests, please try again later'
});

app.use(limiter);

// Body parser with size limits
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));
```

**Risk Level:** 🟠 **MEDIUM**
- New dependencies: cors, helmet, express-rate-limit
- May block legitimate traffic if misconfigured
- Requires environment configuration

**Impact:** 🔴 **HIGH**
- Enables browser-based clients
- Improves security posture
- Prevents DDoS via rate limiting

**Effort:** ⏱️ 2-3 hours

**Dependencies:**
```bash
npm install cors helmet express-rate-limit
```

**Configuration (.env):**
```
CORS_ORIGIN=http://localhost:3000,https://app.example.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

---

### 2.3 HIGH RISK - Critical Infrastructure (Do Third)

#### 2.3.1 Database Abstraction Layer

**Current State (RISKY):**
```javascript
// ⚠️ Direct calls to dbWrapper throughout API
dbWrapper.find("polls", { pollId })
dbWrapper.save("polls", poll)
dbWrapper.update("polls", { pollId }, updates)
dbWrapper.remove("polls", { pollId })
```

**Problems:**
1. Hard to change database implementation
2. Collection name typos create silent failures
3. Query logic scattered across endpoints
4. Difficult to add caching or validation
5. Testing requires mocking magic strings

**Proposed Solution:**

Create a dedicated repository pattern:

```javascript
// repositories/PollRepository.js
const COLLECTIONS = require('../constants/collections');

class PollRepository {
  constructor(db) {
    this.db = db;
  }

  async create(poll) {
    if (!poll.pollId) throw new Error('Poll must have pollId');
    return this.db.save(COLLECTIONS.POLLS, poll);
  }

  async findById(pollId) {
    if (!pollId) throw new Error('Poll ID required');
    return this.db.find(COLLECTIONS.POLLS, { pollId });
  }

  async findAll(filters = {}) {
    return this.db.find(COLLECTIONS.POLLS, filters);
  }

  async update(pollId, updates) {
    if (!pollId) throw new Error('Poll ID required');
    const poll = await this.findById(pollId);
    if (!poll) throw new NotFoundError('Poll not found');
    return this.db.update(COLLECTIONS.POLLS, { pollId }, {
      ...updates,
      updatedAt: new Date().toISOString()
    });
  }

  async delete(pollId) {
    if (!pollId) throw new Error('Poll ID required');
    return this.db.remove(COLLECTIONS.POLLS, { pollId });
  }

  async vote(pollId, optionId, voterInfo) {
    const poll = await this.findById(pollId);
    if (!poll) throw new NotFoundError('Poll not found');
    
    const option = poll.options.find(o => o.optionId === optionId);
    if (!option) throw new ValidationError('Option not found');
    
    option.optionVotes += 1;
    poll.totalVotes += 1;
    poll.voters.push({
      voterId: nanoid(),
      ...voterInfo,
      timestamp: new Date().toISOString()
    });
    
    return this.update(pollId, poll);
  }
}

module.exports = PollRepository;
```

**Usage in API:**

```javascript
// Before
server.get("/polls/:pollId", async (req, res) => {
  const poll = await dbWrapper.find("polls", { pollId: req.params.pollId });
  if (!poll) return res.status(404).json(...);
  res.status(200).json(...);
});

// After
server.get("/polls/:pollId", async (req, res) => {
  try {
    const poll = await pollRepository.findById(req.params.pollId);
    res.status(200).json(apiResponse(200, 'Poll retrieved', poll));
  } catch (error) {
    // Error handling
  }
});
```

**Risk Level:** 🔴 **HIGH**
- Requires refactoring all endpoints
- Tests must be updated to use repository
- Risk of introducing bugs during migration
- Must maintain backward compatibility

**Impact:** 🔴 **HIGH**
- Future database changes become localized
- Easier to add caching, validation
- Improves testability and maintainability
- Enables dependency injection

**Effort:** ⏱️ 6-8 hours

**Migration Strategy - By Endpoint:**
1. Create `PollRepository` class
2. Migrate endpoints one by one:
   - `GET /polls/:pollId` → Test
   - `GET /polls` → Test
   - `POST /polls` → Test
   - `PUT /polls/:pollId` → Test
   - `DELETE /polls/:pollId` → Test
   - `PUT /polls/vote/:pollId/` → Test
3. Remove direct dbWrapper calls
4. Run full test suite after each endpoint

**Testing Strategy:**

```javascript
describe('PollRepository', () => {
  let repo, mockDb;

  beforeEach(() => {
    mockDb = {
      find: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      remove: jest.fn()
    };
    repo = new PollRepository(mockDb);
  });

  describe('findById', () => {
    test('returns poll when found', async () => {
      const poll = { pollId: '1', statement: 'Q' };
      mockDb.find.mockResolvedValue(poll);
      
      const result = await repo.findById('1');
      expect(result).toEqual(poll);
      expect(mockDb.find).toHaveBeenCalledWith(COLLECTIONS.POLLS, { pollId: '1' });
    });

    test('throws error when pollId is missing', async () => {
      await expect(repo.findById()).rejects.toThrow('Poll ID required');
    });
  });

  describe('vote', () => {
    test('records vote and updates counts', async () => {
      const poll = {
        pollId: '1',
        options: [{ optionId: 'opt1', optionVotes: 5 }],
        totalVotes: 10,
        voters: []
      };
      mockDb.find.mockResolvedValue(poll);
      mockDb.update.mockResolvedValue(poll);

      await repo.vote('1', 'opt1', { email: 'test@example.com' });
      
      expect(mockDb.update).toHaveBeenCalled();
      const [, , updates] = mockDb.update.mock.calls[0];
      expect(updates.totalVotes).toBe(11);
    });
  });
});
```

---

### 2.4 VERY HIGH RISK - Game Changers (Do Last)

#### 2.4.1 Authentication (JWT)

**Current State:**
```javascript
// ⚠️ No authentication
// Anyone can create, modify, delete polls
// Email field not validated as creator
```

**Proposed Solution (Phase 3):**
- Implement JWT authentication
- Add user registration/login endpoints
- Link polls to user identities
- Restrict operations by ownership

**Why Phase 3:**
- Requires user management system
- Breaks API contract significantly
- Needs token management, refresh logic
- Complex testing scenarios

**Risk Level:** 🔴 **CRITICAL**
**Impact:** 🔴 **CRITICAL**
**Effort:** ⏱️ 12+ hours
**Priority:** P3 (Post-Phase 2)

---

#### 2.4.2 TypeScript Migration

**Current State:** JavaScript only

**Proposed Migration (Phase 3):**
- Convert all `.js` to `.ts`
- Add interfaces for data models
- Enable strict mode
- Update build/test configuration

**Why Phase 3:**
- Largest refactoring effort
- Must be done when codebase is stable
- Requires team skill development
- Pays off long-term, not immediately

**Risk Level:** 🔴 **CRITICAL**
**Impact:** 🟠 **MEDIUM** (improves DX, not functionality)
**Effort:** ⏱️ 16-20 hours
**Priority:** P3 (Post-Phase 2)

---

#### 2.4.3 Database Persistence

**Current State:** In-memory only, data lost on restart

**Proposed Solution (Phase 3):**
```javascript
// Currently
const db = { polls: [] };  // ⚠️ Lost on restart!

// Phase 3: File-based persistence
const fs = require('fs');
class PersistentDB {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = this.load();
  }

  load() {
    if (fs.existsSync(this.filePath)) {
      return JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
    }
    return { polls: [] };
  }

  save() {
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }

  // ... all DB methods call this.save() after mutations
}

// Or migrate to PostgreSQL/MongoDB
```

**Why Phase 3:**
- Breaks separation of concerns
- Requires backup/recovery strategy
- Must handle concurrent access safely
- Needs transaction support for voting

**Risk Level:** 🔴 **CRITICAL**
**Impact:** 🔴 **CRITICAL**
**Effort:** ⏱️ 12+ hours
**Priority:** P3 (Post-Phase 2)

---

## 3. Incremental Migration Order

### 3.1 Recommended Sequence

```
WEEK 1: Foundation (Low Risk, High Clarity)
├─ Day 1: Remove Mongoose
├─ Day 1: Add Collection Constants
├─ Day 2-3: Input Validation (express-validator)
└─ Day 4-5: Error Handling & Try-Catch

WEEK 2: Hardening (Medium Risk, Critical)
├─ Day 1-2: CORS & Security Headers
├─ Day 2-3: Logging Infrastructure
└─ Day 4-5: Database Abstraction Layer

WEEK 3+: Advanced (High Risk, Complex)
├─ Authentication & Authorization
├─ TypeScript Migration
├─ Database Persistence
└─ Performance Optimization
```

### 3.2 Dependency Graph

```
Remove Mongoose
    ↓
Collection Constants
    ↓
Input Validation ←─────┐
    ↓                   │
Error Handling          │
    ↓                   │
CORS & Security ────────┼──→ Database Abstraction
    ↓                   │
Logging                 │
    ↓                   │
    └────→ JWT Auth ────┘
             ↓
        TypeScript
             ↓
        Database Persistence
```

---

## 4. Phase 2 Roadmap (12 Working Days)

### Week 1: Foundation & Validation

**Day 1 (4 hours)**
- Task: Remove Mongoose dependency
- Deliverable: Updated package.json, passing tests
- Commit: `refactor: remove unused mongoose`
- Test: `npm test` (23/23 passing)

**Day 1 (2 hours)**
- Task: Add collection constants
- Deliverable: COLLECTIONS object, updated API
- Commit: `refactor: use collection constants`
- Test: `npm test` (23/23 passing)

**Day 2-3 (8 hours)**
- Task: Input validation
- Deliverable: Validation rules for all endpoints
- New Tests: 12+ validation test cases
- Commit: `feat: add input validation`
- Test: `npm test` (35+ passing)

**Day 4-5 (10 hours)**
- Task: Error handling
- Deliverable: Try-catch on all async operations
- New Tests: 8+ error handling test cases
- Commit: `feat: add comprehensive error handling`
- Test: `npm test` (43+ passing)

### Week 2: Hardening

**Day 1-2 (6 hours)**
- Task: CORS, helmet, rate limiting
- Deliverable: Configured middleware
- Tests: Integration tests for security
- Commit: `feat: add CORS and security headers`

**Day 2-3 (8 hours)**
- Task: Logging infrastructure
- Deliverable: Structured logging throughout
- Tests: Log verification in error scenarios
- Commit: `feat: add structured logging`

**Day 4-5 (10 hours)**
- Task: Database abstraction layer
- Deliverable: PollRepository class
- Tests: 20+ repository tests
- Commit: `refactor: implement repository pattern`
- Test: `npm test` (60+ passing)

---

## 5. Risk Mitigation Strategies

### 5.1 Testing Strategy

**Before Each Migration:**
1. Ensure current tests pass (baseline)
2. Create new tests for added validation
3. Create tests for error cases
4. Create tests for edge cases

**After Each Migration:**
1. Run full test suite
2. Run manual integration tests
3. Test with Postman/Insomnia
4. Verify backward compatibility

### 5.2 Rollback Strategy

**For Each Commit:**
1. Keep commits small and focused
2. Use feature branches
3. Create pull request with test evidence
4. Tag each working commit

**Fast Rollback:**
```bash
git revert <commit-hash>
npm install  # Restore dependencies
npm test     # Verify rollback success
```

### 5.3 Communication Strategy

**Daily Updates:**
- Document what was done
- List what will be done next
- Flag any blockers or issues

**Weekly Reviews:**
- Demo functionality to stakeholders
- Gather feedback on API changes
- Adjust priority if needed

---

## 6. Success Criteria

### Phase 2 Success Definition

**Code Quality:**
- ✅ All tests passing (60+)
- ✅ No console errors/warnings
- ✅ Code coverage > 80%
- ✅ No hardcoded values (except defaults)

**Stability:**
- ✅ No unhandled errors
- ✅ Graceful failure modes
- ✅ Clear error messages

**Security:**
- ✅ CORS configured
- ✅ Security headers present
- ✅ Rate limiting active
- ✅ Input validation on all endpoints

**Documentation:**
- ✅ Migration docs updated
- ✅ API contract documented
- ✅ Error codes documented

---

## 7. Detailed Implementation Guides

### 7.1 Step-by-Step: Remove Mongoose

```bash
# Step 1: Verify no imports
grep -r "mongoose" . --include="*.js"
# Expected: No results (or only in node_modules)

# Step 2: Remove from package.json
npm uninstall mongoose

# Step 3: Verify tests still pass
npm test
# Expected: 23/23 passing

# Step 4: Commit
git add -A
git commit -m "refactor: remove unused mongoose dependency"

# Step 5: Push
git push origin migration-phase2
```

### 7.2 Step-by-Step: Collection Constants

**File: utils/constants/collections.js**
```javascript
const COLLECTIONS = Object.freeze({
  POLLS: 'polls',
  // Future collections
  USERS: 'users',
  VOTES: 'votes',
  AUDIT_LOG: 'audit_log'
});

module.exports = COLLECTIONS;
```

**Update: api/index.js**
```javascript
const COLLECTIONS = require('../utils/constants/collections');

// Replace all instances:
// dbWrapper.find("polls", ...) → dbWrapper.find(COLLECTIONS.POLLS, ...)

server.get("/polls/:pollId", async (req, res) => {
  try {
    const poll = await dbWrapper.find(COLLECTIONS.POLLS, { 
      pollId: req.params.pollId 
    });
    if (!poll) {
      return res.status(404).json(
        apiResponse(httpConstants.not_found, "Poll not found")
      );
    }
    res.status(200).json(
      apiResponse(httpConstants.success, "Poll retrieved successfully", poll)
    );
  } catch (error) {
    logger.error('Poll retrieval failed', { pollId: req.params.pollId, error });
    res.status(500).json(
      apiResponse(httpConstants.server_error, "Internal server error")
    );
  }
});
```

---

## 8. Known Challenges & Solutions

### Challenge 1: Validation Too Strict

**Problem:** Strict validation rejects previously accepted data

**Solution:**
- Run validation in "warning" mode first
- Log rejected requests without returning error
- Give clients 1 sprint to fix invalid submissions
- Then enable strict mode

**Code:**
```javascript
const validateWithWarning = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    logger.warn('Invalid request rejected', {
      endpoint: req.path,
      errors: errors.array()
    });
    // Don't return error yet - just log
  }
  next();
};
```

### Challenge 2: Error Handling Masks Bugs

**Problem:** Overly broad try-catch hides issues

**Solution:**
- Log full stack traces in development
- Use structured logging for analysis
- Monitor error rates in production
- Set up alerting for unexpected errors

**Code:**
```javascript
try {
  // ...
} catch (error) {
  if (process.env.NODE_ENV === 'development') {
    logger.error('Dev error details', {
      message: error.message,
      stack: error.stack,
      input: sanitizedInput
    });
  } else {
    logger.error('Production error', {
      errorId: generateErrorId(),
      message: error.message
      // Don't log stack traces in production
    });
  }
}
```

### Challenge 3: Repository Pattern Over-Engineering

**Problem:** PollRepository adds complexity

**Solution:**
- Keep repository simple initially
- Add caching/validation gradually
- Start with 1:1 mapping to dbWrapper
- Add logic only when needed

**Code:**
```javascript
// Start simple
class PollRepository {
  constructor(db) { this.db = db; }
  async findById(id) { return this.db.find(COLLECTIONS.POLLS, { pollId: id }); }
  async save(poll) { return this.db.save(COLLECTIONS.POLLS, poll); }
  // ... rest of methods map 1:1 to dbWrapper
}

// Add logic later only as needed
async vote(pollId, optionId, voterInfo) {
  const poll = await this.findById(pollId);
  if (!poll) throw new NotFoundError('Poll not found');
  // ... business logic
}
```

---

## 9. Phase 2 Checklist

### Week 1 Checklist
- [ ] Day 1 AM: Remove Mongoose (Commit + Push)
- [ ] Day 1 PM: Add Collection Constants (Commit + Push)
- [ ] Day 2-3: Input Validation Implementation
  - [ ] Install express-validator
  - [ ] Create validation middleware
  - [ ] Add tests for valid inputs
  - [ ] Add tests for invalid inputs
  - [ ] All tests passing
  - [ ] Commit + Push
- [ ] Day 4-5: Error Handling
  - [ ] Add try-catch to all async operations
  - [ ] Implement global error handler
  - [ ] Add error logging
  - [ ] Create error handling tests
  - [ ] All tests passing
  - [ ] Commit + Push

### Week 2 Checklist
- [ ] Day 1-2: CORS & Security
  - [ ] Install cors, helmet, express-rate-limit
  - [ ] Configure CORS middleware
  - [ ] Configure helmet
  - [ ] Configure rate limiting
  - [ ] Test CORS with Postman
  - [ ] All tests passing
  - [ ] Commit + Push
- [ ] Day 2-3: Logging
  - [ ] Install Winston or Pino
  - [ ] Add logger to all operations
  - [ ] Add structured logging
  - [ ] Test log output
  - [ ] Commit + Push
- [ ] Day 4-5: Database Abstraction
  - [ ] Create PollRepository class
  - [ ] Migrate GET endpoints
  - [ ] Migrate POST endpoint
  - [ ] Migrate PUT endpoint
  - [ ] Migrate DELETE endpoint
  - [ ] Migrate vote endpoint
  - [ ] Create repository tests (20+)
  - [ ] All tests passing (60+)
  - [ ] Commit + Push

---

## 10. Conclusion

**Phase 2 Timeline:** 12 working days (2-3 weeks)

**Key Principle:** Migrate quickly on low-risk, high-value items. Plan extensively on high-risk items.

**Expected Outcome:** 
- ✅ Stable, validated API
- ✅ Proper error handling
- ✅ Basic security controls
- ✅ 60+ test coverage
- ✅ Clean architecture foundation

**Next Phase (Phase 3):** Advanced features (auth, TypeScript, persistence)

---

**Document Version:** 1.0  
**Last Updated:** January 1, 2026  
**Status:** Ready for Implementation  
**Branch:** `migration-phase2`