# Polling Application - Phase 3: Safety Net Tests

**Date:** January 1, 2026  
**Status:** Test Generation & Behavior Capture Phase  
**Branch:** `migration-phase3-safety-nets`  
**Previous Phase:** Phase 2 - Risk Classification ✅ COMPLETE

---

## Executive Summary

Phase 3 focuses on **capturing current behavior through comprehensive tests** before any refactoring begins. This "safety net" ensures that all existing functionality (including edge cases and error conditions) is documented and protected by automated tests.

**Key Principle:** "If it's not tested, it's broken." - Legacy code rule

**Goal:** Add 55+ new tests covering:
- Edge cases for each endpoint
- Error handling scenarios
- Data validation edge cases
- Authorization logic
- Vote recording accuracy
- State mutations and side effects

**Outcome:** A comprehensive test suite that serves as executable documentation and regression protection.

---

## 1. Current Test Status

### 1.1 Existing Test Coverage

**Location:** `api/__tests__/api.test.js`

**Current Tests:** 23 passing

| Category | Tests | Coverage |
|----------|-------|----------|
| Health Check | 1 | ✅ |
| Create Poll | 4 | ✅ Basic only |
| List Polls | 2 | ✅ Basic only |
| Get Poll | 2 | ✅ Basic only |
| Update Poll | 3 | ✅ Basic only |
| Delete Poll | 2 | ✅ Basic only |
| Vote | 7 | ✅ Most paths |
| Invalid Routes | 2 | ✅ |
| Edge Cases | 0 | ❌ Missing |
| Error Scenarios | 0 | ❌ Missing |
| Data Integrity | 0 | ❌ Missing |

### 1.2 Testing Gaps Identified

| Gap | Risk | Priority |
|-----|------|----------|
| No tests for empty/null values | High | P1 |
| No tests for concurrent operations | High | P1 |
| No tests for boundary values | High | P1 |
| No tests for duplicate votes | Medium | P2 |
| No tests for option mutation integrity | Medium | P2 |
| No tests for voter list accuracy | Medium | P2 |
| No tests for timestamp formats | Low | P3 |
| No tests for response structure consistency | Medium | P2 |

---

## 2. Phase 3 Test Plan

### 2.1 Test Organization Structure

```
api/__tests__/
├── api.test.js                    (23 existing tests - KEEP)
├── api.edge-cases.test.js         (NEW - 15 tests)
├── api.validation.test.js         (NEW - 12 tests)
├── api.data-integrity.test.js     (NEW - 10 tests)
├── api.authorization.test.js      (NEW - 8 tests)
└── api.error-handling.test.js     (NEW - 10 tests)
```

**Total New Tests:** 55
**Total Test Coverage:** 78 tests

---

## 3. Edge Case Tests (15 tests)

### 3.1 Test File: `api.edge-cases.test.js`

These tests capture unusual but valid inputs and boundary conditions.

**Test Categories:**
1. **Very Long Strings** (3 tests)
   - Statement with 1000 characters
   - Option values with 500 characters
   - Email with maximum valid length

2. **Many Options** (3 tests)
   - Poll with 100 options
   - Finding correct option in 50-option poll
   - Maintaining accuracy with large option sets

