# 🎓 JS DAILY PRACTICE – DAY-281

📅 **Goal:** Mocking & Stubbing Engine
🎯 **Focus:** Mock Functions • Stubs • Spies • Dependency Isolation • Test Doubles • Call Tracking • Return Value Control

---

## ⚠️ General Rules

- Solve every problem using a **function**.
- **Return** the result (❌ do not use `console.log` inside the function).
- Proper **input validation** is mandatory (check types and ranges).
- If input is invalid → return `"Invalid Input"`.

---

## 🧩 PROBLEM–01: 🎭 Mock Function Engine

⚠️ **Function Name:** `createMockEngine()`

| Input      | `config` (object)       |
| :--------- | :---------------------- |
| **Output** | object (mock API)       |

**Rules:**

`config` object:

- `strict` (boolean) — throw if mock called unexpectedly
- `autoReset` (boolean) — reset call history after each assertion

**Mock Function Engine API (returned object):**

- `createMock(name, returnValue)` → creates a mock function
  - Tracks: call count, call arguments, call order, return values
  - Returns mock function with attached metadata
- `mockReturnValue(mockFn, value)` → sets what mock returns
- `mockReturnValueOnce(mockFn, value)` → sets return value for next call only
- `mockImplementation(mockFn, fn)` → replaces mock with custom implementation
- `mockImplementationOnce(mockFn, fn)` → custom impl for next call only
- `mockResolvedValue(mockFn, value)` → makes mock return `Promise.resolve(value)`
- `mockRejectedValue(mockFn, error)` → makes mock return `Promise.reject(error)`
- `assertCalledWith(mockFn, ...args)` → checks mock was called with specific args
  - Returns `{ passed, expected, actual, callIndex }`
- `assertCalledTimes(mockFn, n)` → checks call count
  - Returns `{ passed, expected, actual }`
- `resetMock(mockFn)` → clears call history
- `getCallHistory(mockFn)` → returns all calls with args and return values
- `getReport()` → returns `{ totalMocks, totalCalls, assertions, passed, failed }`

| Challenge 📢 | Return mock engine API. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------ |

**Sample Input & Output:**

- `const engine = createMockEngine({ strict: false, autoReset: false })`
- `const mockFetch = engine.createMock("fetch", { data: "user" })`
- `mockFetch("https://api.com/user/1")` ➔ `{ data: "user" }`
- `mockFetch("https://api.com/user/2")` ➔ `{ data: "user" }`
- `engine.assertCalledTimes(mockFetch, 2)` ➔ `{ passed: true, expected: 2, actual: 2 }`
- `engine.assertCalledWith(mockFetch, "https://api.com/user/1")` ➔ `{ passed: true, expected: ["https://api.com/user/1"], actual: ["https://api.com/user/1"], callIndex: 0 }`
- `engine.mockReturnValueOnce(mockFetch, { data: "admin" })`
- `mockFetch("https://api.com/admin")` ➔ `{ data: "admin" }` *(once override)*
- `mockFetch("https://api.com/user")` ➔ `{ data: "user" }` *(back to default)*
- `engine.getCallHistory(mockFetch)` ➔
  `[`
  `{ call: 1, args: ["https://api.com/user/1"], returned: { data: "user" } },`
  `{ call: 2, args: ["https://api.com/user/2"], returned: { data: "user" } },`
  `{ call: 3, args: ["https://api.com/admin"], returned: { data: "admin" } },`
  `{ call: 4, args: ["https://api.com/user"], returned: { data: "user" } }`
  `]`
- `engine.getReport()` ➔ `{ totalMocks: 1, totalCalls: 4, assertions: 2, passed: 2, failed: 0 }`

---

## 🧩 PROBLEM–02: 🔌 Stub Engine

⚠️ **Function Name:** `createStubEngine()`

| Input      | `config` (object)       |
| :--------- | :---------------------- |
| **Output** | object (stub API)       |

**Rules:**

`config` object:

- `moduleName` (string) — module being stubbed
- `strict` (boolean) — validate stub inputs match expected types

**Stub Engine API (returned object):**

- `stub(methodName, behavior)` → creates a stub for a method:
  - `behavior`: `{ returns, throws, resolves, rejects, callsArg }` (pick one)
  - `callsArg(n, value)` → calls the nth argument as a callback with `value`
- `stubMethod(obj, methodName, behavior)` → replaces object method with stub
- `restore(methodName)` → restores original implementation
- `restoreAll()` → restores all stubbed methods
- `withArgs(methodName, ...args)` → conditional stub — only applies when called with specific args
- `callCount(methodName)` → returns how many times stub was called
- `calledBefore(stub1, stub2)` → returns boolean — was stub1 called before stub2
- `calledAfter(stub1, stub2)` → returns boolean
- `getStubInfo(methodName)` → returns `{ name, behavior, callCount, lastArgs, restored }`
- `getReport()` → returns `{ moduleName, totalStubs, activeStubs, restoredStubs, totalCalls }`

