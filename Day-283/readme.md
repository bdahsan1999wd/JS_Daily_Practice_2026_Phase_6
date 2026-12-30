# 🎓 JS DAILY PRACTICE – DAY-283

📅 **Goal:** Integration Testing Engine
🎯 **Focus:** Multi-Function Testing • Data Flow Testing • System Behavior • Component Integration • End-to-End Flow Simulation

---

## ⚠️ General Rules

- Solve every problem using a **function**.
- **Return** the result (❌ do not use `console.log` inside the function).
- Proper **input validation** is mandatory (check types and ranges).
- If input is invalid → return `"Invalid Input"`.

---

## 🧩 PROBLEM–01: 🔗 Integration Test Suite Engine

⚠️ **Function Name:** `createIntegrationSuite()`

| Input      | `config` (object)        |
| :--------- | :----------------------- |
| **Output** | object (integration API) |

**Rules:**

`config` object:

- `suiteName` (string)
- `components` (array of strings) — component names being integrated
- `setupFn` (function or `null`) — global setup before all tests
- `teardownFn` (function or `null`) — global teardown after all tests

**Integration Test Suite API (returned object):**

- `testFlow(testName, steps[])` → tests multi-step data flow:
  - Each step: `{ component, fn, input, expectedOutput }`
  - Output of each step feeds into next step as input
  - Returns `{ passed, testName, steps, failedAt, finalOutput }`
- `testComponentInteraction(testName, comp1, comp2, interactionFn)` → tests two components work together
  - Returns `{ passed, testName, interaction, result }`
- `testDataPipeline(testName, pipeline[], initialData)` → tests data transformation pipeline
  - Each pipeline stage: `{ name, transform }` function
  - Returns `{ passed, stages, transformations, finalData, failedStage }`
- `testStateConsistency(testName, operations[], stateValidator)` → tests state remains valid after operations
  - Returns `{ passed, operationsRun, stateValid, violations[] }`
- `run()` → runs all registered integration tests
  - Returns `{ total, passed, failed, components, results[] }`
- `getReport()` → returns `{ suiteName, totalTests, componentsTested, passRate, dataFlowTests }`

| Challenge 📢 | Return integration suite API. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------------ |

**Sample Input & Output:**

- `const suite = createIntegrationSuite({ suiteName: "Order System Integration", components: ["UserService", "OrderService", "PaymentService"], setupFn: null, teardownFn: null })`
- `suite.testFlow("complete order flow", [`
  `{ component: "UserService", fn: (id) => ({ id, name: "Rahim", balance: 1000 }), input: 1, expectedOutput: { id: 1, name: "Rahim", balance: 1000 } },`
  `{ component: "OrderService", fn: (user) => ({ orderId: 101, userId: user.id, total: 500 }), input: null, expectedOutput: { orderId: 101, userId: 1, total: 500 } },`
  `{ component: "PaymentService", fn: (order) => ({ success: true, txId: "TX001", amount: order.total }), input: null, expectedOutput: { success: true, txId: "TX001", amount: 500 } }`
  `])` ➔
  `{`
  `passed: true,`
  `testName: "complete order flow",`
  `steps: 3,`
  `failedAt: null,`
  `finalOutput: { success: true, txId: "TX001", amount: 500 }`
  `}`
- `suite.testDataPipeline("user data transformation", [`
  `{ name: "validate", transform: (data) => ({ ...data, valid: true }) },`
  `{ name: "normalize", transform: (data) => ({ ...data, name: data.name.trim().toLowerCase() }) },`
  `{ name: "enrich", transform: (data) => ({ ...data, role: "user", createdAt: "2024-01-01" }) }`
  `], { name: "  Rahim  ", email: "r@mail.com" })` ➔
  `{`
  `passed: true,`
  `stages: 3,`
  `transformations: ["validate", "normalize", "enrich"],`
  `finalData: { name: "rahim", email: "r@mail.com", valid: true, role: "user", createdAt: "2024-01-01" },`
  `failedStage: null`
  `}`
- `suite.getReport()` ➔ `{ suiteName: "Order System Integration", totalTests: 2, componentsTested: ["UserService", "OrderService", "PaymentService"], passRate: "100.00%", dataFlowTests: 2 }`

---

## 🧩 PROBLEM–02: 🏪 Service Layer Integration Tester

⚠️ **Function Name:** `createServiceIntegrationTester()`

| Input      | `config` (object)                |
| :--------- | :------------------------------- |
| **Output** | object (service integration API) |

**Rules:**

`config` object:

- `services` (object) — `{ serviceName: serviceImplementation }`
- `mockExternalDeps` (boolean) — auto-mock external dependencies
- `validateContracts` (boolean) — validate service contracts

