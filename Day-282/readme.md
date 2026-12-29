# 🎓 JS DAILY PRACTICE – DAY-282

📅 **Goal:** Async Testing Engine
🎯 **Focus:** Testing Promises • async/await Testing • Timeout Simulation • Retry Logic Testing • Parallel Async Testing • Error Handling in Async

---

## ⚠️ General Rules

- Solve every problem using a **function**.
- **Return** the result (❌ do not use `console.log` inside the function).
- Proper **input validation** is mandatory (check types and ranges).
- If input is invalid → return `"Invalid Input"`.

---

## 🧩 PROBLEM–01: ⏳ Promise Test Engine

⚠️ **Function Name:** `createPromiseTestEngine()`

| Input      | `config` (object)          |
| :--------- | :------------------------- |
| **Output** | object (promise test API)  |

**Rules:**

`config` object:

- `timeout` (number) — max ms to wait for promise resolution (simulated as ticks)
- `retries` (number) — number of retries on rejection
- `trackAll` (boolean) — track all promise resolutions

**Promise Test Engine API (returned object):**

- `testResolves(testName, promiseFn, expected)` → tests promise resolves with expected value
  - Returns `{ passed, testName, resolved, expected, actual, ticks }`
- `testRejects(testName, promiseFn, expectedError)` → tests promise rejects with expected error
  - Returns `{ passed, testName, rejected, expectedError, actualError }`
- `testResolvesWithin(testName, promiseFn, maxTicks)` → tests promise resolves within time limit
  - Returns `{ passed, testName, resolvedIn, limit, timedOut }`
- `testAllResolve(testName, promiseFns[])` → tests all promises resolve (like `Promise.all`)
  - Returns `{ passed, testName, results, failedCount }`
- `testRaceResolves(testName, promiseFns[], expectedWinner)` → tests which promise wins race
  - Returns `{ passed, testName, winner, expectedWinner }`
- `testRetryOnFailure(testName, promiseFn, maxRetries)` → tests retry behavior
  - Returns `{ passed, testName, attempts, finalResult, retriedCount }`
- `getReport()` → returns `{ totalTests, passed, failed, timedOut, retried }`

| Challenge 📢 | Return promise test API. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------- |

**Sample Input & Output:**

- `const engine = createPromiseTestEngine({ timeout: 100, retries: 3, trackAll: true })`
- `engine.testResolves("fetchUser resolves with user", () => Promise.resolve({ id: 1, name: "Rahim" }), { id: 1, name: "Rahim" })` ➔
  `{ passed: true, testName: "fetchUser resolves with user", resolved: true, expected: { id: 1, name: "Rahim" }, actual: { id: 1, name: "Rahim" }, ticks: 1 }`
- `engine.testRejects("fetchUser rejects on 404", () => Promise.reject(new Error("Not Found")), "Not Found")` ➔
  `{ passed: true, testName: "fetchUser rejects on 404", rejected: true, expectedError: "Not Found", actualError: "Not Found" }`
- `engine.testAllResolve("all APIs resolve", [() => Promise.resolve("a"), () => Promise.resolve("b"), () => Promise.resolve("c")])` ➔
  `{ passed: true, testName: "all APIs resolve", results: ["a", "b", "c"], failedCount: 0 }`
- `engine.testRaceResolves("fastest API wins", [() => Promise.resolve("slow"), () => Promise.resolve("fast")], "fast")` ➔
  `{ passed: false, testName: "fastest API wins", winner: "slow", expectedWinner: "fast" }`
- `let attempt = 0; engine.testRetryOnFailure("retries until success", () => { attempt++; return attempt < 3 ? Promise.reject("fail") : Promise.resolve("ok"); }, 3)` ➔
  `{ passed: true, testName: "retries until success", attempts: 3, finalResult: "ok", retriedCount: 2 }`
- `engine.getReport()` ➔ `{ totalTests: 5, passed: 4, failed: 1, timedOut: 0, retried: 1 }`

---

## 🧩 PROBLEM–02: ⚡ Async/Await Test Suite Engine

