# 🎓 JS DAILY PRACTICE – DAY-284

📅 **Goal:** Test-Driven Development (TDD) Practice Engine
🎯 **Focus:** Red-Green-Refactor Cycle • Write Test First • Minimal Implementation • Incremental Development • TDD Workflow

---

## ⚠️ General Rules

- Solve every problem using a **function**.
- **Return** the result (❌ do not use `console.log` inside the function).
- Proper **input validation** is mandatory (check types and ranges).
- If input is invalid → return `"Invalid Input"`.

---

## 🧩 PROBLEM–01: 🔴🟢🔵 TDD Cycle Engine

⚠️ **Function Name:** `createTDDCycleEngine()`

| Input      | `config` (object)      |
| :--------- | :--------------------- |
| **Output** | object (TDD cycle API) |

**Rules:**

`config` object:

- `featureName` (string)
- `enforceOrder` (boolean) — enforce Red→Green→Refactor order strictly
- `trackCycles` (boolean) — track each complete cycle

**TDD Cycle Engine API (returned object):**

- `red(testName, testFn)` → writes failing test (Red phase):
  - Verifies test FAILS before implementation
  - Returns `{ phase: "red", testName, failed: boolean, reason }`
- `green(implementationFn)` → writes minimal implementation (Green phase):
  - Verifies all red-phase tests now PASS
  - Returns `{ phase: "green", testsPassing, testsTotal, allGreen }`
- `refactor(refactoredFn, testsFn)` → refactors while keeping tests green (Refactor phase):
  - Runs tests against refactored implementation
  - Returns `{ phase: "refactor", allStillGreen, improved, cycleComplete }`
- `getCycles()` → returns all completed Red→Green→Refactor cycles
- `getCurrentPhase()` → returns `"red"` | `"green"` | `"refactor"` | `"idle"`
- `getProgress()` → returns `{ feature, totalCycles, currentPhase, testsWritten, testsGreen }`
- `getReport()` → returns `{ featureName, cycles, avgCycleLength, testCount, refactorCount }`

| Challenge 📢 | Return TDD cycle engine. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------- |

**Sample Input & Output:**

- `const engine = createTDDCycleEngine({ featureName: "String Reverser", enforceOrder: true, trackCycles: true })`
- `engine.red("reverses a string", (expect) => { expect(reverse("hello")).toBe("olleh") })` ➔
  `{ phase: "red", testName: "reverses a string", failed: true, reason: "reverse is not defined" }`

- `engine.red("handles empty string", (expect) => { expect(reverse("")).toBe("") })` ➔
  `{ phase: "red", testName: "handles empty string", failed: true, reason: "reverse is not defined" }`

- `engine.green((input) => input.split("").reverse().join(""))` ➔
  `{ phase: "green", testsPassing: 2, testsTotal: 2, allGreen: true }`

- `engine.refactor((input) => [...input].reverse().join(""), null)` ➔
  `{ phase: "refactor", allStillGreen: true, improved: true, cycleComplete: true }`

- `engine.getCycles()` ➔
  `[{ cycleId: 1, tests: ["reverses a string", "handles empty string"], green: true, refactored: true }]`

- `engine.getProgress()` ➔ `{ feature: "String Reverser", totalCycles: 1, currentPhase: "idle", testsWritten: 2, testsGreen: 2 }`
-
- `engine.getReport()` ➔ `{ featureName: "String Reverser", cycles: 1, avgCycleLength: 3, testCount: 2, refactorCount: 1 }`

---

## 🧩 PROBLEM–02: 📋 TDD Test-First Specification Engine

⚠️ **Function Name:** `createTestFirstEngine()`

| Input      | `config` (object)       |
| :--------- | :---------------------- |
| **Output** | object (test-first API) |

**Rules:**

`config` object:

- `moduleName` (string)
- `requireFailingFirst` (boolean) — force writing failing test before implementation
- `minTestsPerFeature` (number) — minimum tests before marking feature complete

**Test-First Engine API (returned object):**

- `specify(featureName, specs[])` → writes specifications as tests before implementation:
  - Each spec: `{ description, input, expectedOutput, edgeCase: boolean }`
  - Returns `{ feature, specsWritten, allFailing, ready }`