**Service Integration Tester API (returned object):**

- `testServiceCall(testName, serviceName, method, input, expected)` → tests single service method
  - Returns `{ passed, testName, service, method, input, expected, actual }`
- `testServiceChain(testName, chain[])` → tests chained service calls:
  - Each: `{ service, method, input, transformOutput }` — `transformOutput` maps output for next call
  - Returns `{ passed, testName, chainLength, results[], finalOutput }`
- `testContractCompliance(serviceName)` → verifies service meets its contract:
  - Checks all required methods exist and return correct types
  - Returns `{ compliant, serviceName, violations[] }`
- `testSideEffects(testName, serviceName, method, input, sideEffectChecks[])` → verifies side effects:
  - Each check: `{ description, verify: fn }` — must return true
  - Returns `{ passed, testName, sideEffects, allVerified }`
- `testIsolation(testName, service1, service2)` → verifies services don't interfere
  - Returns `{ passed, testName, isolated, sharedState }`
- `getReport()` → returns `{ totalTests, services, passed, failed, contractViolations }`

| Challenge 📢 | Return service integration tester. If config invalid → `"Invalid Input"` |
| :----------- | :----------------------------------------------------------------------- |

**Sample Input & Output:**

- `const tester = createServiceIntegrationTester({`
  `services: {`
  `UserService: {`
  `create: (data) => ({ id: 1, ...data, createdAt: "2024-01-01" }),`
  `findById: (id) => ({ id, name: "Rahim", email: "r@mail.com" }),`
  `delete: (id) => ({ deleted: true, id })`
  `},`
  `EmailService: {`
  `send: (to, subject, body) => ({ sent: true, to, messageId: "MSG001" })`
  `}`
  `},`
  `mockExternalDeps: true,`
  `validateContracts: true`
  `})`
- `tester.testServiceCall("UserService creates user", "UserService", "create", { name: "Rahim", email: "r@mail.com" }, { id: 1, name: "Rahim", email: "r@mail.com", createdAt: "2024-01-01" })` ➔
  `{ passed: true, testName: "UserService creates user", service: "UserService", method: "create", input: { name: "Rahim", email: "r@mail.com" }, expected: { id: 1, name: "Rahim", email: "r@mail.com", createdAt: "2024-01-01" }, actual: { id: 1, name: "Rahim", email: "r@mail.com", createdAt: "2024-01-01" } }`
- `tester.testServiceChain("create user then send email", [`
  `{ service: "UserService", method: "create", input: { name: "Rahim", email: "r@mail.com" }, transformOutput: (user) => [user.email, "Welcome!", "Hello " + user.name] },`
  `{ service: "EmailService", method: "send", input: null, transformOutput: null }`
  `])` ➔
  `{ passed: true, testName: "create user then send email", chainLength: 2, results: [{ id: 1, name: "Rahim", email: "r@mail.com", createdAt: "2024-01-01" }, { sent: true, to: "r@mail.com", messageId: "MSG001" }], finalOutput: { sent: true, to: "r@mail.com", messageId: "MSG001" } }`
- `tester.getReport()` ➔ `{ totalTests: 2, services: ["UserService", "EmailService"], passed: 2, failed: 0, contractViolations: 0 }`

---

## 🧩 PROBLEM–03: 🗄️ Database Integration Tester

⚠️ **Function Name:** `createDatabaseIntegrationTester()`

| Input      | `config` (object)           |
| :--------- | :-------------------------- |
| **Output** | object (db integration API) |

**Rules:**

`config` object:

- `dbName` (string)
- `tables` (array of objects):
  - `{ name, schema: { field: type }, seedData: [] }`
- `transactionSupport` (boolean)

**Database Integration Tester API (returned object):**

- `testCRUD(testName, tableName, operations[])` → tests full CRUD cycle:
  - `operations`: `[{ type: "create"|"read"|"update"|"delete", data, expectedResult }]`
  - Returns `{ passed, testName, operations, failedAt, finalState }`
- `testTransaction(testName, operations[], shouldCommit)` → tests transaction behavior:
  - If `shouldCommit: false` → all operations rolled back
  - Returns `{ passed, testName, committed, rolledBack, finalState }`
- `testRelations(testName, parentTable, childTable, relationFn)` → tests relational integrity
  - Returns `{ passed, testName, parentRecord, childRecords, relationValid }`
- `testQuery(testName, queryFn, expectedResults[])` → tests query returns correct data
  - Returns `{ passed, testName, query, expected, actual, matchCount }`
- `testConstraints(testName, tableName, violations[])` → tests constraint enforcement:
  - Each violation: `{ type: "unique"|"notNull"|"foreign", data }`
  - Returns `{ passed, testName, violated, enforced[] }`
