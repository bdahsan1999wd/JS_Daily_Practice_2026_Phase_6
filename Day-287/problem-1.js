// PROBLEM–01: createVirtualFileSystem()

// Logic: Simulates a virtual file system with file creation, reading, writing, appending, copying, moving, deleting, metadata, and reporting.

function createVirtualFileSystem(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const { rootDir, maxFileSize, encoding } = config;

    if (
        typeof rootDir !== "string" ||
        rootDir.trim() === "" ||
        typeof maxFileSize !== "number" ||
        !Number.isFinite(maxFileSize) ||
        maxFileSize <= 0 ||
        !["utf8", "ascii", "binary"].includes(encoding)
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE FILE SYSTEM STATE ---

    const files = new Map();
    const directories = new Set([rootDir]);
    let operations = 0;
    let clock = 0;

    // --- STEP 3: NORMALIZE PATH ---

    function normalizePath(path) {
        if (typeof path !== "string" || path.trim() === "") {
            return null;
        }

        const parts = path.split("/");
        const result = [];

        for (const part of parts) {
            if (!part || part === ".") {
                continue;
            }

            if (part === "..") {
                result.pop();
            } else {
                result.push(part);
            }
        }

        const normalized = "/" + result.join("/");

        if (
            normalized !== rootDir &&
            !normalized.startsWith(
                rootDir.endsWith("/")
                    ? rootDir
                    : `${rootDir}/`
            )
        ) {
            return null;
        }

        return normalized;
    }

    // --- STEP 4: CALCULATE CONTENT SIZE ---

    function calculateSize(content, fileEncoding) {
        if (fileEncoding === "binary") {
            return content.length;
        }

        if (fileEncoding === "ascii") {
            return content.length;
        }

        return new TextEncoder().encode(content).length;
    }

    function toKB(bytes) {
        return Number((bytes / 1024).toFixed(2));
    }

    // --- STEP 5: CREATE PARENT DIRECTORIES ---

    function ensureParentDirectories(path) {
        const parts = path.split("/");
        parts.pop();

        let current = "";

        for (const part of parts) {
            if (!part) {
                continue;
            }

            current += `/${part}`;

            if (!directories.has(current)) {
                directories.add(current);
            }
        }
    }

    // --- STEP 6: WRITE FILE ---

    function writeFile(path, content, options = {}) {
        if (
            typeof path !== "string" ||
            typeof content !== "string" ||
            typeof options !== "object" ||
            options === null ||
            Array.isArray(options)
        ) {
            return "Invalid Input";
        }

        const filePath = normalizePath(path);

        if (!filePath) {
            return "Invalid Input";
        }

        const fileEncoding = options.encoding ?? encoding;
        const flag = options.flag ?? "w";

        if (
            !["utf8", "ascii", "binary"].includes(fileEncoding) ||
            !["w", "a", "wx"].includes(flag)
        ) {
            return "Invalid Input";
        }

        const exists = files.has(filePath);

        if (flag === "wx" && exists) {
            operations++;

            return {
                success: false,
                path: filePath,
                error: "File already exists (flag: wx)"
            };
        }

        ensureParentDirectories(filePath);

        let finalContent = content;
        let finalEncoding = fileEncoding;
        let created = false;
        let appended = false;

        if (flag === "a" && exists) {
            const existing = files.get(filePath);

            finalContent = existing.content + content;
            finalEncoding = existing.encoding;
            appended = true;
        } else {
            created = !exists;
        }

        const bytes = calculateSize(finalContent, finalEncoding);
        const sizeKB = toKB(bytes);

        if (sizeKB > maxFileSize) {
            return "Invalid Input";
        }

        clock++;

        if (exists) {
            const file = files.get(filePath);

            file.content = finalContent;
            file.encoding = finalEncoding;
            file.size = bytes;
            file.modified = clock;
        } else {
            files.set(filePath, {
                path: filePath,
                content: finalContent,
                encoding: finalEncoding,
                size: bytes,
                created: clock,
                modified: clock
            });
        }

        operations++;

        return {
            success: true,
            path: filePath,
            sizeKB,
            created,
            appended
        };
    }

    // --- STEP 7: READ FILE ---

    function readFile(path, fileEncoding = encoding) {
        const filePath = normalizePath(path);

        if (
            !filePath ||
            !["utf8", "ascii", "binary"].includes(fileEncoding)
        ) {
            return "Invalid Input";
        }

        const file = files.get(filePath);

        operations++;

        if (!file) {
            return "File Not Found";
        }

        return {
            content: file.content,
            path: filePath,
            sizeKB: toKB(file.size),
            encoding: fileEncoding
        };
    }

    // --- STEP 8: DELETE FILE ---

    function deleteFile(path) {
        const filePath = normalizePath(path);

        if (!filePath) {
            return "Invalid Input";
        }

        const deleted = files.delete(filePath);

        operations++;

        return {
            deleted,
            path: filePath
        };
    }

    // --- STEP 9: COPY FILE ---

    function copyFile(src, dest, overwrite) {
        const sourcePath = normalizePath(src);
        const destinationPath = normalizePath(dest);

        if (
            !sourcePath ||
            !destinationPath ||
            typeof overwrite !== "boolean"
        ) {
            return "Invalid Input";
        }

        const source = files.get(sourcePath);

        if (!source) {
            return "File Not Found";
        }

        if (files.has(destinationPath) && !overwrite) {
            return {
                copied: false,
                src: sourcePath,
                dest: destinationPath,
                error: "Destination already exists"
            };
        }

        ensureParentDirectories(destinationPath);

        files.set(destinationPath, {
            ...source,
            path: destinationPath
        });

        operations++;

        return {
            copied: true,
            src: sourcePath,
            dest: destinationPath,
            sizeKB: toKB(source.size)
        };
    }

    // --- STEP 10: MOVE FILE ---

    function moveFile(src, dest) {
        const sourcePath = normalizePath(src);
        const destinationPath = normalizePath(dest);

        if (!sourcePath || !destinationPath) {
            return "Invalid Input";
        }

        const source = files.get(sourcePath);

        if (!source) {
            return "File Not Found";
        }

        ensureParentDirectories(destinationPath);

        files.delete(sourcePath);

        files.set(destinationPath, {
            ...source,
            path: destinationPath
        });

        operations++;

        return {
            moved: true,
            src: sourcePath,
            dest: destinationPath
        };
    }

    // --- STEP 11: CHECK FILE OR DIRECTORY EXISTENCE ---

    function exists(path) {
        const normalized = normalizePath(path);

        if (!normalized) {
            return false;
        }

        return (
            files.has(normalized) ||
            directories.has(normalized)
        );
    }

    // --- STEP 12: GET FILE METADATA ---

    function stat(path) {
        const normalized = normalizePath(path);

        if (!normalized) {
            return "Invalid Input";
        }

        if (files.has(normalized)) {
            const file = files.get(normalized);

            operations++;

            return {
                path: normalized,
                size: toKB(file.size),
                isFile: true,
                isDirectory: false,
                created: file.created,
                modified: file.modified,
                encoding: file.encoding
            };
        }

        if (directories.has(normalized)) {
            operations++;

            return {
                path: normalized,
                size: 0,
                isFile: false,
                isDirectory: true,
                created: 1,
                modified: 1,
                encoding: null
            };
        }

        operations++;

        return "File Not Found";
    }

    // --- STEP 13: GENERATE REPORT ---

    function getReport() {
        let totalBytes = 0;

        files.forEach(file => {
            totalBytes += file.size;
        });

        return {
            rootDir,
            totalFiles: files.size,
            totalDirs: Math.max(0, directories.size - 1),
            totalSizeKB: toKB(totalBytes),
            operations
        };
    }

    // --- STEP 14: RETURN VIRTUAL FILE SYSTEM API ---

    return {
        writeFile,
        readFile,
        deleteFile,
        copyFile,
        moveFile,
        exists,
        stat,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const vfs = createVirtualFileSystem({
    rootDir: "/app",
    maxFileSize: 100,
    encoding: "utf8"
});

console.log(
    vfs.writeFile(
        "/app/hello.txt",
        "Hello World",
        {
            encoding: "utf8",
            flag: "w"
        }
    )
);

console.log(
    vfs.writeFile(
        "/app/hello.txt",
        "\nMore content",
        {
            encoding: "utf8",
            flag: "a"
        }
    )
);

console.log(
    vfs.readFile(
        "/app/hello.txt",
        "utf8"
    )
);

console.log(
    vfs.readFile(
        "/app/missing.txt",
        "utf8"
    )
);

console.log(
    vfs.writeFile(
        "/app/hello.txt",
        "Existing!",
        {
            encoding: "utf8",
            flag: "wx"
        }
    )
);

console.log(
    vfs.copyFile(
        "/app/hello.txt",
        "/app/backup/hello.txt",
        true
    )
);

console.log(
    vfs.stat("/app/hello.txt")
);

console.log(vfs.getReport());