- `implement(featureName, implementationFn)` → provides implementation to make specs pass
  - Returns `{ feature, specsPassing, specsTotal, complete, failingSpecs[] }`
- `addSpec(featureName, spec)` → adds new spec to existing feature (forces re-test)
- `getFailingSpecs(featureName)` → returns all currently failing specs
- `getPassingSpecs(featureName)` → returns all currently passing specs
- `isComplete(featureName)` → returns `{ complete, reason, passRate }`
- `generateTestFile(featureName)` → returns test file string representation
- `getReport()` → returns `{ moduleName, features, totalSpecs, passing, failing, complete }`

| Challenge 📢 | Return test-first engine. If config invalid → `"Invalid Input"` |
| :----------- | :-------------------------------------------------------------- |

**Sample Input & Output:**

- `const engine = createTestFirstEngine({ moduleName: "Calculator", requireFailingFirst: true, minTestsPerFeature: 3 })`
- `engine.specify("addition", [`
  `{ description: "adds two positive numbers", input: [2, 3], expectedOutput: 5, edgeCase: false },`
  `{ description: "adds negative numbers", input: [-1, -2], expectedOutput: -3, edgeCase: false },`
  `{ description: "adds zero", input: [0, 5], expectedOutput: 5, edgeCase: true },`
  `{ description: "handles large numbers", input: [999999, 1], expectedOutput: 1000000, edgeCase: true }`
  `])` ➔
  `{ feature: "addition", specsWritten: 4, allFailing: true, ready: true }`

- `engine.implement("addition", (a, b) => a + b)` ➔
  `{ feature: "addition", specsPassing: 4, specsTotal: 4, complete: true, failingSpecs: [] }`

- `engine.addSpec("addition", { description: "handles NaN", input: [NaN, 5], expectedOutput: "Invalid Input", edgeCase: true })`
-
- `engine.getFailingSpecs("addition")` ➔ `[{ description: "handles NaN", input: [NaN, 5], expectedOutput: "Invalid Input" }]`
-
- `engine.isComplete("addition")` ➔ `{ complete: false, reason: "1 spec failing", passRate: "80.00%" }`
-
- `engine.getReport()` ➔ `{ moduleName: "Calculator", features: 1, totalSpecs: 5, passing: 4, failing: 1, complete: 0 }`

---

## 🧩 PROBLEM–03: 🏗️ Incremental TDD Builder Engine

⚠️ **Function Name:** `createIncrementalTDDEngine()`

| Input      | `config` (object)            |
| :--------- | :--------------------------- |
| **Output** | object (incremental TDD API) |

**Rules:**

`config` object:

- `featureName` (string)
- `incrementSize` → `"tiny"` | `"small"` | `"medium"` — how big each TDD increment is:
  - `"tiny"` → 1 test per increment
  - `"small"` → 2-3 tests per increment
  - `"medium"` → 4-5 tests per increment

**Incremental TDD Engine API (returned object):**

- `addIncrement(tests[], implementation)` → adds one TDD increment:
  - Verifies tests fail first, then implementation makes them pass
  - Returns `{ incrementId, tests, passed, failed, implementationAdded }`
- `runIncrement(incrementId)` → re-runs specific increment
  - Returns `{ incrementId, status, results[] }`
- `getIncrements()` → returns all increments with their status
- `buildFeature()` → combines all increment implementations into final feature
  - Returns `{ featureName, totalIncrements, totalTests, finalImplementation: "combined" }`
- `rollback(incrementId)` → rolls back to state before given increment
  - Returns `{ rolledBackTo, removedIncrements, testsRemoved }`
- `getTimeline()` → returns development timeline:
  - `[{ incrementId, testsAdded, passed, timestamp }]`
- `getReport()` → returns `{ featureName, totalIncrements, totalTests, passRate, avgTestsPerIncrement }`

| Challenge 📢 | Return incremental TDD engine. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------------- |

**Sample Input & Output:**