- `getReport()` → returns `{ dbName, totalTests, tables, crudTests, transactionTests, passRate }`

| Challenge 📢 | Return database integration tester. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------------------ |

**Sample Input & Output:**

- `const tester = createDatabaseIntegrationTester({`
  `dbName: "TestDB",`
  `tables: [{ name: "users", schema: { id: "number", name: "string", email: "string" }, seedData: [{ id: 1, name: "Rahim", email: "r@mail.com" }] }],`
  `transactionSupport: true`
  `})`
- `tester.testCRUD("users full CRUD", "users", [`
  `{ type: "create", data: { id: 2, name: "Karim", email: "k@mail.com" }, expectedResult: { id: 2, name: "Karim", email: "k@mail.com" } },`
  `{ type: "read", data: { id: 2 }, expectedResult: { id: 2, name: "Karim", email: "k@mail.com" } },`
  `{ type: "update", data: { id: 2, name: "Karim Updated" }, expectedResult: { id: 2, name: "Karim Updated", email: "k@mail.com" } },`
  `{ type: "delete", data: { id: 2 }, expectedResult: { deleted: true } }`
  `])` ➔
  `{ passed: true, testName: "users full CRUD", operations: 4, failedAt: null, finalState: [{ id: 1, name: "Rahim", email: "r@mail.com" }] }`
- `tester.testTransaction("rollback on failure", [`
  `{ type: "create", data: { id: 3, name: "Jamal", email: "j@mail.com" } },`
  `{ type: "create", data: { id: 1, name: "Duplicate" } }` _(duplicate id — fails)_
  `], false)` ➔
  `{ passed: true, testName: "rollback on failure", committed: false, rolledBack: true, finalState: [{ id: 1, name: "Rahim", email: "r@mail.com" }] }`
- `tester.getReport()` ➔ `{ dbName: "TestDB", totalTests: 2, tables: ["users"], crudTests: 1, transactionTests: 1, passRate: "100.00%" }`

---

## 🧩 PROBLEM–04: 🌐 API Integration Tester

⚠️ **Function Name:** `createAPIIntegrationTester()`

| Input      | `config` (object)            |
| :--------- | :--------------------------- |
| **Output** | object (API integration API) |

**Rules:**

`config` object:

- `baseURL` (string)
- `auth` (object or `null`): `{ type: "bearer"|"basic"|"apiKey", token }`
- `interceptors` (array of functions) — request/response interceptors

**API Integration Tester API (returned object):**

- `testEndpoint(testName, method, path, body, expectedStatus, expectedBody)` → tests single endpoint
  - Returns `{ passed, testName, method, path, status, body, matched }`
- `testAuthFlow(testName, loginFn, protectedFn)` → tests full auth flow:
  - Login → get token → use token → access protected route
  - Returns `{ passed, testName, loginSuccess, tokenReceived, accessGranted }`
- `testPagination(testName, endpoint, pageSize, expectedTotal)` → tests paginated endpoint
  - Returns `{ passed, testName, pages, itemsPerPage, totalItems, consistent }`
- `testRateLimit(testName, endpoint, requestCount, limitThreshold)` → tests rate limiting
  - Returns `{ passed, testName, sent, accepted, rejected, limitEnforced }`
- `testCORSHeaders(testName, endpoint, origin)` → tests CORS header presence
  - Returns `{ passed, testName, headers, corsValid }`
- `testErrorResponses(testName, endpoint, errorCases[])` → tests error status codes
  - Each: `{ input, expectedStatus, expectedMessage }`
  - Returns `{ passed, testName, total, passed: count, failed: count, results[] }`
- `getReport()` → returns `{ baseURL, totalTests, passed, failed, endpointsTested, authTests }`

| Challenge 📢 | Return API integration tester. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------------- |

**Sample Input & Output:**

- `const tester = createAPIIntegrationTester({ baseURL: "https://api.shop.com", auth: { type: "bearer", token: "TOKEN123" }, interceptors: [] })`
- `tester.testEndpoint("GET /users returns list", "GET", "/users", null, 200, { users: [], total: 0 })` ➔
  `{ passed: true, testName: "GET /users returns list", method: "GET", path: "/users", status: 200, body: { users: [], total: 0 }, matched: true }`
- `tester.testAuthFlow("login and access profile", () => ({ token: "JWT_TOKEN", userId: 1 }), (token) => token ? { id: 1, name: "Rahim" } : null)` ➔
  `{ passed: true, testName: "login and access profile", loginSuccess: true, tokenReceived: true, accessGranted: true }`
