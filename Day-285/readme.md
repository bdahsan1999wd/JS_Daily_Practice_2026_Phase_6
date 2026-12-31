# 🎓 JS DAILY PRACTICE – DAY-285

📅 **Goal:** Module 5 — Testing & Code Quality Mixed Revision & Mastery Test
🎯 **Focus:** Unit Testing • Error Paths • Mocking • Async Testing • Integration • TDD — All Combined

---

## ⚠️ General Rules

- Solve every problem using a **function**.
- **Return** the result (❌ do not use `console.log` inside the function).
- Proper **input validation** is mandatory (check types and ranges).
- If input is invalid → return `"Invalid Input"`.

---

## 🧩 PROBLEM–01: 🧪 Complete Test Framework Engine

⚠️ **Function Name:** `createCompleteTestFramework()`

| Input      | `config` (object)      |
| :--------- | :--------------------- |
| **Output** | object (framework API) |

**Rules:**

`config` object:

- `name` (string)
- `stopOnFail` (boolean)
- `coverage` (boolean)
- `timeout` (number)

**Complete Test Framework combines:**

- **Test Runner** → describe, it, skip, only
- **Assertions** → toBe, toEqual, toThrow, toContain, not
- **Lifecycle Hooks** → beforeAll, afterAll, beforeEach, afterEach
- **Mock System** → createMock, assertCalledWith, assertCalledTimes
- **Coverage Tracker** → tracks which code paths were hit

**Framework API (returned object):**

- `describe(name, fn)` → groups tests
- `it(name, fn)` → registers test
- `skip(name, fn)` → skips test
- `only(name, fn)` → runs only this test
- `beforeAll(fn)` / `afterAll(fn)` / `beforeEach(fn)` / `afterEach(fn)` → lifecycle
- `expect(value)` → assertion chain
- `mock(name, returnValue)` → creates mock function
- `run()` → executes all tests
  - Returns `{ total, passed, failed, skipped, coverage, duration, results[] }`
- `getReport()` → returns `{ name, suites, tests, mocks, coverage, passRate }`

| Challenge 📢 | Return framework API. If config invalid → `"Invalid Input"` |
| :----------- | :---------------------------------------------------------- |

**Sample Input & Output:**

- `const fw = createCompleteTestFramework({ name: "AppTestSuite", stopOnFail: false, coverage: true, timeout: 100 })`
- `const mockDB = fw.mock("database", { find: () => [{ id: 1 }] })`
- `fw.beforeAll(() => "global setup")`
- `fw.describe("UserService", () => {`
  `fw.beforeEach(() => "reset state")`
  `fw.it("finds users", (expect) => {`
  `const result = mockDB.find()`
  `expect(result).toHaveLength(1)`
  `expect(result[0]).toEqual({ id: 1 })`
  `})`
  `fw.it("handles empty result", (expect) => {`
  `expect([]).toHaveLength(0)`
  `expect([]).toBeTruthy()`
  `})`
  `fw.skip("skipped test", (expect) => expect(false).toBe(true))`
  `})`
- `fw.run()` ➔
  `{`
  `total: 3,`
  `passed: 2,`
  `failed: 0,`
  `skipped: 1,`
  `coverage: { statements: 85, branches: 80, functions: 90, lines: 85 },`
  `duration: 6,`
  `results: [`
  `{ name: "finds users", status: "passed", suite: "UserService" },`
  `{ name: "handles empty result", status: "passed", suite: "UserService" },`
  `{ name: "skipped test", status: "skipped", suite: "UserService" }`
  `]`
  `}`

- `fw.getReport()` ➔ `{ name: "AppTestSuite", suites: 1, tests: 3, mocks: 1, coverage: 85, passRate: "100.00%" }`

---

## 🧩 PROBLEM–02: 🎭 Full Mock & Integration System

⚠️ **Function Name:** `buildMockIntegrationSystem()`

| Input      | `config` (object)             |
| :--------- | :---------------------------- |
| **Output** | object (mock integration API) |

**Rules:**

`config` object:

- `systemName` (string)
- `services` (array of strings) — real service names
- `isolationLevel` → `"unit"` | `"integration"` | `"e2e"`
  - `"unit"` → mock ALL dependencies
  - `"integration"` → mock only external (DB, API)
  - `"e2e"` → mock nothing (real implementations)

**Mock & Integration System combines:**

