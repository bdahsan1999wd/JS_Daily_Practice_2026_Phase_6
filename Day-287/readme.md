# 🎓 JS DAILY PRACTICE – DAY-287

📅 **Goal:** File System Operations Engine
🎯 **Focus:** Read/Write/Delete • Path Handling • Directory Operations • File Watching • Encoding • Async File Operations

---

## ⚠️ General Rules

- Solve every problem using a **function**.
- **Return** the result (❌ do not use `console.log` inside the function).
- Proper **input validation** is mandatory (check types and ranges).
- If input is invalid → return `"Invalid Input"`.

---

## 🧩 PROBLEM–01: 📁 Virtual File System Engine

⚠️ **Function Name:** `createVirtualFileSystem()`

| Input      | `config` (object) |
| :--------- | :---------------- |
| **Output** | object (VFS API)  |

**Rules:**

`config` object:

- `rootDir` (string) — root directory (e.g., `"/"`)
- `maxFileSize` (number) — max file size in KB
- `encoding` → `"utf8"` | `"ascii"` | `"binary"`

**Virtual File System API (returned object):**

- `writeFile(path, content, options)` → creates or overwrites file:
  - `options`: `{ encoding, flag: "w"|"a"|"wx" }`
  - `"wx"` → fails if file exists
  - `"a"` → appends to file
  - Returns `{ success, path, sizeKB, created, appended }`
- `readFile(path, encoding)` → reads file content:
  - Returns `{ content, path, sizeKB, encoding }` or `"File Not Found"`
- `deleteFile(path)` → removes file → returns `{ deleted, path }`
- `copyFile(src, dest, overwrite)` → copies file
  - Returns `{ copied, src, dest, sizeKB }`
- `moveFile(src, dest)` → moves/renames file
  - Returns `{ moved, src, dest }`
- `exists(path)` → returns boolean
- `stat(path)` → returns file metadata:
  - `{ path, size, isFile, isDirectory, created, modified, encoding }`
- `getReport()` → returns `{ rootDir, totalFiles, totalDirs, totalSizeKB, operations }`

| Challenge 📢 | Return VFS API. If config invalid → `"Invalid Input"` |
| :----------- | :---------------------------------------------------- |

**Sample Input & Output:**

- `const vfs = createVirtualFileSystem({ rootDir: "/app", maxFileSize: 100, encoding: "utf8" })`
-
- `vfs.writeFile("/app/hello.txt", "Hello World", { encoding: "utf8", flag: "w" })` ➔
  `{ success: true, path: "/app/hello.txt", sizeKB: 0.01, created: true, appended: false }`

- `vfs.writeFile("/app/hello.txt", "\nMore content", { encoding: "utf8", flag: "a" })` ➔
  `{ success: true, path: "/app/hello.txt", sizeKB: 0.02, created: false, appended: true }`

- `vfs.readFile("/app/hello.txt", "utf8")` ➔
  `{ content: "Hello World\nMore content", path: "/app/hello.txt", sizeKB: 0.02, encoding: "utf8" }`

- `vfs.readFile("/app/missing.txt", "utf8")` ➔ `"File Not Found"`
-
- `vfs.writeFile("/app/hello.txt", "Existing!", { encoding: "utf8", flag: "wx" })` ➔
  `{ success: false, path: "/app/hello.txt", error: "File already exists (flag: wx)" }`

- `vfs.copyFile("/app/hello.txt", "/app/backup/hello.txt", true)` ➔
  `{ copied: true, src: "/app/hello.txt", dest: "/app/backup/hello.txt", sizeKB: 0.02 }`

- `vfs.stat("/app/hello.txt")` ➔
  `{ path: "/app/hello.txt", size: 0.02, isFile: true, isDirectory: false, created: 1, modified: 2, encoding: "utf8" }`

- `vfs.getReport()` ➔ `{ rootDir: "/app", totalFiles: 2, totalDirs: 1, totalSizeKB: 0.04, operations: 7 }`

---

## 🧩 PROBLEM–02: 📂 Directory Operations Engine

⚠️ **Function Name:** `createDirectoryEngine()`

