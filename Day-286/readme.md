# 🎓 JS DAILY PRACTICE – DAY-286

📅 **Goal:** Node.js Runtime & Module System Engine
🎯 **Focus:** Node.js Runtime Architecture • CommonJS vs ESM • Module Resolution • package.json • npm Scripts • process • Buffer

---

## ⚠️ General Rules

- Solve every problem using a **function**.
- **Return** the result (❌ do not use `console.log` inside the function).
- Proper **input validation** is mandatory (check types and ranges).
- If input is invalid → return `"Invalid Input"`.

---

## 🧩 PROBLEM–01: 📦 Module System Simulator Engine

⚠️ **Function Name:** `createModuleSystemSimulator()`

| Input      | `config` (object)          |
| :--------- | :------------------------- |
| **Output** | object (module system API) |

**Rules:**

`config` object:

- `type` → `"commonjs"` | `"esm"` | `"hybrid"`
- `rootDir` (string) — root directory path (e.g., `"/app"`)
- `strictMode` (boolean)

**Module System Simulator API (returned object):**

- `createModule(path, exports, dependencies[])` → registers a module:
  - `exports`: object of exported values
  - `dependencies`: array of module paths this module imports
  - Returns `{ moduleId, path, exports, loaded }`
- `require(path)` → CommonJS-style import:
  - Resolves path, loads module, returns `exports`
  - Circular dependency → returns partial exports with warning
- `importModule(path, namedExports[])` → ESM-style import:
  - Returns `{ default, ...namedExports }`
- `resolveModule(importPath, fromPath)` → resolves module path:
  - Relative: `"./utils"` → `/app/utils.js`
  - Node modules: `"lodash"` → `/app/node_modules/lodash/index.js`
  - Returns `{ resolved, type: "relative"|"nodeModule"|"builtin" }`
- `detectCircular()` → finds circular dependency chains
  - Returns `{ hasCircular, cycles[] }`
- `getModuleGraph()` → returns dependency graph `{ nodes, edges }`
- `getReport()` → returns `{ type, totalModules, loaded, circular, avgDependencies }`

| Challenge 📢 | Return module simulator API. If config invalid → `"Invalid Input"` |
| :----------- | :----------------------------------------------------------------- |

**Sample Input & Output:**

- `const sim = createModuleSystemSimulator({ type: "commonjs", rootDir: "/app", strictMode: true })`
-
- `sim.createModule("/app/utils.js", { add: (a, b) => a + b, multiply: (a, b) => a * b }, [])`
-
- `sim.createModule("/app/math.js", { square: (n) => n * n }, ["/app/utils.js"])`
-
- `sim.createModule("/app/index.js", { main: () => "entry" }, ["/app/math.js", "/app/utils.js"])`
-
- `sim.require("/app/utils.js")` ➔ `{ add: [Function], multiply: [Function] }`
-
- `sim.resolveModule("./utils", "/app/index.js")` ➔ `{ resolved: "/app/utils.js", type: "relative" }`
-
- `sim.resolveModule("express", "/app/index.js")` ➔ `{ resolved: "/app/node_modules/express/index.js", type: "nodeModule" }`
-
- `sim.resolveModule("fs", "/app/index.js")` ➔ `{ resolved: "fs", type: "builtin" }`
-
- `sim.detectCircular()` ➔ `{ hasCircular: false, cycles: [] }`
-
- `sim.getModuleGraph()` ➔
  `{ nodes: ["/app/utils.js", "/app/math.js", "/app/index.js"], edges: [{ from: "/app/math.js", to: "/app/utils.js" }, { from: "/app/index.js", to: "/app/math.js" }, { from: "/app/index.js", to: "/app/utils.js" }] }`
- `sim.getReport()` ➔ `{ type: "commonjs", totalModules: 3, loaded: 1, circular: 0, avgDependencies: 1 }`

---

## 🧩 PROBLEM–02: ⚙️ Process & Environment Manager Engine

⚠️ **Function Name:** `createProcessManager()`

| Input      | `config` (object)    |
| :--------- | :------------------- |
| **Output** | object (process API) |

**Rules:**

`config` object:

- `appName` (string)
- `env` → `"development"` | `"production"` | `"test"`
- `envVars` (object) — initial environment variables

**Process Manager API (returned object):**