- `const engine = createIncrementalTDDEngine({ featureName: "Shopping Cart", incrementSize: "small" })`
-
- `engine.addIncrement([`
  `{ name: "empty cart has 0 items", test: (cart) => cart.items.length === 0 },`
  `{ name: "empty cart has 0 total", test: (cart) => cart.total === 0 }`
  `], () => ({ items: [], total: 0 }))` ➔
  `{ incrementId: 1, tests: 2, passed: 2, failed: 0, implementationAdded: true }`

- `engine.addIncrement([`
  `{ name: "add item increases count", test: (cart) => { cart.addItem({ name: "Laptop", price: 50000 }); return cart.items.length === 1; } },`
  `{ name: "add item updates total", test: (cart) => cart.total === 50000 }`
  `], (cart) => { cart.addItem = (item) => { cart.items.push(item); cart.total += item.price; }; return cart; })` ➔
  `{ incrementId: 2, tests: 2, passed: 2, failed: 0, implementationAdded: true }`

- `engine.buildFeature()` ➔
  `{ featureName: "Shopping Cart", totalIncrements: 2, totalTests: 4, finalImplementation: "combined" }`

- `engine.getTimeline()` ➔
  `[{ incrementId: 1, testsAdded: 2, passed: 2, timestamp: 1 }, { incrementId: 2, testsAdded: 2, passed: 2, timestamp: 2 }]`

- `engine.getReport()` ➔ `{ featureName: "Shopping Cart", totalIncrements: 2, totalTests: 4, passRate: "100.00%", avgTestsPerIncrement: 2 }`

---

## 🧩 PROBLEM–04: 🔄 Refactoring Safety Net Engine

⚠️ **Function Name:** `createRefactoringSafetyNet()`

| Input      | `config` (object)       |
| :--------- | :---------------------- |
| **Output** | object (safety net API) |

**Rules:**

`config` object:

- `moduleName` (string)
- `coverage` (object): `{ statements, branches, functions, lines }` — required coverage % before refactor allowed
- `snapshotBehavior` (boolean) — capture behavior snapshots before refactoring

**Refactoring Safety Net API (returned object):**

- `captureBaseline(fnName, fn, testCases[])` → captures baseline behavior:
  - Runs `fn` on all `testCases`, stores results as golden master
  - Returns `{ fnName, testCases, baseline, captured }`
- `allowRefactor(fnName)` → checks if coverage threshold met before allowing refactor
  - Returns `{ allowed, coverage, thresholds, gaps[] }`
- `refactor(fnName, newFn)` → applies refactoring and verifies behavior unchanged:
  - Runs new implementation against baseline
  - Returns `{ safe, fnName, regressions[], behaviorPreserved, coverageAfter }`
- `compareSnapshots(fnName)` → compares before/after refactor snapshots
  - Returns `{ identical, differences[], addedBehavior[], removedBehavior[] }`
- `undoRefactor(fnName)` → reverts to original implementation
  - Returns `{ reverted, fnName }`
- `getRefactorHistory(fnName)` → returns all refactoring attempts
- `getReport()` → returns `{ module, totalRefactors, safe, unsafe, revertCount, avgCoverageGain }`

| Challenge 📢 | Return safety net API. If config invalid → `"Invalid Input"` |
| :----------- | :----------------------------------------------------------- |

**Sample Input & Output:**

- `const net = createRefactoringSafetyNet({ moduleName: "MathUtils", coverage: { statements: 80, branches: 75, functions: 90, lines: 80 }, snapshotBehavior: true })`
-
- `net.captureBaseline("add", (a, b) => a + b, [{ input: [1, 2], expected: 3 }, { input: [-1, 1], expected: 0 }, { input: [0, 0], expected: 0 }])` ➔
  `{ fnName: "add", testCases: 3, baseline: [3, 0, 0], captured: true }`

- `net.allowRefactor("add")` ➔
  `{ allowed: true, coverage: { statements: 100, branches: 100, functions: 100, lines: 100 }, thresholds: { statements: 80, branches: 75, functions: 90, lines: 80 }, gaps: [] }`

- `net.refactor("add", (a, b) => { if (typeof a !== "number" || typeof b !== "number") return "Invalid Input"; return a + b; })` ➔
  `{ safe: true, fnName: "add", regressions: [], behaviorPreserved: true, coverageAfter: { statements: 100, branches: 100, functions: 100, lines: 100 } }`