- **Mock Engine** → mock functions with call tracking
- **Stub Engine** → pre-programmed return values
- **Spy Engine** → wrap real with observation
- **Dependency Isolator** → inject mocks based on isolation level
- **Integration Tester** → test component interactions

**System API (returned object):**

- `setupService(name, implementation)` → registers service
- `mockService(name, mockImpl)` → mocks a service
- `spyService(name, method)` → spies on service method
- `runTest(testName, testFn)` → runs test with injected deps per isolation level
  - Returns `{ passed, testName, isolationLevel, mocksUsed[], spiesUsed[] }`
- `verifyInteractions(service1, service2, expectedCalls)` → verifies services interacted correctly
  - Returns `{ verified, interactions, expected, actual }`
- `getCallGraph()` → returns `{ nodes, edges }` showing service call relationships
- `getReport()` → returns `{ systemName, isolationLevel, services, mocked, spied, tests, passRate }`

| Challenge 📢 | Return mock integration system. If config invalid → `"Invalid Input"` |
| :----------- | :-------------------------------------------------------------------- |

**Sample Input & Output:**

- `const system = buildMockIntegrationSystem({ systemName: "OrderSystem", services: ["UserService", "OrderService", "PaymentService"], isolationLevel: "integration" })`
- `system.setupService("UserService", { findById: (id) => ({ id, name: "Rahim" }) })`
- `system.setupService("OrderService", { create: (data) => ({ orderId: 101, ...data }) })`
- `system.mockService("PaymentService", { charge: () => ({ success: true, txId: "TX001" }) })`
- `system.spyService("OrderService", "create")`
- `system.runTest("order creation flow", ({ UserService, OrderService, PaymentService }) => {`
  `const user = UserService.findById(1)`
  `const order = OrderService.create({ userId: user.id, total: 500 })`
  `const payment = PaymentService.charge(order.total)`
  `return payment.success`
  `})` ➔
  `{ passed: true, testName: "order creation flow", isolationLevel: "integration", mocksUsed: ["PaymentService"], spiesUsed: ["OrderService.create"] }`

- `system.verifyInteractions("OrderService", "PaymentService", 1)` ➔
  `{ verified: true, interactions: 1, expected: 1, actual: 1 }`

- `system.getReport()` ➔ `{ systemName: "OrderSystem", isolationLevel: "integration", services: 3, mocked: 1, spied: 1, tests: 1, passRate: "100.00%" }`

---

## 🧩 PROBLEM–03: ⏳ Async TDD Engine

⚠️ **Function Name:** `createAsyncTDDEngine()`

| Input      | `config` (object)      |
| :--------- | :--------------------- |
| **Output** | object (async TDD API) |

**Rules:**

`config` object:

- `featureName` (string)
- `timeout` (number) — ms per async test
- `retries` (number) — retries for flaky async tests

**Async TDD Engine combines:**

- **TDD Cycle** → Red→Green→Refactor for async code
- **Async Test Suite** → async test execution
- **Fake Timers** → control setTimeout/Promise timing
- **Retry Logic** → handle flaky tests
- **Promise Testing** → testResolves, testRejects

**Async TDD API (returned object):**

- `redAsync(testName, asyncTestFn)` → writes failing async test
  - Returns `{ phase: "red", testName, failed, reason }`
- `greenAsync(asyncImplementation)` → minimal async implementation
  - Returns `{ phase: "green", testsPassing, allGreen }`
- `refactorAsync(newAsyncImpl)` → refactored async version
  - Returns `{ phase: "refactor", allStillGreen, cycleComplete }`
- `testWithFakeTimers(testName, timerFn, advanceMs)` → tests timer-dependent async code
  - Returns `{ passed, testName, timersFired, result }`
- `testRetryBehavior(testName, fn, failTimes, expectedRetries)` → tests retry logic
  - Returns `{ passed, testName, retried, succeeded, attempts }`
- `testAsyncError(testName, fn, expectedError)` → tests async error handling
  - Returns `{ passed, testName, caughtError, matched }`
- `getReport()` → returns `{ featureName, cycles, asyncTests, timerTests, retryTests, passRate }`

| Challenge 📢 | Return async TDD engine. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------- |

**Sample Input & Output:**

- `const engine = createAsyncTDDEngine({ featureName: "Async User Fetcher", timeout: 100, retries: 3 })`
-
- `engine.redAsync("fetches user by id", async (expect) => { const user = await fetchUser(1); expect(user).toEqual({ id: 1, name: "Rahim" }) })` ➔
  `{ phase: "red", testName: "fetches user by id", failed: true, reason: "fetchUser is not defined" }`