- `getEnv(key)` → returns environment variable value or `null`
- `setEnv(key, value)` → sets environment variable
- `requireEnv(keys[])` → validates required env vars exist:
  - Returns `{ valid, missing[], present[] }`
- `getArgs()` → returns simulated process arguments
- `exit(code, reason)` → simulates process exit:
  - Returns `{ exited: true, code, reason, cleanupRan: boolean }`
- `onExit(fn)` → registers cleanup handler
- `signal(signalName)` → simulates OS signal (SIGTERM, SIGINT, SIGKILL):
  - Returns `{ signal, handled, graceful }`
- `getMemoryUsage()` → returns simulated memory stats:
  - `{ heapUsed, heapTotal, external, rss }` (in MB)
- `getCPUUsage()` → returns `{ user, system }` (in microseconds)
- `uptime()` → returns simulated uptime in seconds
- `getReport()` → returns `{ appName, env, envVars, uptime, memoryMB, exitHandlers }`

| Challenge 📢 | Return process manager API. If config invalid → `"Invalid Input"` |
| :----------- | :---------------------------------------------------------------- |

**Sample Input & Output:**

- `const pm = createProcessManager({ appName: "ShopAPI", env: "production", envVars: { PORT: "3000", DB_URL: "mongodb://localhost:27017", JWT_SECRET: "mysecret" } })`
- `pm.getEnv("PORT")` ➔ `"3000"`
-
- `pm.getEnv("REDIS_URL")` ➔ `null`
-
- `pm.requireEnv(["PORT", "DB_URL", "JWT_SECRET", "API_KEY"])` ➔
  `{ valid: false, missing: ["API_KEY"], present: ["PORT", "DB_URL", "JWT_SECRET"] }`

- `pm.setEnv("API_KEY", "abc123")`
-
- `pm.requireEnv(["PORT", "DB_URL", "JWT_SECRET", "API_KEY"])` ➔
  `{ valid: true, missing: [], present: ["PORT", "DB_URL", "JWT_SECRET", "API_KEY"] }`

- `pm.onExit(() => "DB disconnected")`
- `pm.signal("SIGTERM")` ➔ `{ signal: "SIGTERM", handled: true, graceful: true }`
-
- `pm.signal("SIGKILL")` ➔ `{ signal: "SIGKILL", handled: false, graceful: false }`
-
- `pm.getMemoryUsage()` ➔ `{ heapUsed: 45.2, heapTotal: 64.0, external: 1.8, rss: 72.4 }`
-
- `pm.getReport()` ➔ `{ appName: "ShopAPI", env: "production", envVars: 4, uptime: 0, memoryMB: 45.2, exitHandlers: 1 }`

---

## 🧩 PROBLEM–03: 🧱 Buffer & Binary Data Engine

⚠️ **Function Name:** `createBufferEngine()`

| Input      | `config` (object)   |
| :--------- | :------------------ |
| **Output** | object (buffer API) |

**Rules:**

`config` object:

- `defaultEncoding` → `"utf8"` | `"base64"` | `"hex"` | `"ascii"`
- `maxBufferSize` (number) — max bytes allowed

**Buffer Engine API (returned object):**

- `createBuffer(size, fill)` → creates buffer of given size filled with value
  - Returns `{ buffer: number[], size, fill }`
- `fromString(str, encoding)` → converts string to buffer representation
  - Returns `{ buffer: number[], encoding, byteLength }`
- `toString(buffer, encoding)` → converts buffer back to string
  - Returns `{ string, encoding }`
- `concat(buffers[])` → concatenates multiple buffers
  - Returns `{ buffer: number[], totalSize }`
- `slice(buffer, start, end)` → slices buffer
  - Returns `{ buffer: number[], start, end, size }`
- `compare(buf1, buf2)` → compares two buffers:
  - Returns `-1` if buf1 < buf2, `0` if equal, `1` if buf1 > buf2
- `toBase64(str)` → encodes string to base64 simulation
- `fromBase64(b64)` → decodes base64 to string simulation
- `toHex(buffer)` → converts buffer bytes to hex string
- `getReport()` → returns `{ defaultEncoding, maxSize, operationsRun, totalBytesProcessed }`

| Challenge 📢 | Return buffer engine API. If config invalid → `"Invalid Input"` |
| :----------- | :-------------------------------------------------------------- |

**Sample Input & Output:**