- `tester.testErrorResponses("handles errors correctly", "/users", [`
  `{ input: { id: "invalid" }, expectedStatus: 400, expectedMessage: "Bad Request" },`
  `{ input: null, expectedStatus: 401, expectedMessage: "Unauthorized" }`
  `])` ➔
  `{ passed: true, testName: "handles errors correctly", total: 2, passed: 2, failed: 0, results: [{ status: 400, matched: true }, { status: 401, matched: true }] }`
- `tester.getReport()` ➔ `{ baseURL: "https://api.shop.com", totalTests: 3, passed: 3, failed: 0, endpointsTested: ["/users"], authTests: 1 }`

---

## 🧩 PROBLEM–05: 🔄 End-to-End Flow Integration Tester

⚠️ **Function Name:** `createE2EFlowTester()`

| Input      | `config` (object)       |
| :--------- | :---------------------- |
| **Output** | object (E2E tester API) |

**Rules:**

`config` object:

- `appName` (string)
- `environment` → `"test"` | `"staging"`
- `components` (object) — `{ componentName: implementation }`
- `globalState` (object) — shared state across all components

**E2E Flow Tester API (returned object):**

- `defineFlow(flowName, steps[])` → defines an E2E flow:
  - Each step: `{ name, component, action, input, expectedOutput, onFail: "stop"|"continue" }`
- `runFlow(flowName)` → executes all steps in defined flow
  - Returns `{ passed, flowName, totalSteps, passedSteps, failedSteps, duration, log[] }`
- `runAllFlows()` → runs all defined flows
  - Returns `{ total, passed, failed, flows[] }`
- `testUserJourney(journeyName, persona, steps[])` → tests complete user journey:
  - `persona`: `{ name, role, data }` — represents a user type
  - Returns `{ passed, journeyName, persona, stepsCompleted, blockedAt, outcome }`
- `testSystemResilience(testName, failurePoints[], expectedBehavior)` → tests system under failures:
  - `failurePoints`: `[{ component, failAfter }]` — simulate failures
  - Returns `{ passed, testName, failures, systemBehavior, recovered }`
- `getReport()` → returns `{ appName, environment, totalFlows, passed, failed, avgFlowDuration }`

| Challenge 📢 | Return E2E tester API. If config invalid → `"Invalid Input"` |
| :----------- | :----------------------------------------------------------- |

**Sample Input & Output:**

- `const tester = createE2EFlowTester({`
  `appName: "ShopApp", environment: "test",`
  `components: {`
  `Auth: { login: (creds) => creds.password === "pass" ? { token: "JWT", userId: 1 } : null },`
  `Cart: { add: (userId, item) => ({ userId, items: [item], total: item.price }), checkout: (cart) => ({ orderId: 101, total: cart.total }) },`
  `Payment: { charge: (order) => ({ success: true, txId: "TX001", amount: order.total }) }`
  `},`
  `globalState: {}`
  `})`
- `tester.defineFlow("complete purchase", [`
  `{ name: "Login", component: "Auth", action: "login", input: { username: "rahim", password: "pass" }, expectedOutput: { token: "JWT", userId: 1 }, onFail: "stop" },`
  `{ name: "Add to Cart", component: "Cart", action: "add", input: [1, { name: "Laptop", price: 50000 }], expectedOutput: { userId: 1, items: [{ name: "Laptop", price: 50000 }], total: 50000 }, onFail: "stop" },`
  `{ name: "Checkout", component: "Cart", action: "checkout", input: null, expectedOutput: { orderId: 101, total: 50000 }, onFail: "stop" },`
  `{ name: "Payment", component: "Payment", action: "charge", input: null, expectedOutput: { success: true, txId: "TX001", amount: 50000 }, onFail: "stop" }`
  `])`
- `tester.runFlow("complete purchase")` ➔
  `{`
  `passed: true,`
  `flowName: "complete purchase",`
  `totalSteps: 4,`
  `passedSteps: 4,`
  `failedSteps: 0,`
  `duration: 4,`
  `log: [`
  `{ step: "Login", status: "passed" },`
  `{ step: "Add to Cart", status: "passed" },`
  `{ step: "Checkout", status: "passed" },`
  `{ step: "Payment", status: "passed" }`
  `]`
  `}`
- `tester.testUserJourney("customer buys product", { name: "Rahim", role: "customer", data: { balance: 100000 } }, ["login", "browse", "addToCart", "checkout", "pay"])` ➔
  `{ passed: true, journeyName: "customer buys product", persona: { name: "Rahim", role: "customer" }, stepsCompleted: 5, blockedAt: null, outcome: "purchase_successful" }`
- `tester.getReport()` ➔ `{ appName: "ShopApp", environment: "test", totalFlows: 1, passed: 1, failed: 0, avgFlowDuration: 4 }`

---