- `engine.redAsync("rejects on invalid id", async (expect) => { try { await fetchUser(-1) } catch(e) { expect(e.message).toBe("Invalid ID") } })` ➔
  `{ phase: "red", testName: "rejects on invalid id", failed: true, reason: "fetchUser is not defined" }`

- `engine.greenAsync(async (id) => { if (id < 1) throw new Error("Invalid ID"); return Promise.resolve({ id, name: "Rahim" }) })` ➔
  `{ phase: "green", testsPassing: 2, allGreen: true }`

- `engine.testRetryBehavior("retries on network error", async (attempt) => attempt < 2 ? Promise.reject("Network Error") : Promise.resolve("ok"), 2, 2)` ➔
  `{ passed: true, testName: "retries on network error", retried: true, succeeded: true, attempts: 3 }`

- `engine.testAsyncError("throws on negative id", async () => { throw new Error("Invalid ID") }, "Invalid ID")` ➔
  `{ passed: true, testName: "throws on negative id", caughtError: "Invalid ID", matched: true }`

- `engine.getReport()` ➔ `{ featureName: "Async User Fetcher", cycles: 1, asyncTests: 4, timerTests: 0, retryTests: 1, passRate: "100.00%" }`

---

## 🧩 PROBLEM–04: 📊 Code Quality Analyzer Engine

⚠️ **Function Name:** `createCodeQualityAnalyzer()`

| Input      | `config` (object)             |
| :--------- | :---------------------------- |
| **Output** | object (quality analyzer API) |

**Rules:**

`config` object:

- `projectName` (string)
- `qualityGates` (object):
  - `minCoverage` (number)
  - `maxComplexity` (number) — cyclomatic complexity threshold
  - `minPassRate` (number) — minimum test pass rate %
  - `maxDuplication` (number) — max % code duplication
- `failOnGate` (boolean) — fail build if any gate not met

**Code Quality Analyzer combines:**

- **Coverage Analysis** → statement, branch, function, line coverage
- **Test Results** → pass/fail rates across all suites
- **Complexity Metrics** → cyclomatic complexity per function
- **Duplication Detection** → find repeated code patterns
- **Quality Gates** → enforce minimum standards

**Analyzer API (returned object):**

- `recordTestRun(suiteResults)` → records test suite results
- `recordCoverage(coverageData)` → records coverage metrics
- `recordComplexity(fnName, complexity)` → records function complexity
- `recordDuplication(blocks[])` → records duplicated code blocks
- `analyze()` → runs full quality analysis
  - Returns `{ passed, gates, metrics, recommendations }`
- `checkGates()` → returns `{ allPassed, failures[], warnings[] }`
- `generateBadge()` → returns quality badge: `"A"` | `"B"` | `"C"` | `"D"` | `"F"`
- `getReport()` → returns full quality report with all metrics and gate results

| Challenge 📢 | Return quality analyzer. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------- |

**Sample Input & Output:**

- `const analyzer = createCodeQualityAnalyzer({ projectName: "ShopApp", qualityGates: { minCoverage: 80, maxComplexity: 10, minPassRate: 95, maxDuplication: 5 }, failOnGate: true })`
- `analyzer.recordTestRun({ suite: "UserService", total: 20, passed: 19, failed: 1 })`
- `analyzer.recordTestRun({ suite: "OrderService", total: 15, passed: 15, failed: 0 })`
- `analyzer.recordCoverage({ statements: 87, branches: 82, functions: 91, lines: 88 })`
- `analyzer.recordComplexity("processOrder", 8)`
- `analyzer.recordComplexity("validateUser", 12)` _(exceeds threshold)_
- `analyzer.recordDuplication([{ block: "validation logic", lines: 15, occurrences: 3 }])`
-
- `analyzer.analyze()` ➔
  `{`
  `passed: false,`
  `gates: {`
  `coverage: { passed: true, actual: 87, threshold: 80 },`
  `complexity: { passed: false, violations: [{ fn: "validateUser", complexity: 12, max: 10 }] },`
  `passRate: { passed: true, actual: 97.14, threshold: 95 },`
  `duplication: { passed: true, actual: 3, threshold: 5 }`
  `},`
  `metrics: { totalTests: 35, passed: 34, coverage: 87, avgComplexity: 10 },`
  `recommendations: ["Refactor validateUser — complexity 12 exceeds limit of 10"]`
  `}`

