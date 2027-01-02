// PROBLEM–02: createDirectoryEngine()

// Logic: Simulates directory creation, removal, recursive listing, copying, glob matching, directory watching, disk usage, and reporting.

function createDirectoryEngine(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        rootDir,
        recursive = false,
        hidden = false
    } = config;

    if (
        typeof rootDir !== "string" ||
        rootDir.trim() === "" ||
        typeof recursive !== "boolean" ||
        typeof hidden !== "boolean"
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE DIRECTORY STATE ---

    const directories = new Set([rootDir]);
    const files = new Map();
    const watchers = new Map();

    let watcherCounter = 0;
    let operations = 0;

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

    // --- STEP 4: CREATE DIRECTORY ---

    function mkdir(path, useRecursive = recursive) {
        const dirPath = normalizePath(path);

        if (
            !dirPath ||
            typeof useRecursive !== "boolean"
        ) {
            return "Invalid Input";
        }

        if (directories.has(dirPath)) {
            operations++;

            return {
                created: false,
                path: dirPath,
                parentsCreated: [],
                error: "Directory already exists"
            };
        }

        const parts = dirPath.split("/");
        const parentsCreated = [];

        let current = "";

        for (let i = 0; i < parts.length; i++) {
            const part = parts[i];

            if (!part) {
                continue;
            }

            current += `/${part}`;

            if (!directories.has(current)) {
                if (!useRecursive && current !== dirPath) {
                    operations++;

                    return "Invalid Input";
                }

                directories.add(current);

                if (current !== dirPath) {
                    parentsCreated.push(current);
                }
            }
        }

        operations++;

        return {
            created: true,
            path: dirPath,
            parentsCreated
        };
    }

    // --- STEP 5: REMOVE DIRECTORY ---

    function rmdir(path, useRecursive = recursive) {
        const dirPath = normalizePath(path);

        if (
            !dirPath ||
            typeof useRecursive !== "boolean"
        ) {
            return "Invalid Input";
        }

        if (!directories.has(dirPath)) {
            return "Directory Not Found";
        }

        if (dirPath === rootDir) {
            return "Invalid Input";
        }

        const childDirs = [...directories].filter(
            dir =>
                dir !== dirPath &&
                dir.startsWith(`${dirPath}/`)
        );

        const childFiles = [...files.keys()].filter(
            file => file.startsWith(`${dirPath}/`)
        );

        if (
            !useRecursive &&
            (childDirs.length > 0 || childFiles.length > 0)
        ) {
            return "Directory Not Empty";
        }

        if (useRecursive) {
            childFiles.forEach(file => files.delete(file));
            childDirs.forEach(dir => directories.delete(dir));
        }

        directories.delete(dirPath);

        operations++;

        return {
            removed: true,
            path: dirPath,
            filesRemoved: useRecursive ? childFiles.length : 0,
            dirsRemoved: useRecursive
                ? childDirs.length + 1
                : 1
        };
    }

    // --- STEP 6: READ DIRECTORY CONTENTS ---

    function readdir(path, options = {}) {
        const dirPath = normalizePath(path);

        if (!dirPath || !directories.has(dirPath)) {
            return "Directory Not Found";
        }

        if (
            typeof options !== "object" ||
            options === null ||
            Array.isArray(options)
        ) {
            return "Invalid Input";
        }

        const {
            recursive: recursiveRead = false,
            withFileTypes = false,
            filter = "all"
        } = options;

        if (
            typeof recursiveRead !== "boolean" ||
            typeof withFileTypes !== "boolean" ||
            !["files", "dirs", "all"].includes(filter)
        ) {
            return "Invalid Input";
        }

        const entries = [];

        // Add child directories.
        directories.forEach(dir => {
            if (dir === dirPath) {
                return;
            }

            if (!dir.startsWith(`${dirPath}/`)) {
                return;
            }

            const remainder = dir.slice(
                dirPath.length + 1
            );

            if (
                !recursiveRead &&
                remainder.includes("/")
            ) {
                return;
            }

            const name = remainder.split("/").pop();

            if (!hidden && name.startsWith(".")) {
                return;
            }

            if (filter === "files") {
                return;
            }

            entries.push(
                withFileTypes
                    ? {
                        name,
                        type: "directory",
                        path: dir
                    }
                    : dir
            );
        });

        // Add child files.
        files.forEach((_, file) => {
            if (!file.startsWith(`${dirPath}/`)) {
                return;
            }

            const remainder = file.slice(
                dirPath.length + 1
            );

            if (
                !recursiveRead &&
                remainder.includes("/")
            ) {
                return;
            }

            const name = remainder.split("/").pop();

            if (!hidden && name.startsWith(".")) {
                return;
            }

            if (filter === "dirs") {
                return;
            }

            entries.push(
                withFileTypes
                    ? {
                        name,
                        type: "file",
                        path: file
                    }
                    : file
            );
        });

        operations++;

        return {
            entries,
            count: entries.length,
            path: dirPath
        };
    }

    // --- STEP 7: COPY DIRECTORY RECURSIVELY ---

    function copyDir(src, dest) {
        const sourcePath = normalizePath(src);
        const destinationPath = normalizePath(dest);

        if (!sourcePath || !destinationPath) {
            return "Invalid Input";
        }

        if (!directories.has(sourcePath)) {
            return "Directory Not Found";
        }

        mkdir(destinationPath, true);

        let filesCopied = 0;
        let dirsCopied = 1;

        [...directories].forEach(dir => {
            if (
                dir !== sourcePath &&
                dir.startsWith(`${sourcePath}/`)
            ) {
                const relative = dir.slice(
                    sourcePath.length + 1
                );

                const target = `${destinationPath}/${relative}`;

                if (!directories.has(target)) {
                    directories.add(target);
                    dirsCopied++;
                }
            }
        });

        [...files.entries()].forEach(([file, data]) => {
            if (!file.startsWith(`${sourcePath}/`)) {
                return;
            }

            const relative = file.slice(
                sourcePath.length + 1
            );

            const target = `${destinationPath}/${relative}`;

            files.set(target, {
                ...data,
                path: target
            });

            filesCopied++;
        });

        operations++;

        return {
            copied: true,
            src: sourcePath,
            dest: destinationPath,
            filesCopied,
            dirsCopied
        };
    }

    // --- STEP 8: CONVERT GLOB PATTERN TO REGULAR EXPRESSION ---

    function globToRegex(pattern) {
        let regex = "";
        let i = 0;

        while (i < pattern.length) {
            const char = pattern[i];

            if (char === "*" && pattern[i + 1] === "*") {
                regex += ".*";
                i += 2;
                continue;
            }

            if (char === "*") {
                regex += "[^/]*";
                i++;
                continue;
            }

            if (char === "?") {
                regex += "[^/]";
                i++;
                continue;
            }

            regex += char.replace(
                /[.+^${}()|[\]\\]/g,
                "\\$&"
            );

            i++;
        }

        return new RegExp(`^${regex}$`);
    }

    // --- STEP 9: FIND PATHS USING GLOB ---

    function glob(pattern, rootPath = rootDir) {
        const basePath = normalizePath(rootPath);

        if (
            typeof pattern !== "string" ||
            pattern.trim() === "" ||
            !basePath
        ) {
            return "Invalid Input";
        }

        const regex = globToRegex(pattern);
        const matches = [];

        const allPaths = [
            ...directories,
            ...files.keys()
        ];

        allPaths.forEach(path => {
            if (!path.startsWith(`${basePath}/`)) {
                return;
            }

            const relative = path.slice(
                basePath.length + 1
            );

            if (regex.test(relative)) {
                matches.push(path);
            }
        });

        operations++;

        return {
            matches,
            count: matches.length
        };
    }

    // --- STEP 10: WATCH DIRECTORY ---

    function watchDir(path, fn) {
        const dirPath = normalizePath(path);

        if (
            !dirPath ||
            !directories.has(dirPath) ||
            typeof fn !== "function"
        ) {
            return "Invalid Input";
        }

        watcherCounter++;

        const watcherId = `w${watcherCounter}`;

        watchers.set(watcherId, {
            watcherId,
            path: dirPath,
            fn
        });

        operations++;

        return {
            watching: true,
            path: dirPath,
            watcherId
        };
    }

    // --- STEP 11: CALCULATE DISK USAGE ---

    function getDiskUsage(path) {
        const dirPath = normalizePath(path);

        if (!dirPath || !directories.has(dirPath)) {
            return "Directory Not Found";
        }

        let sizeKB = 0;
        let fileCount = 0;
        let dirCount = 0;

        files.forEach(file => {
            if (file.path.startsWith(`${dirPath}/`)) {
                sizeKB += file.sizeKB;
                fileCount++;
            }
        });

        directories.forEach(dir => {
            if (
                dir !== dirPath &&
                dir.startsWith(`${dirPath}/`)
            ) {
                dirCount++;
            }
        });

        operations++;

        return {
            path: dirPath,
            sizeKB: Number(sizeKB.toFixed(2)),
            fileCount,
            dirCount
        };
    }

    // --- STEP 12: GENERATE DIRECTORY REPORT ---

    function getReport() {
        return {
            rootDir,
            totalDirs: Math.max(0, directories.size - 1),
            totalFiles: files.size,
            watchedDirs: watchers.size,
            operations
        };
    }

    // --- STEP 13: RETURN DIRECTORY ENGINE API ---

    return {
        mkdir,
        rmdir,
        readdir,
        copyDir,
        glob,
        watchDir,
        getDiskUsage,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const directoryEngine = createDirectoryEngine({
    rootDir: "/app",
    recursive: true,
    hidden: false
});

console.log(
    directoryEngine.mkdir(
        "/app/src/utils",
        true
    )
);

console.log(
    directoryEngine.mkdir(
        "/app/src/utils",
        false
    )
);

console.log(
    directoryEngine.readdir(
        "/app/src",
        {
            recursive: false,
            withFileTypes: true,
            filter: "all"
        }
    )
);

console.log(
    directoryEngine.glob(
        "**/*.js",
        "/app"
    )
);

console.log(
    directoryEngine.glob(
        "src/**",
        "/app"
    )
);

console.log(
    directoryEngine.getDiskUsage("/app")
);

console.log(
    directoryEngine.rmdir(
        "/app/src/utils",
        false
    )
);

console.log(
    directoryEngine.getReport()
);