⚠️ **Function Name:** `createAsyncTestSuite()`

| Input      | `config` (object)          |
| :--------- | :------------------------- |
| **Output** | object (async suite API)   |

**Rules:**

`config` object:

- `suiteName` (string)
- `defaultTimeout` (number) — ticks before test times out
- `concurrency` (number) — how many async tests run simultaneously

**Async Test Suite API (returned object):**

- `it(testName, asyncFn, timeout)` → registers async test
  - `asyncFn` receives `expect` function, returns Promise
- `itConcurrent(testName, asyncFn)` → runs concurrently with other concurrent tests
- `beforeEach(asyncFn)` → async setup before each test
- `afterEach(asyncFn)` → async teardown after each test
- `run()` → executes all tests (sequential + concurrent batches)
  - Returns `{ total, passed, failed, timedOut, duration, results[] }`
- `testAsyncError(testName, asyncFn, expectedError)` → tests async function throws
  - Returns `{ passed, testName, caughtError, matched }`
- `testAsyncSequence(testName, steps[])` → tests ordered async steps:
  - Each step: `{ fn, expectedResult }`
  - Returns `{ passed, stepsTotal, stepsPassed, stepsFailed, log[] }`
- `getReport()` → returns `{ suiteName, totalTests, passed, failed, avgDuration }`

| Challenge 📢 | Return async suite API. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------ |

**Sample Input & Output:**

- `const suite = createAsyncTestSuite({ suiteName: "API Tests", defaultTimeout: 50, concurrency: 3 })`
- `suite.beforeEach(async () => "DB connected")`
- `suite.it("fetches user successfully", async (expect) => {`
  `const user = await Promise.resolve({ id: 1, name: "Rahim" })`
  `expect(user).toEqual({ id: 1, name: "Rahim" })`
  `})`
- `suite.it("handles network error", async (expect) => {`
  `try { await Promise.reject(new Error("Network Error")) }`
  `catch(e) { expect(e.message).toBe("Network Error") }`
  `})`
- `suite.testAsyncError("rejects on invalid id", async () => { throw new Error("Invalid ID") }, "Invalid ID")` ➔
  `{ passed: true, testName: "rejects on invalid id", caughtError: "Invalid ID", matched: true }`
- `suite.testAsyncSequence("login flow", [`
  `{ fn: async () => "authenticated", expectedResult: "authenticated" },`
  `{ fn: async () => ({ token: "abc123" }), expectedResult: { token: "abc123" } },`
  `{ fn: async () => "profile loaded", expectedResult: "profile loaded" }`
  `])` ➔
  `{ passed: true, stepsTotal: 3, stepsPassed: 3, stepsFailed: 0, log: [{ step: 1, passed: true }, { step: 2, passed: true }, { step: 3, passed: true }] }`
- `suite.run()` ➔
  `{ total: 2, passed: 2, failed: 0, timedOut: 0, duration: 4, results: [{ name: "fetches user successfully", status: "passed" }, { name: "handles network error", status: "passed" }] }`
- `suite.getReport()` ➔ `{ suiteName: "API Tests", totalTests: 2, passed: 2, failed: 0, avgDuration: 2 }`

---

## 🧩 PROBLEM–03: ⏰ Fake Timer Test Engine

⚠️ **Function Name:** `createFakeTimerEngine()`

| Input      | `config` (object)          |
| :--------- | :------------------------- |
| **Output** | object (fake timer API)    |

**Rules:**

`config` object:

- `startTime` (number) — initial simulated time (ms)
- `autoAdvance` (boolean) — automatically advance time when waiting
- `maxTicks` (number) — maximum ticks before forced stop

**Fake Timer Engine API (returned object):**

- `useFakeTimers()` → activates fake timer mode
- `useRealTimers()` → deactivates fake timers
- `advanceBy(ms)` → advances fake time by N ms, fires due timers
  - Returns `{ advancedTo, firedTimers[], pendingTimers[] }`
- `advanceToNext()` → advances to next scheduled timer
  - Returns `{ advancedTo, firedTimer }`