| Input      | `config` (object)      |
| :--------- | :--------------------- |
| **Output** | object (directory API) |

**Rules:**

`config` object:

- `rootDir` (string)
- `recursive` (boolean) — default recursive behavior
- `hidden` (boolean) — include hidden files (starting with `.`)

**Directory Engine API (returned object):**

- `mkdir(path, recursive)` → creates directory (and parents if recursive)
  - Returns `{ created, path, parentsCreated[] }`
- `rmdir(path, recursive)` → removes directory
  - Non-empty without recursive → `"Directory Not Empty"`
  - Returns `{ removed, path, filesRemoved, dirsRemoved }`
- `readdir(path, options)` → lists directory contents:
  - `options`: `{ recursive, withFileTypes, filter: "files"|"dirs"|"all" }`
  - Returns `{ entries[], count, path }`
- `copyDir(src, dest)` → recursively copies directory
  - Returns `{ copied, src, dest, filesCopied, dirsCopied }`
- `glob(pattern, rootPath)` → finds files matching pattern:
  - Supports `*` (any chars), `**` (any depth), `?` (single char)
  - Returns `{ matches[], count }`
- `watchDir(path, fn)` → simulates directory watching:
  - `fn(event, filename)` called on changes
  - Returns `{ watching, path, watcherId }`
- `getDiskUsage(path)` → returns `{ path, sizeKB, fileCount, dirCount }`
- `getReport()` → returns `{ rootDir, totalDirs, totalFiles, watchedDirs, operations }`

| Challenge 📢 | Return directory engine API. If config invalid → `"Invalid Input"` |
| :----------- | :----------------------------------------------------------------- |

**Sample Input & Output:**

- `const engine = createDirectoryEngine({ rootDir: "/app", recursive: true, hidden: false })`
-
- `engine.mkdir("/app/src/utils", true)` ➔
  `{ created: true, path: "/app/src/utils", parentsCreated: ["/app/src"] }`

- `engine.mkdir("/app/src/utils", false)` ➔
  `{ created: false, path: "/app/src/utils", error: "Directory already exists" }`

- `engine.readdir("/app/src", { recursive: false, withFileTypes: true, filter: "all" })` ➔
  `{ entries: [{ name: "utils", type: "directory", path: "/app/src/utils" }], count: 1, path: "/app/src" }`

- `engine.glob("**/*.js", "/app")` ➔ `{ matches: [], count: 0 }`
-
- `engine.glob("src/**", "/app")` ➔ `{ matches: ["/app/src/utils"], count: 1 }`
-
- `engine.getDiskUsage("/app")` ➔ `{ path: "/app", sizeKB: 0, fileCount: 0, dirCount: 2 }`
-
- `engine.rmdir("/app/src/utils", false)` ➔ `{ removed: true, path: "/app/src/utils", filesRemoved: 0, dirsRemoved: 1 }`
-
- `engine.getReport()` ➔ `{ rootDir: "/app", totalDirs: 1, totalFiles: 0, watchedDirs: 0, operations: 7 }`

---

## 🧩 PROBLEM–03: 🔄 Async File Operations Engine

⚠️ **Function Name:** `createAsyncFileEngine()`

| Input      | `config` (object)       |
| :--------- | :---------------------- |
| **Output** | object (async file API) |

**Rules:**

`config` object:

- `rootDir` (string)
- `concurrency` (number) — max parallel file operations
- `retries` (number) — retry failed operations

**Async File Engine API (returned object):**

- `readFileAsync(path)` → returns Promise resolving to file content
- `writeFileAsync(path, content)` → returns Promise resolving on success
- `readMultiple(paths[])` → reads multiple files in parallel (up to concurrency limit)
  - Returns `{ results: [{ path, content, error }], succeeded, failed }`
- `writeMultiple(files[])` → writes multiple files in parallel:
  - `files`: `[{ path, content }]`
  - Returns `{ results: [{ path, success, error }], succeeded, failed }`
- `processFiles(paths[], transformFn)` → reads → transforms → writes back:
  - Returns `{ processed, failed[], transformedCount }`