- `net.compareSnapshots("add")` ➔
  `{ identical: true, differences: [], addedBehavior: [], removedBehavior: [] }`

- `net.getReport()` ➔ `{ module: "MathUtils", totalRefactors: 1, safe: 1, unsafe: 0, revertCount: 0, avgCoverageGain: 0 }`

---

## 🧩 PROBLEM–05: 🏆 Full TDD Workflow Engine

⚠️ **Function Name:** `createFullTDDWorkflow()`

| Input      | `config` (object)     |
| :--------- | :-------------------- |
| **Output** | object (full TDD API) |

**Rules:**

`config` object:

- `projectName` (string)
- `methodology` → `"classic"` | `"london"` | `"bdd"`
  - `"classic"` → inside-out, real objects
  - `"london"` → outside-in, mocks everything
  - `"bdd"` → behavior-driven, Given/When/Then
- `minCoverage` (number) — minimum coverage % required

**Full TDD Workflow combines ALL TDD concepts:**

- **Specification Phase** → define what to build
- **Red Phase** → write failing tests
- **Green Phase** → minimal implementation
- **Refactor Phase** → clean up
- **Coverage Check** → verify coverage
- **Regression Guard** → protect against regressions

**Full TDD API (returned object):**

- `startFeature(featureName)` → begins new feature TDD cycle
- `given(context, setupFn)` → BDD-style setup (or ignored for classic)
- `when(action, actionFn)` → BDD-style action
- `then(assertion, assertFn)` → BDD-style assertion
- `writeTest(name, testFn)` → writes failing test (Red)
- `implement(fn)` → minimal implementation (Green)
- `refactor(fn)` → refactored version (Refactor)
- `checkCoverage()` → returns coverage status
- `completeFeature()` → finalizes feature, runs all tests, checks coverage
  - Returns `{ feature, passed, coverage, meetsMinimum, cycles, ready }`
- `getProjectReport()` → returns complete TDD project report:
  - `{ projectName, methodology, features, totalTests, coverage, cycles, passRate }`

| Challenge 📢 | Return full TDD workflow. If config invalid → `"Invalid Input"` |
| :----------- | :-------------------------------------------------------------- |

**Sample Input & Output:**

- `const workflow = createFullTDDWorkflow({ projectName: "BankApp", methodology: "bdd", minCoverage: 80 })`
-
- `workflow.startFeature("Deposit Money")`
-
- `workflow.given("account with balance 1000", () => ({ balance: 1000 }))`
-
- `workflow.when("deposit 500", (account) => { account.balance += 500; return account; })`
-
- `workflow.then("balance should be 1500", (account) => account.balance === 1500)`
-
- `workflow.writeTest("deposit increases balance", (expect) => {`
  `const acc = { balance: 1000 }; acc.balance += 500; expect(acc.balance).toBe(1500);`
  `})` ➔ `{ phase: "red", testName: "deposit increases balance", failed: true }`

- `workflow.implement((account, amount) => { if (amount <= 0) return "Invalid Input"; account.balance += amount; return account; })`
  ➔ `{ phase: "green", testsPassing: 1, allGreen: true }`

- `workflow.refactor((account, amount) => { if (typeof amount !== "number" || amount <= 0) return "Invalid Input"; return { ...account, balance: account.balance + amount }; })`
  ➔ `{ phase: "refactor", allStillGreen: true, cycleComplete: true }`

- `workflow.completeFeature()` ➔
  `{`
  `feature: "Deposit Money",`
  `passed: true,`
  `coverage: { statements: 90, branches: 85, functions: 100, lines: 90 },`
  `meetsMinimum: true,`
  `cycles: 1,`
  `ready: true`
  `}`

- `workflow.getProjectReport()` ➔
  `{`
  `projectName: "BankApp",`
  `methodology: "bdd",`
  `features: ["Deposit Money"],`
  `totalTests: 1,`
  `coverage: { statements: 90, branches: 85, functions: 100, lines: 90 },`
  `cycles: 1,`
  `passRate: "100.00%"`
  `}`

---