- `runAllTimers()` → runs all pending timers immediately
  - Returns `{ totalFired, order[], finalTime }`
- `runAllTicks()` → flushes all microtasks
- `testDebounce(fn, wait, callTimes[], expectedExecutions)` → tests debounced fn behavior
  - Returns `{ passed, calls, executions, expected, actual }`
- `testThrottle(fn, limit, callTimes[], expectedExecutions)` → tests throttled fn behavior
  - Returns `{ passed, calls, executions, expected, actual }`
- `getCurrentTime()` → returns current fake time
- `getReport()` → returns `{ startTime, currentTime, totalAdvanced, timersCreated, timersFired }`

| Challenge 📢 | Return fake timer engine API. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------------ |

**Sample Input & Output:**

- `const engine = createFakeTimerEngine({ startTime: 0, autoAdvance: false, maxTicks: 10000 })`
- `engine.useFakeTimers()`
- `engine.getCurrentTime()` ➔ `0`
- `engine.advanceBy(100)` ➔ `{ advancedTo: 100, firedTimers: [], pendingTimers: [] }`
- `engine.testDebounce((x) => x * 2, 300, [0, 100, 200, 250, 600], 1)` ➔
  `{ passed: true, calls: 5, executions: 1, expected: 1, actual: 1 }`
- `engine.testThrottle((x) => x, 200, [0, 50, 100, 200, 250, 400], 3)` ➔
  `{ passed: true, calls: 6, executions: 3, expected: 3, actual: 3 }`
- `engine.advanceBy(500)`
- `engine.getCurrentTime()` ➔ `600`
- `engine.getReport()` ➔ `{ startTime: 0, currentTime: 600, totalAdvanced: 600, timersCreated: 0, timersFired: 0 }`

---

## 🧩 PROBLEM–04: 🔄 Async Queue & Concurrency Test Engine

⚠️ **Function Name:** `createAsyncConcurrencyTester()`

| Input      | `config` (object)              |
| :--------- | :----------------------------- |
| **Output** | object (concurrency test API)  |

**Rules:**

`config` object:

- `maxConcurrent` (number) — max simultaneous async operations
- `queueSize` (number) — max items in queue
- `trackOrder` (boolean) — track resolution order

**Async Concurrency Tester API (returned object):**

- `testConcurrentLimit(testName, tasks[], limit)` → verifies max `limit` run simultaneously
  - Returns `{ passed, testName, peakConcurrency, limit, exceeded }`
- `testQueueDrain(testName, tasks[])` → tests all queued tasks eventually complete
  - Returns `{ passed, testName, total, completed, failed, drainTime }`
- `testOrderPreservation(testName, tasks[])` → tests results maintain input order
  - Returns `{ passed, testName, inputOrder, outputOrder, preserved }`
- `testBackpressure(testName, producerRate, consumerRate)` → tests backpressure handling:
  - If producer > consumer → queue fills up
  - Returns `{ passed, queueFilled, droppedItems, processedItems }`
- `testRaceCondition(testName, sharedState, tasks[])` → detects race condition bugs
  - Returns `{ passed, raceDetected, conflicts[], finalState }`
- `getReport()` → returns `{ totalTests, passed, failed, peakConcurrency, avgQueueDepth }`

| Challenge 📢 | Return concurrency tester API. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------------- |

**Sample Input & Output:**

- `const tester = createAsyncConcurrencyTester({ maxConcurrent: 3, queueSize: 10, trackOrder: true })`
- `const tasks = [1,2,3,4,5].map(i => () => Promise.resolve(i * 10))`
- `tester.testConcurrentLimit("max 3 run at once", tasks, 3)` ➔
  `{ passed: true, testName: "max 3 run at once", peakConcurrency: 3, limit: 3, exceeded: false }`
- `tester.testQueueDrain("all tasks complete", tasks)` ➔
  `{ passed: true, testName: "all tasks complete", total: 5, completed: 5, failed: 0, drainTime: 2 }`