- `watchFile(path, fn)` → simulates async file watching:
  - `fn(event, data)` called on changes
  - Returns Promise resolving to `{ watching, path, watcherId }`
- `atomicWrite(path, content)` → write to temp file then rename (atomic):
  - Returns `{ success, path, tmpPath, atomic: true }`
- `getReport()` → returns `{ rootDir, concurrency, totalAsync, succeeded, failed, retried }`

| Challenge 📢 | Return async file engine API. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------------ |

**Sample Input & Output:**

- `const engine = createAsyncFileEngine({ rootDir: "/app", concurrency: 3, retries: 2 })`
-
- `engine.writeFileAsync("/app/a.txt", "Content A")` _(Promise resolves)_
- `engine.writeFileAsync("/app/b.txt", "Content B")`
- `engine.writeFileAsync("/app/c.txt", "Content C")`
-
- `engine.readMultiple(["/app/a.txt", "/app/b.txt", "/app/c.txt", "/app/missing.txt"])` ➔
  `{`
  `results: [`
  `{ path: "/app/a.txt", content: "Content A", error: null },`
  `{ path: "/app/b.txt", content: "Content B", error: null },`
  `{ path: "/app/c.txt", content: "Content C", error: null },`
  `{ path: "/app/missing.txt", content: null, error: "File Not Found" }`
  `],`
  `succeeded: 3,`
  `failed: 1`
  `}`

- `engine.processFiles(["/app/a.txt", "/app/b.txt"], (content) => content.toUpperCase())` ➔
  `{ processed: 2, failed: [], transformedCount: 2 }`

- `engine.atomicWrite("/app/config.json", '{"key":"value"}')` ➔
  `{ success: true, path: "/app/config.json", tmpPath: "/app/config.json.tmp", atomic: true }`

- `engine.getReport()` ➔ `{ rootDir: "/app", concurrency: 3, totalAsync: 8, succeeded: 7, failed: 1, retried: 0 }`

---

## 🧩 PROBLEM–04: 🛤️ Path Resolution Engine

⚠️ **Function Name:** `createPathEngine()`

| Input      | `config` (object) |
| :--------- | :---------------- |
| **Output** | object (path API) |

**Rules:**

`config` object:

- `platform` → `"posix"` | `"win32"`
- `cwd` (string) — current working directory
- `separator` → `"/"` (posix) or `"\\"` (win32)

**Path Engine API (returned object):**

- `join(...parts)` → joins path segments:
  - Handles trailing/leading slashes, `..`, `.`
  - Returns resolved path string
- `resolve(...parts)` → resolves to absolute path from `cwd`
- `relative(from, to)` → returns relative path between two absolute paths
- `normalize(path)` → normalizes path (removes `..`, double slashes)
- `parse(path)` → parses path into components:
  - Returns `{ root, dir, base, ext, name }`
- `format(pathObj)` → builds path from components (reverse of parse)
- `extname(path)` → returns file extension (e.g., `".js"`)
- `basename(path, ext)` → returns filename, optionally strips extension
- `dirname(path)` → returns directory portion
- `isAbsolute(path)` → returns boolean
- `getReport()` → returns `{ platform, cwd, separator, operationsRun }`

| Challenge 📢 | Return path engine API. If config invalid → `"Invalid Input"` |
| :----------- | :------------------------------------------------------------ |

**Sample Input & Output:**

- `const engine = createPathEngine({ platform: "posix", cwd: "/app/src", separator: "/" })`
-
- `engine.join("/app", "src", "utils", "helper.js")` ➔ `"/app/src/utils/helper.js"`
-
- `engine.join("/app/src", "../config", "index.js")` ➔ `"/app/config/index.js"`
-
- `engine.resolve("../utils", "helper.js")` ➔ `"/app/utils/helper.js"`
-
- `engine.relative("/app/src", "/app/dist/output.js")` ➔ `"../dist/output.js"`
-
- `engine.normalize("/app//src/../src/./utils")` ➔ `"/app/src/utils"`
-
- `engine.parse("/app/src/utils/helper.js")` ➔
  `{ root: "/", dir: "/app/src/utils", base: "helper.js", ext: ".js", name: "helper" }`