- `const engine = createBufferEngine({ defaultEncoding: "utf8", maxBufferSize: 1024 })`
-
- `engine.createBuffer(4, 0)` ➔ `{ buffer: [0, 0, 0, 0], size: 4, fill: 0 }`
-
- `engine.fromString("Hello", "utf8")` ➔ `{ buffer: [72, 101, 108, 108, 111], encoding: "utf8", byteLength: 5 }`
- `engine.toString([72, 101, 108, 108, 111], "utf8")` ➔ `{ string: "Hello", encoding: "utf8" }`
-
- `engine.concat([[72, 101], [108, 108, 111]])` ➔ `{ buffer: [72, 101, 108, 108, 111], totalSize: 5 }`
-
- `engine.slice([72, 101, 108, 108, 111], 1, 3)` ➔ `{ buffer: [101, 108], start: 1, end: 3, size: 2 }`
-
- `engine.compare([1, 2, 3], [1, 2, 3])` ➔ `0`
-
- `engine.compare([1, 2, 4], [1, 2, 3])` ➔ `1`
-
- `engine.toBase64("Hello")` ➔ `"SGVsbG8="`
-
- `engine.fromBase64("SGVsbG8=")` ➔ `"Hello"`
-
- `engine.toHex([72, 101, 108, 108, 111])` ➔ `"48656c6c6f"`
-
- `engine.getReport()` ➔ `{ defaultEncoding: "utf8", maxSize: 1024, operationsRun: 10, totalBytesProcessed: 26 }`

---

## 🧩 PROBLEM–04: 📋 package.json & npm Scripts Engine

⚠️ **Function Name:** `createPackageManager()`

| Input      | `packageJson` (object)       |
| :--------- | :--------------------------- |
| **Output** | object (package manager API) |

**Rules:**

`packageJson` object — simulates `package.json`:

- `name` (string)
- `version` (string) — semver format `"1.2.3"`
- `scripts` (object) — `{ scriptName: command }`
- `dependencies` (object) — `{ packageName: versionRange }`
- `devDependencies` (object)
- `engines` (object) — `{ node: ">=18.0.0" }`

**Package Manager API (returned object):**

- `runScript(scriptName, args[])` → simulates running npm script:
  - Resolves script command, expands args
  - Returns `{ script, command, args, exitCode, output }`
- `install(packageName, version, isDev)` → adds package to deps
  - Returns `{ installed, packageName, version, type }`
- `uninstall(packageName)` → removes package
  - Returns `{ uninstalled, packageName, wasIn }`
- `checkVersion(packageName, requiredRange)` → checks semver compatibility:
  - Returns `{ compatible, installed, required, satisfies }`
- `audit()` → simulates `npm audit`:
  - Returns `{ vulnerabilities, critical, high, moderate, low }`
- `listDeps(type)` → lists deps by type (`"prod"` | `"dev"` | `"all"`)
- `validateEngines()` → checks if Node version meets requirements
  - Returns `{ valid, required, current, compatible }`
- `getReport()` → returns `{ name, version, scripts, prodDeps, devDeps, engines }`

| Challenge 📢 | Return package manager API. If packageJson invalid → `"Invalid Input"` |
| :----------- | :--------------------------------------------------------------------- |

**Sample Input & Output:**

- `const pm = createPackageManager({`
  `name: "shop-api", version: "2.1.0",`
  `scripts: { start: "node index.js", dev: "nodemon index.js", test: "jest --coverage", build: "tsc" },`
  `dependencies: { express: "^4.18.0", mongoose: "^7.0.0" },`
  `devDependencies: { jest: "^29.0.0", typescript: "^5.0.0", nodemon: "^3.0.0" },`
  `engines: { node: ">=18.0.0" }`
  `})`
- `pm.runScript("test", ["--watch"])` ➔
  `{ script: "test", command: "jest --coverage", args: ["--watch"], exitCode: 0, output: "jest --coverage --watch" }`

- `pm.install("lodash", "^4.17.21", false)` ➔
  `{ installed: true, packageName: "lodash", version: "^4.17.21", type: "dependency" }`