- `tester.testOrderPreservation("results in order", tasks)` ➔
  `{ passed: true, testName: "results in order", inputOrder: [1,2,3,4,5], outputOrder: [10,20,30,40,50], preserved: true }`
- `tester.testBackpressure("producer faster than consumer", 10, 3)` ➔
  `{ passed: true, queueFilled: true, droppedItems: 0, processedItems: 10 }`
- `tester.getReport()` ➔ `{ totalTests: 4, passed: 4, failed: 0, peakConcurrency: 3, avgQueueDepth: 2 }`

---

## 🧩 PROBLEM–05: 🛡️ Async Error & Retry Test Engine

⚠️ **Function Name:** `createAsyncErrorTester()`

| Input      | `config` (object)           |
| :--------- | :--------------------------- |
| **Output** | object (async error API)     |

**Rules:**

`config` object:

- `maxRetries` (number)
- `backoffStrategy` → `"fixed"` | `"exponential"` | `"linear"`
- `backoffMs` (number) — base backoff time

**Backoff Strategies (simulated as tick counts):**

- `"fixed"` → always wait `backoffMs` ticks between retries
- `"linear"` → wait `backoffMs * attemptNumber` ticks
- `"exponential"` → wait `backoffMs * 2^(attemptNumber-1)` ticks

**Async Error Tester API (returned object):**

- `testRetry(testName, fn, expectSuccess)` → tests retry behavior:
  - `fn(attempt) → Promise` — receives attempt number
  - Returns `{ passed, testName, attempts, finalStatus, backoffPattern }`
- `testCircuitBreaker(testName, fn, threshold, resetAfter)` → tests circuit breaker:
  - After `threshold` failures → circuit opens (stops calling fn)
  - After `resetAfter` ticks → circuit half-opens (tries again)
  - Returns `{ passed, state, failureCount, openedAt, resetAt }`
- `testTimeout(testName, fn, timeoutTicks)` → tests function times out properly
  - Returns `{ passed, timedOut, resolvedIn, limit }`
- `testFallback(testName, primaryFn, fallbackFn)` → tests fallback on failure
  - Returns `{ passed, usedFallback, primaryFailed, fallbackResult }`
- `testEventualConsistency(testName, fn, expectedFinalState, maxAttempts)` → polls until state matches
  - Returns `{ passed, attempts, finalState, consistent }`
- `getReport()` → returns `{ totalTests, passed, failed, totalRetries, circuitBreakerTrips, timeouts }`

| Challenge 📢 | Return async error tester API. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------------- |

**Sample Input & Output:**

- `const tester = createAsyncErrorTester({ maxRetries: 3, backoffStrategy: "exponential", backoffMs: 100 })`
- `let count = 0; tester.testRetry("succeeds on 3rd attempt", (attempt) => { count++; return count < 3 ? Promise.reject("fail") : Promise.resolve("ok"); }, true)` ➔
  `{ passed: true, testName: "succeeds on 3rd attempt", attempts: 3, finalStatus: "resolved", backoffPattern: [100, 200, 400] }`
- `tester.testCircuitBreaker("opens after 3 failures", () => Promise.reject("err"), 3, 500)` ➔
  `{ passed: true, state: "open", failureCount: 3, openedAt: 3, resetAt: 503 }`
- `tester.testTimeout("fn times out", () => new Promise(resolve => setTimeout(resolve, 1000)), 50)` ➔
  `{ passed: true, timedOut: true, resolvedIn: null, limit: 50 }`
- `tester.testFallback("uses fallback on error", () => Promise.reject("Primary failed"), () => Promise.resolve("Fallback result"))` ➔
  `{ passed: true, usedFallback: true, primaryFailed: true, fallbackResult: "Fallback result" }`
- `let state = 0; tester.testEventualConsistency("state eventually matches", async () => { state++; return state; }, 3, 5)` ➔
  `{ passed: true, attempts: 3, finalState: 3, consistent: true }`
- `tester.getReport()` ➔ `{ totalTests: 5, passed: 5, failed: 0, totalRetries: 2, circuitBreakerTrips: 1, timeouts: 1 }`

---