- `analyzer.generateBadge()` ➔ `"B"`
-
- `analyzer.getReport()` ➔
  `{ projectName: "ShopApp", totalTests: 35, passRate: "97.14%", coverage: 87, avgComplexity: 10, duplication: "3%", badge: "B", gatesPassed: 3, gatesFailed: 1 }`

---

## 🧩 PROBLEM–05: 🏆 Testing Master System — All M5 Concepts Combined

⚠️ **Function Name:** `buildTestingMasterSystem()`

| Input      | `config` (object)   |
| :--------- | :------------------ |
| **Output** | object (master API) |

**Rules:**

`config` object:

- `projectName` (string)
- `methodology` → `"tdd"` | `"bdd"` | `"hybrid"`
- `coverage` (object): `{ min, target }`
- `environments` (array): `["unit", "integration", "e2e"]`

**Testing Master combines ALL M5 concepts:**

- **Unit Testing** → test runner, assertions, lifecycle hooks
- **Error Path Testing** → boundary values, exception testing
- **Mocking & Stubbing** → mock functions, stubs, spies, test doubles
- **Async Testing** → promise testing, fake timers, retry logic
- **Integration Testing** → service chains, data pipelines, E2E flows
- **TDD** → Red→Green→Refactor cycle, test-first, coverage gates

**Master API (returned object):**

- `unit.it(name, fn)` → unit test
- `unit.mock(name, val)` → create mock
- `unit.expect(val)` → assertion
- `errorPath.testBoundary(param, value, expectation)` → boundary test
- `errorPath.testThrows(name, input, message)` → exception test
- `async.testResolves(name, fn, expected)` → async test
- `async.testRetry(name, fn, maxRetries)` → retry test
- `integration.testFlow(name, steps[])` → integration flow
- `integration.testServiceChain(name, chain[])` → service chain
- `tdd.red(name, fn)` → TDD red phase
- `tdd.green(fn)` → TDD green phase
- `tdd.refactor(fn)` → TDD refactor phase
- `runAll()` → runs all tests across all environments
  - Returns `{ environments, total, passed, failed, coverage, duration }`
- `getMasterReport()` → returns comprehensive M5 mastery report

| Challenge 📢 | Return master API. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------- |

**Sample Input & Output:**

- `const master = buildTestingMasterSystem({ projectName: "BankApp", methodology: "tdd", coverage: { min: 80, target: 95 }, environments: ["unit", "integration", "e2e"] })`
- `master.tdd.red("deposit increases balance", (expect) => { expect(deposit({ balance: 1000 }, 500).balance).toBe(1500) })` ➔
  `{ phase: "red", failed: true }`

- `master.tdd.green((account, amount) => ({ ...account, balance: account.balance + amount }))` ➔
  `{ phase: "green", allGreen: true }`

- `master.unit.mock("PaymentGateway", { charge: () => ({ success: true }) })`
-
- `master.unit.it("processes payment", (expect) => { expect(master.unit.mock("PaymentGateway").charge(100)).toEqual({ success: true }) })`
-
- `master.errorPath.testBoundary("amount", -1, "invalid")` ➔ `{ param: "amount", value: -1, expectation: "invalid", passed: true }`
-
- `master.async.testResolves("fetches balance", () => Promise.resolve(1500), 1500)` ➔
  `{ passed: true, resolved: true, actual: 1500 }`

- `master.integration.testFlow("deposit flow", [{ component: "BankService", fn: (acc) => ({ ...acc, balance: acc.balance + 500 }), input: { balance: 1000 }, expectedOutput: { balance: 1500 } }])` ➔
  `{ passed: true, steps: 1, finalOutput: { balance: 1500 } }`

- `master.runAll()` ➔
  `{`
  `environments: ["unit", "integration", "e2e"],`
  `total: 6,`
  `passed: 6,`
  `failed: 0,`
  `coverage: { statements: 92, branches: 88, functions: 95, lines: 91 },`
  `duration: 12`
  `}`

- `master.getMasterReport()` ➔
  `{`
  `projectName: "BankApp",`
  `methodology: "tdd",`
  `totalTests: 6,`
  `passRate: "100.00%",`
  `coverage: 92,`
  `meetsMinimum: true,`
  `meetsTarget: false,`
  `tddCycles: 1,`
  `mocks: 1,`
  `environments: 3`
  `}`

---