- `pm.uninstall("mongoose")` ➔ `{ uninstalled: true, packageName: "mongoose", wasIn: "dependency" }`
-
- `pm.checkVersion("express", "^4.0.0")` ➔ `{ compatible: true, installed: "^4.18.0", required: "^4.0.0", satisfies: true }`
-
- `pm.listDeps("dev")` ➔ `{ jest: "^29.0.0", typescript: "^5.0.0", nodemon: "^3.0.0" }`
-
- `pm.validateEngines()` ➔ `{ valid: true, required: ">=18.0.0", current: "20.0.0", compatible: true }`
-
- `pm.getReport()` ➔ `{ name: "shop-api", version: "2.1.0", scripts: 4, prodDeps: 2, devDeps: 3, engines: { node: ">=18.0.0" } }`

---

## 🧩 PROBLEM–05: 🔄 CommonJS vs ESM Compatibility Engine

⚠️ **Function Name:** `createModuleCompatibilityEngine()`

| Input      | `config` (object)          |
| :--------- | :------------------------- |
| **Output** | object (compatibility API) |

**Rules:**

`config` object:

- `projectType` → `"commonjs"` | `"esm"` | `"dual"`
- `nodeVersion` (string) — e.g., `"20.0.0"`
- `strictESM` (boolean)

**Module Compatibility Engine API (returned object):**

- `analyzeModule(code, declaredType)` → analyzes module code string for syntax:
  - Detects: `require()`, `module.exports`, `import`, `export`, `__dirname`, `__filename`
  - Returns `{ detectedType, features[], issues[], compatible }`
- `convertCJStoESM(code)` → converts CommonJS patterns to ESM:
  - `require("x")` → `import x from "x"`
  - `module.exports = x` → `export default x`
  - `exports.fn = x` → `export const fn = x`
  - Returns `{ converted, changes[], warnings[] }`
- `convertESMtoCJS(code)` → converts ESM to CommonJS
- `checkFeatureSupport(feature, nodeVersion)` → checks if feature supported:
  - Returns `{ supported, since, deprecated, alternative }`
- `createDualPackage(cjsExports, esmExports)` → creates dual CJS/ESM package config:
  - Returns `{ exports: { ".": { require, import } }, type: "module" }`
- `validateImport(importPath, fromType, toType)` → validates cross-format imports:
  - Returns `{ valid, issue, suggestion }`
- `getReport()` → returns `{ projectType, nodeVersion, analyses, conversions, issues }`

| Challenge 📢 | Return compatibility engine API. If config invalid → `"Invalid Input"` |
| :----------- | :--------------------------------------------------------------------- |

**Sample Input & Output:**

- `const engine = createModuleCompatibilityEngine({ projectType: "dual", nodeVersion: "20.0.0", strictESM: true })`
- `engine.analyzeModule('const express = require("express"); module.exports = { app };', "commonjs")` ➔
  `{ detectedType: "commonjs", features: ["require", "module.exports"], issues: [], compatible: true }`

- `engine.analyzeModule('import express from "express"; export default { app };', "esm")` ➔
  `{ detectedType: "esm", features: ["import", "export default"], issues: [], compatible: true }`

- `engine.analyzeModule('const fs = require("fs"); import path from "path";', "esm")` ➔
  `{ detectedType: "mixed", features: ["require", "import"], issues: ["Cannot use require() in ESM module"], compatible: false }`

- `engine.convertCJStoESM('const lodash = require("lodash"); module.exports = { util };')` ➔
  `{ converted: 'import lodash from "lodash";\nexport default { util };', changes: ["require → import", "module.exports → export default"], warnings: [] }`

- `engine.checkFeatureSupport("top-level-await", "20.0.0")` ➔
  `{ supported: true, since: "14.8.0", deprecated: false, alternative: null }`

- `engine.checkFeatureSupport("__dirname", "20.0.0")` ➔
  `{ supported: true, since: "0.1.0", deprecated: false, alternative: "import.meta.dirname (ESM)" }`

- `engine.createDualPackage("./dist/cjs/index.js", "./dist/esm/index.js")` ➔
  `{ exports: { ".": { require: "./dist/cjs/index.js", import: "./dist/esm/index.js" } }, type: "module" }`

- `engine.validateImport("./utils.cjs", "esm", "commonjs")` ➔
  `{ valid: true, issue: null, suggestion: "Use .cjs extension for CommonJS in ESM projects" }`
- `engine.getReport()` ➔ `{ projectType: "dual", nodeVersion: "20.0.0", analyses: 3, conversions: 1, issues: 1 }`

---