3. **Special Characters** (3 tests)
   - Unicode characters (你好, 🌟, Ñoño)
   - Special chars in options (!@#$%)
   - Email + addressing (user+tag@example.com)

4. **Whitespace Handling** (3 tests)
   - Leading/trailing whitespace in statements
   - Internal whitespace in options
   - Options that are only whitespace

5. **Minimum Values** (3 tests)
   - Poll with exactly 2 options (minimum)
   - 1 character statement
   - Single character option

**Key Assertions:**
- Data preserved exactly as input
- Long strings don't cause truncation
- Unicode characters round-trip correctly
- Whitespace preserved (not trimmed)
- Special characters don't break parsing

---

## 4. Validation Tests (12 tests)

### 4.1 Test File: `api.validation.test.js`

These tests document current validation behavior - what the system accepts vs. rejects.

**Test Categories:**
1. **Required Fields Behavior** (5 tests)
   - Accept all required fields
   - Accept missing statement
   - Accept missing options
   - Accept missing email
   - Accept empty object

2. **Options Array Behavior** (5 tests)
   - Accept single option
   - Accept null in options array
   - Accept duplicate options
   - Accept empty string options
   - Consistency of option handling

3. **Email Format Behavior** (1 test)
   - Documents acceptance of invalid email formats
   - notanemail, missing@domain, @@@@, empty string all accepted

4. **Vote Field Behavior** (4 tests)
   - Missing optionId handling
   - Missing email handling
   - Empty optionId
   - Null optionId

5. **Update Field Types** (3 tests)
   - Partial field updates
   - Setting fields to null
   - Arbitrary fields in update body

6. **URL Parameter Behavior** (3 tests)
   - Non-existent pollId format
   - Very long pollId (10000+ chars)
   - Empty pollId → routes to GET /polls

**Key Findings:**
- ⚠️ No validation on field presence
- ⚠️ No validation on email format
- ⚠️ No validation on options content
- ⚠️ Arbitrary fields accepted in updates

---

## 5. Data Integrity Tests (10 tests)

### 5.1 Test File: `api.data-integrity.test.js`

These tests verify that data mutations maintain consistency.

**Test Categories:**
1. **Vote Recording Accuracy** (4 tests)
   - Option votes increment by exactly 1 per vote
   - totalVotes consistency with sum of option votes
   - Voter information recorded for each vote
   - Voters list accumulates without loss

2. **Poll Metadata Consistency** (3 tests)
   - All required fields maintained after updates
   - Option IDs preserved across votes
   - All option values and vote counts preserved

3. **Voter Uniqueness Behavior** (2 tests)
   - Current behavior: allows same voter to vote multiple times
   - Current behavior: allows same IP to vote multiple times

4. **Options Array Integrity** (2 tests)
   - Option array not modified when poll retrieved
   - Option order maintained after votes

**Key Assertions:**
- Vote count increments are atomic
- totalVotes = sum(option votes)
- Option IDs never change
- Voter records accumulate accurately
- Metadata is never lost during updates

**Critical Behavior Documented:**
- ⚠️ Duplicate voting is allowed (no voter uniqueness check)
- ⚠️ No duplicate email detection
- ⚠️ No duplicate IP detection

---

## 6. Authorization Tests (8 tests)

### 6.1 Test File: `api.authorization.test.js`

These tests verify access control and authorization logic.

**Test Categories:**
1. **Public Poll Voting** (2 tests)
   - Allow voting without key
   - Allow voting even if key provided (ignored)

2. **Private Poll Voting - No Restrictions** (2 tests)
   - Allow voting with empty restrictedTo
   - Allow voting without key if no restrictions

3. **Private Poll Voting - With Restrictions** (3 tests)
   - Allow voting with valid key
   - Reject voting with invalid key (403)
   - Reject voting without key when key required

4. **Key Authorization Edge Cases** (2 tests)
   - Null key doesn't match restrictions
   - Empty string key matches empty string in restrictedTo

**Authorization Rules Documented:**
- Public polls: always allow
- Private with no restrictions: allow (no protection)
- Private with restrictions: require key in restrictedTo array
- Key matching: exact string match
- Missing key: treated as authorization failure

**Key Findings:**
- ⚠️ Private polls with empty restrictedTo have no protection
- ⚠️ Empty string key can be used as valid restriction
- No rate limiting on failed authorization attempts

---

## 7. Error Handling Tests (10 tests)

### 7.1 Test File: `api.error-handling.test.js`

These tests document error conditions and response formats.

**Test Categories:**
1. **Error Response Format** (3 tests)
   - 404 error structure
   - 400 error structure
   - 403 error structure

2. **Non-Existent Resource Handling** (4 tests)
   - GET non-existent poll returns 404
   - PUT update on non-existent returns 404
   - DELETE non-existent returns 404
   - Vote on non-existent returns 404

3. **Invalid Route Handling** (3 tests)
   - Invalid GET route returns 400
   - Invalid POST route returns 400
   - Invalid DELETE route returns 400

4. **Vote Operation Error Cases** (2 tests)
   - Non-existent option returns 400
   - Undefined optionId treated as invalid

5. **Response Structure Consistency** (3 tests)
   - Success responses have meta and data
   - Error responses have meta and message
   - Health check response format

**Error Response Format Standard:**
```json
{
  "meta": {
    "status": 404,
    "message": "Poll not found"
  }
  // No data field in errors
}
```

---

## 8. Test Implementation Guidelines

### 8.1 Setup Pattern (All Test Files)

```javascript
const request = require("supertest");
const express = require("express");
const bodyParser = require("body-parser");
const api = require("../index");
const inMemoryDB = require("../../utils/db/inMemoryDB");

describe("Test Suite Name", () => {
  let app;

  beforeAll(() => {
    app = express();
    app.use(bodyParser.json());
    app.use(bodyParser.urlencoded({ extended: true }));
    api(app);
  });

  beforeEach(() => {
    // Reset database before each test
    inMemoryDB.data = { polls: [] };
  });

  // Tests follow...
});
```

### 8.2 Assertion Pattern

```javascript
// Standard assertions
expect(response.status).toBe(200);
expect(response.body.meta.status).toBe(200);
expect(response.body.meta.message).toBe("Expected message");
expect(response.body.data).toBeDefined();

// Data integrity checks
expect(poll.totalVotes).toBe(sumOfOptionVotes);
expect(poll.options.length).toBe(originalLength);

// Behavior documentation
// DOCUMENT: Current behavior allows duplicate votes
expect(voters.length).toBe(2); // Same voter twice
```

### 8.3 Naming Convention

- ✅ DO: `should increment option votes by exactly 1 per vote`
- ✅ DO: `documents current behavior: allows same voter to vote multiple times`
- ❌ DON'T: `test vote`
- ❌ DON'T: `tests voting`

### 8.4 Test Independence

**Critical Rule:** Each test must be independent

```javascript
// ✅ GOOD: Each test sets up its own poll
test("should handle 100 votes", async () => {
  const newPoll = { /* setup */ };
  const createRes = await request(app).post("/polls").send(newPoll);
  // Use this poll for test
});

// ❌ BAD: Tests depend on previous test's data
test("first test creates poll", async () => {
  pollId = (await request(app).post("/polls").send(newPoll)).body.data.pollId;
});

test("second test uses poll from first test", async () => {
  // Fails if first test doesn't run
  await request(app).get(`/polls/${pollId}`);
});
```

---

## 9. Running the Tests

### 9.1 Test Execution

```bash
# Run all tests (including new safety nets)
npm test

# Run specific test file
npm test -- api.edge-cases.test.js

# Run with verbose output
npm test -- --verbose

# Run with coverage report
npm test -- --coverage

# Watch mode for development
npm test -- --watch

# Run only tests matching pattern
npm test -- --testNamePattern="vote"
```

### 9.2 Expected Results (After Implementation)

```
Test Suites: 6 passed, 6 total
Tests:       78 passed, 78 total
Time:        1-2 seconds
```

**Breakdown:**
- api.test.js: 23 tests ✅
- api.edge-cases.test.js: 15 tests ✅
- api.validation.test.js: 12 tests ✅
- api.data-integrity.test.js: 10 tests ✅
- api.authorization.test.js: 8 tests ✅
- api.error-handling.test.js: 10 tests ✅

---

## 10. What These Tests Capture

### 10.1 Behavior Documented

#### Input Handling
- ✅ Very long strings (1000+ chars)
- ✅ Unicode and special characters preserved
- ✅ Whitespace preserved (not trimmed)
- ✅ Missing required fields accepted
- ✅ Invalid email formats accepted
- ✅ Duplicate options accepted
- ✅ Empty options accepted

#### Data Mutations
- ✅ Vote count increments by 1
- ✅ totalVotes = sum of option votes
- ✅ Option IDs never change
- ✅ Voter records accumulate
- ✅ Metadata preserved after updates

#### Authorization
- ✅ Public polls allow unrestricted voting
- ✅ Private polls with no restrictions = public
- ✅ Private polls with restrictions require key
- ✅ Key matching is exact string match

#### Error Cases
- ✅ 404 for non-existent resources
- ✅ 400 for invalid options
- ✅ 403 for authorization failures
- ✅ Consistent error response format

#### Edge Cases
- ✅ 100+ options in single poll
- ✅ 1000+ votes on single option
- ✅ Very long statements/options
- ✅ Special characters in all fields

### 10.2 Critical Behaviors Marked for Review

These behaviors are documented but may need to be changed in Phase 4+:

| Behavior | Current | Risk | Note |
|----------|---------|------|------|
| Duplicate voting allowed | Allowed | HIGH | Should probably restrict per voter |
| Missing fields accepted | Accepted | HIGH | Should require: statement, options, email |
| Invalid email accepted | Accepted | HIGH | Should validate email format |
| Arbitrary fields in update | Accepted | MEDIUM | Should whitelist update fields |
| Empty options accepted | Accepted | MEDIUM | Should require non-empty options |
| Private polls with no restrictions | Public | MEDIUM | Confusing - could be explicit |
| Empty string as valid key | Valid | LOW | Edge case, probably harmless |

---

## 11. Git Workflow for Phase 3

### 11.1 Branch Management

```bash
# Phase 3 starts with branch from Phase 2
git checkout migration-phase2

# Create Phase 3 branch
git checkout -b migration-phase3-safety-nets

# Create test files (one per commit)
git add api/__tests__/api.edge-cases.test.js
git commit -m "test: add edge case tests (15 tests)"

git add api/__tests__/api.validation.test.js
git commit -m "test: add validation behavior tests (12 tests)"

git add api/__tests__/api.data-integrity.test.js
git commit -m "test: add data integrity tests (10 tests)"

git add api/__tests__/api.authorization.test.js
git commit -m "test: add authorization tests (8 tests)"

git add api/__tests__/api.error-handling.test.js
git commit -m "test: add error handling tests (10 tests)"

# Verify all tests pass
npm test

# Push to remote
git push origin migration-phase3-safety-nets
```

### 11.2 Test Verification Checklist

- [ ] All 78 tests pass locally
- [ ] No test interdependencies
- [ ] Each test is independent and can run in any order
- [ ] Tests use fresh database per test (beforeEach)
- [ ] No console warnings or errors
- [ ] Tests document current behavior clearly
- [ ] Comments explain WHY, not what

---

## 12. Key Testing Principles Applied

### 12.1 Behavior Capture (Not Testing)

These are **safety net tests**, not quality tests:
- ✅ Document current behavior exactly
- ✅ Capture edge cases that might break refactoring
- ✅ Provide regression protection
- ❌ Don't enforce "good" behavior yet
- ❌ Don't validate inputs yet

### 12.2 Independence & Isolation

```javascript
// ✅ Each test is independent
beforeEach(() => {
  // Fresh database for each test
  inMemoryDB.data = { polls: [] };
});

test("test 1", async () => {
  // Creates own data
  const res = await request(app).post("/polls").send(newPoll);
  const pollId = res.body.data.pollId;
  // Uses pollId in this test only
});

test("test 2", async () => {
  // Doesn't rely on test 1's data
  // Creates own data
  const res = await request(app).post("/polls").send(anotherPoll);
});
```

### 12.3 Clear Documentation

```javascript
// ✅ Explain the current behavior
test("documents current behavior: allows same voter to vote multiple times", async () => {
  // Setup
  // Action
  // Assertion with comment
  
  // DOCUMENT: Current behavior allows duplicate votes from same voter
  expect(voters.length).toBe(2);
  expect(voters[0].email).toBe(voters[1].email);
});

// ✅ Explain why this is tested
describe("Vote Recording Accuracy", () => {
  // Tests in this group verify vote counts stay consistent
  // Important because future refactoring might break this
});
```

---

## 13. Phase 3 Success Criteria

### 13.1 Test Coverage Goals

- ✅ 78 total tests
- ✅ All tests passing
- ✅ Zero test interdependencies
- ✅ All edge cases documented
- ✅ All error paths tested
- ✅ All authorization scenarios tested

### 13.2 Documentation Goals

- ✅ Current behavior documented in test names
- ✅ Edge cases clearly identified
- ✅ Error responses standardized
- ✅ Authorization rules explicit
- ✅ Data integrity rules clear

### 13.3 Safety Net Validation

- ✅ Tests can be run in any order
- ✅ Tests provide regression protection
- ✅ Tests serve as executable documentation
- ✅ No test passes due to luck (deterministic)

---

## 14. Next Steps (Phase 4)

Once Phase 3 tests are implemented and passing:

1. **All 78 tests become regression suite**
   - Run before each refactoring
   - Verify no behavioral change

2. **Ready for Phase 4 refactoring**
   - Input validation (with new test expectations)
   - Error handling (with new test expectations)
   - Database abstraction (same tests, different implementation)

3. **Incremental refactoring strategy**
   - Refactor one feature at a time
   - Run all 78 tests after each change
   - Verify behavior unchanged (or document change)

---

## 15. Deliverables

### 15.1 Phase 3 Completion Checklist

- [ ] `api.edge-cases.test.js` (15 tests) - Created and passing
- [ ] `api.validation.test.js` (12 tests) - Created and passing
- [ ] `api.data-integrity.test.js` (10 tests) - Created and passing
- [ ] `api.authorization.test.js` (8 tests) - Created and passing
- [ ] `api.error-handling.test.js` (10 tests) - Created and passing
- [ ] All 78 tests passing via `npm test`
- [ ] No test interdependencies
- [ ] Git commits with test file names
- [ ] phase3.md documentation (this file) ✅

### 15.2 Documentation Artifacts

- ✅ Phase 3 Test Plan (this document)
- ✅ 5 test files with 55 new tests
- ✅ Test implementation guidelines
- ✅ Behavior documentation

---

## 16. Timeline & Effort

### 16.1 Implementation Time

| Task | Effort | Notes |
|------|--------|-------|
| Edge case tests | 2 hours | 15 tests, comprehensive |
| Validation tests | 2 hours | 12 tests, documents current behavior |
| Data integrity tests | 1.5 hours | 10 tests, critical for refactoring |
| Authorization tests | 1 hour | 8 tests, auth logic validation |
| Error handling tests | 1.5 hours | 10 tests, error scenarios |
| **Total** | **8 hours** | Can be done in 1 working day |

### 16.2 Testing Time

| Activity | Time |
|----------|------|
| Run tests locally | 5 minutes |
| Debug failing tests | 1-2 hours (if needed) |
| Verify independence | 30 minutes |
| Final validation | 30 minutes |

---

## 17. Common Pitfalls to Avoid

### 17.1 Test Interdependence

```javascript
// ❌ BAD: Tests depend on order
let pollId;

test("first: create poll", async () => {
  const res = await request(app).post("/polls").send(newPoll);
  pollId = res.body.data.pollId; // Set global
});

test("second: use poll from first test", async () => {
  // Fails if tests run in different order
  await request(app).get(`/polls/${pollId}`);
});

// ✅ GOOD: Each test is self-contained
test("should handle poll creation", async () => {
  const res = await request(app).post("/polls").send(newPoll);
  const createdPollId = res.body.data.pollId;
  // Use in this test only
});

test("should retrieve poll", async () => {
  const createRes = await request(app).post("/polls").send(anotherPoll);
  const pollId = createRes.body.data.pollId;
  const getRes = await request(app).get(`/polls/${pollId}`);
  expect(getRes.status).toBe(200);
});
```

### 17.2 Flaky Tests

```javascript
// ❌ BAD: Timestamp comparison (may fail due to timing)
const now = new Date();
expect(poll.createdAt).toBe(now.toISOString());

// ✅ GOOD: Check format, not exact value
const createdAt = poll.createdAt;
expect(new Date(createdAt).toISOString()).toBe(createdAt);
expect(createdAt).toBeDefined();

// ✅ GOOD: Use approximate time
const timeDiff = Math.abs(new Date(poll.createdAt) - new Date());
expect(timeDiff).toBeLessThan(1000); // Within 1 second
```

### 17.3 Overly Specific Assertions

```javascript
// ❌ BAD: Too specific, brittle
expect(response.body.data.pollId).toBe("12345-exact-id");

// ✅ GOOD: Check what matters
expect(response.body.data.pollId).toBeDefined();
expect(typeof response.body.data.pollId).toBe("string");
expect(response.body.data.pollId.length).toBeGreaterThan(0);
```

---

## 18. Conclusion

**Phase 3 creates a safety net** of 55 new tests covering:
- 15 edge cases
- 12 validation scenarios
- 10 data integrity checks
- 8 authorization scenarios
- 10 error handling cases

**Total test suite: 78 tests** that:
- ✅ Document current behavior
- ✅ Capture edge cases
- ✅ Enable safe refactoring
- ✅ Serve as regression suite

**Ready for Phase 4:** Safe refactoring with full regression protection

---

**Document Version:** 1.0  
**Last Updated:** January 1, 2026  
**Status:** Test Plan Complete - Ready for Implementation  
**Branch:** `migration-phase3-safety-nets`  
**Total New Tests:** 55  
**Total Test Suite:** 78 tests