| Challenge 📢 | Return stub engine API. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------ |

**Sample Input & Output:**

- `const engine = createStubEngine({ moduleName: "DatabaseService", strict: true })`
- `engine.stub("findUser", { returns: { id: 1, name: "Rahim" } })`
- `engine.stub("saveUser", { resolves: { success: true } })`
- `engine.stub("deleteUser", { throws: new Error("DB connection failed") })`
- `engine.stub("findById", { returns: null })`
- `engine.withArgs("findUser", 1)` *(applies only when called with arg 1)*
- `const findUser = engine.getStubInfo("findUser")`
- `findUser.behavior` ➔ `{ returns: { id: 1, name: "Rahim" } }`
- `engine.callCount("findUser")` ➔ `0` *(not called yet)*
- `engine.restore("findById")`
- `engine.getReport()` ➔
  `{ moduleName: "DatabaseService", totalStubs: 4, activeStubs: 3, restoredStubs: 1, totalCalls: 0 }`

---

## 🧩 PROBLEM–03: 👁️ Spy Engine

⚠️ **Function Name:** `createSpyEngine()`

| Input      | `config` (object)       |
| :--------- | :---------------------- |
| **Output** | object (spy API)        |

**Rules:**

`config` object:

- `passThrough` (boolean) — if true, spy calls original function too
- `trackArgs` (boolean) — record all arguments
- `trackReturns` (boolean) — record all return values

**Spy Engine API (returned object):**

- `spy(obj, methodName)` → wraps method with spy (calls original if `passThrough`)
  - Returns spy reference
- `spyOn(fn, name)` → wraps standalone function with spy
- `getCalls(spyName)` → returns array of `{ args, returnValue, timestamp, callIndex }`
- `getCall(spyName, index)` → returns specific call by index
- `firstCall(spyName)` → returns first call details
- `lastCall(spyName)` → returns last call details
- `calledWith(spyName, ...args)` → returns boolean if ever called with these args
- `alwaysCalledWith(spyName, ...args)` → returns boolean if ALWAYS called with these args
- `returnValues(spyName)` → returns array of all return values
- `throwValues(spyName)` → returns array of errors thrown during calls
- `reset(spyName)` → clears spy history
- `getReport()` → returns `{ totalSpies, totalCalls, passThrough, avgCallsPerSpy }`

| Challenge 📢 | Return spy engine API. If config invalid → `"Invalid Input"` |
| :----------- | :----------------------------------------------------------- |

**Sample Input & Output:**

- `const engine = createSpyEngine({ passThrough: true, trackArgs: true, trackReturns: true })`
- `const mathObj = { add: (a, b) => a + b, multiply: (a, b) => a * b }`
- `engine.spy(mathObj, "add")`
- `engine.spy(mathObj, "multiply")`
- `mathObj.add(2, 3)` ➔ `5` *(passThrough: original runs)*
- `mathObj.add(10, 20)` ➔ `30`
- `mathObj.multiply(4, 5)` ➔ `20`
- `engine.getCalls("add")` ➔
  `[`
  `{ args: [2, 3], returnValue: 5, callIndex: 1 },`
  `{ args: [10, 20], returnValue: 30, callIndex: 2 }`
  `]`
- `engine.firstCall("add")` ➔ `{ args: [2, 3], returnValue: 5, callIndex: 1 }`
- `engine.lastCall("add")` ➔ `{ args: [10, 20], returnValue: 30, callIndex: 2 }`
- `engine.calledWith("add", 2, 3)` ➔ `true`
- `engine.alwaysCalledWith("add", 2, 3)` ➔ `false` *(also called with 10, 20)*
- `engine.returnValues("add")` ➔ `[5, 30]`
- `engine.getReport()` ➔ `{ totalSpies: 2, totalCalls: 3, passThrough: true, avgCallsPerSpy: 1.5 }`

---

## 🧩 PROBLEM–04: 🏗️ Dependency Injection & Isolation Engine

⚠️ **Function Name:** `createDependencyIsolator()`

| Input      | `config` (object)           |
| :--------- | :--------------------------- |
| **Output** | object (isolator API)        |

**Rules:**

`config` object:

- `moduleName` (string)
- `dependencies` (array of strings) — dependency names to isolate
- `isolationLevel` → `"full"` | `"partial"` — full replaces all, partial only specified methods

**Dependency Isolation API (returned object):**

- `register(depName, realImplementation)` → registers real dependency
- `mock(depName, mockImplementation)` → replaces with mock for testing
- `stub(depName, methodName, behavior)` → stubs specific method of dependency
- `spy(depName, methodName)` → spies on specific method
- `inject(targetFn)` → injects all mocked dependencies into target function
  - Returns function that uses mocked deps instead of real ones