- `engine.format({ root: "/", dir: "/app/src", base: "index.js" })` ➔ `"/app/src/index.js"`
-
- `engine.extname("/app/src/index.ts")` ➔ `".ts"`
-
- `engine.basename("/app/src/utils/helper.js", ".js")` ➔ `"helper"`
-
- `engine.dirname("/app/src/utils/helper.js")` ➔ `"/app/src/utils"`
-
- `engine.isAbsolute("/app/src")` ➔ `true`
-
- `engine.isAbsolute("./relative")` ➔ `false`
-
- `engine.getReport()` ➔ `{ platform: "posix", cwd: "/app/src", separator: "/", operationsRun: 11 }`

---

## 🧩 PROBLEM–05: 👁️ File Watcher & Change Detection Engine

⚠️ **Function Name:** `createFileWatcherEngine()`

| Input      | `config` (object)    |
| :--------- | :------------------- |
| **Output** | object (watcher API) |

**Rules:**

`config` object:

- `watchDir` (string)
- `debounceMs` (number) — debounce rapid changes
- `ignorePatterns` (array of strings) — glob patterns to ignore (e.g., `["node_modules/**", "*.log"]`)
- `persistent` (boolean) — keep watching after event

**File Watcher Engine API (returned object):**

- `watch(path, events[], fn)` → watches path for specific events:
  - `events` → `["change", "add", "unlink", "addDir", "unlinkDir"]`
  - Returns `{ watcherId, path, events, active }`
- `unwatch(watcherId)` → stops watching → returns `{ stopped, watcherId }`
- `simulateChange(path, event, content)` → simulates a file change event:
  - Fires matching watchers (respecting debounce and ignore patterns)
  - Returns `{ fired, watchersFired[], ignored, debounced }`
- `getActiveWatchers()` → returns all active watcher descriptors
- `getChangeHistory()` → returns log of all simulated changes
- `onAny(fn)` → listens to ALL file events
- `generateChangeSummary()` → returns `{ added, removed, modified, total }` from history
- `getReport()` → returns `{ watchDir, activeWatchers, totalEvents, ignored, debounced }`

| Challenge 📢 | Return watcher API. If config invalid → `"Invalid Input"` |
| :----------- | :-------------------------------------------------------- |

**Sample Input & Output:**

- `const watcher = createFileWatcherEngine({ watchDir: "/app/src", debounceMs: 300, ignorePatterns: ["node_modules/**", "*.log", ".git/**"], persistent: true })`
-
- `watcher.watch("/app/src", ["change", "add"], (event, path) => event + ": " + path)` ➔
  `{ watcherId: "w1", path: "/app/src", events: ["change", "add"], active: true }`

- `watcher.watch("/app/src/utils.js", ["change"], (event, path) => "utils changed")` ➔
  `{ watcherId: "w2", path: "/app/src/utils.js", events: ["change"], active: true }`

- `watcher.simulateChange("/app/src/index.js", "add", "// new file")` ➔
  `{ fired: true, watchersFired: ["w1"], ignored: false, debounced: false }`

- `watcher.simulateChange("/app/src/utils.js", "change", "// updated")` ➔
  `{ fired: true, watchersFired: ["w1", "w2"], ignored: false, debounced: false }`

- `watcher.simulateChange("/app/src/debug.log", "add", "log content")` ➔
  `{ fired: false, watchersFired: [], ignored: true, debounced: false }`

- `watcher.generateChangeSummary()` ➔ `{ added: 1, removed: 0, modified: 1, total: 2 }`
-
- `watcher.unwatch("w2")` ➔ `{ stopped: true, watcherId: "w2" }`
-
- `watcher.getActiveWatchers()` ➔ `[{ watcherId: "w1", path: "/app/src", events: ["change", "add"] }]`
-
- `watcher.getReport()` ➔ `{ watchDir: "/app/src", activeWatchers: 1, totalEvents: 2, ignored: 1, debounced: 0 }`

---