- `restore(depName)` → restores real implementation
- `restoreAll()` → restores all dependencies
- `getInjectedDeps()` → returns current injected dependency map
- `verifyAllCalled()` → checks all registered mocks were called at least once
  - Returns `{ allCalled, uncalled[], calledCount }`
- `getReport()` → returns `{ module, totalDeps, mocked, stubbed, spied, restored }`

| Challenge 📢 | Return isolator API. If config invalid → `"Invalid Input"` |
| :----------- | :--------------------------------------------------------- |

**Sample Input & Output:**

- `const isolator = createDependencyIsolator({ moduleName: "OrderService", dependencies: ["UserRepo", "PaymentGateway", "EmailService"], isolationLevel: "full" })`
- `isolator.register("UserRepo", { findById: (id) => ({ id, name: "Real User" }) })`
- `isolator.register("PaymentGateway", { charge: (amount) => ({ success: true, txId: "TX123" }) })`
- `isolator.mock("UserRepo", { findById: (id) => ({ id, name: "Mock User" }) })`
- `isolator.stub("PaymentGateway", "charge", { returns: { success: true, txId: "MOCK_TX" } })`
- `isolator.spy("EmailService", "send")`
- `const injected = isolator.getInjectedDeps()`
- `injected.UserRepo.findById(1)` ➔ `{ id: 1, name: "Mock User" }` *(mock used)*
- `injected.PaymentGateway.charge(100)` ➔ `{ success: true, txId: "MOCK_TX" }` *(stub used)*
- `isolator.verifyAllCalled()` ➔ `{ allCalled: false, uncalled: ["EmailService"], calledCount: 2 }`
- `isolator.restoreAll()`
- `isolator.getReport()` ➔ `{ module: "OrderService", totalDeps: 3, mocked: 0, stubbed: 0, spied: 0, restored: 3 }`

---

## 🧩 PROBLEM–05: 🔄 Test Double Factory Engine

⚠️ **Function Name:** `createTestDoubleFactory()`

| Input      | `config` (object)            |
| :--------- | :--------------------------- |
| **Output** | object (double factory API)  |

**Rules:**

`config` object:

- `factoryName` (string)
- `trackAll` (boolean) — track all test doubles created
- `autoVerify` (boolean) — auto-verify expectations on `verify()`

**Test Double Factory — creates all types of test doubles:**

- **Dummy** → placeholder object, never actually used
- **Stub** → pre-programmed return values, no behavior verification
- **Mock** → pre-programmed expectations, verified at end
- **Spy** → wraps real object, records interactions
- **Fake** → working implementation but simplified (e.g., in-memory DB)

**Factory API (returned object):**

- `createDummy(name, shape)` → creates dummy object with given shape (all methods return `undefined`)
- `createStub(name, behaviors)` → creates stub with pre-set return values
- `createMock(name, expectations)` → creates mock with expected call specs:
  - `expectations`: `[{ method, args, times, returns }]`
- `createSpy(name, realObj)` → wraps real object as spy
- `createFake(name, implementation)` → creates fake with real but simplified logic
- `verify(doubleName)` → verifies all mock expectations met
  - Returns `{ verified, failures[] }`
- `verifyAll()` → verifies all mocks
- `reset(doubleName)` → resets call history
- `getDoubleInfo(name)` → returns `{ name, type, created, calls, verified }`
- `getReport()` → returns `{ factory, totalDoubles, byType, allVerified, failures }`

| Challenge 📢 | Return double factory API. If config invalid → `"Invalid Input"` |
| :----------- | :--------------------------------------------------------------- |

**Sample Input & Output:**

- `const factory = createTestDoubleFactory({ factoryName: "ServiceDoubles", trackAll: true, autoVerify: false })`
- `factory.createDummy("LoggerDummy", { log: null, warn: null, error: null })`
- `factory.createStub("UserStub", { findById: { returns: { id: 1, name: "Rahim" } }, findAll: { returns: [] } })`
- `factory.createMock("PaymentMock", [{ method: "charge", args: [100], times: 1, returns: { success: true } }])`
- `factory.createFake("InMemoryDB", (() => { const store = {}; return { set: (k, v) => { store[k] = v; return true; }, get: (k) => store[k] || null }; })())`
- `const stub = factory.getDoubleInfo("UserStub")`
- `stub.type` ➔ `"stub"`
- `const db = factory.getDoubleInfo("InMemoryDB")`
- `db.type` ➔ `"fake"`
- `factory.verify("PaymentMock")` ➔ `{ verified: false, failures: [{ method: "charge", expected: 1, actual: 0, reason: "Never called" }] }`
- `factory.verifyAll()` ➔ `{ verified: false, failures: [{ double: "PaymentMock", method: "charge", reason: "Never called" }] }`
- `factory.getReport()` ➔
  `{ factory: "ServiceDoubles", totalDoubles: 4, byType: { dummy: 1, stub: 1, mock: 1, fake: 1 }, allVerified: false, failures: 1 }`

---