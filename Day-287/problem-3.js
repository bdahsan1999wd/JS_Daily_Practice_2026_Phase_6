// PROBLEM–03: createAsyncFileEngine()

// Logic: Simulates asynchronous file operations with concurrency control, retries, batch processing, file transformation, watching, and atomic writes.

function createAsyncFileEngine(config) {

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
        concurrency,
        retries
    } = config;

    if (
        typeof rootDir !== "string" ||
        rootDir.trim() === "" ||
        typeof concurrency !== "number" ||
        !Number.isInteger(concurrency) ||
        concurrency <= 0 ||
        typeof retries !== "number" ||
        !Number.isInteger(retries) ||
        retries < 0
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE FILE STATE ---

    const files = new Map();
    const watchers = new Map();

    let watcherCounter = 0;

    let totalAsync = 0;
    let succeeded = 0;
    let failed = 0;
    let retried = 0;

    // --- STEP 3: VALIDATE FILE PATH ---

    function isValidPath(path) {
        return (
            typeof path === "string" &&
            path.trim() !== "" &&
            (
                path === rootDir ||
                path.startsWith(
                    rootDir.endsWith("/")
                        ? rootDir
                        : `${rootDir}/`
                )
            )
        );
    }

    // --- STEP 4: SIMULATE ASYNC DELAY ---

    function delay() {
        return new Promise(resolve => {
            setTimeout(resolve, 0);
        });
    }

    // --- STEP 5: READ FILE ASYNCHRONOUSLY ---

    async function readFileAsync(path) {
        if (!isValidPath(path)) {
            return Promise.reject("Invalid Input");
        }

        totalAsync++;

        await delay();

        if (!files.has(path)) {
            failed++;
            return Promise.reject("File Not Found");
        }

        succeeded++;

        return files.get(path);
    }

    // --- STEP 6: WRITE FILE ASYNCHRONOUSLY ---

    async function writeFileAsync(path, content) {
        if (
            !isValidPath(path) ||
            typeof content !== "string"
        ) {
            return Promise.reject("Invalid Input");
        }

        totalAsync++;

        await delay();

        files.set(path, content);

        succeeded++;

        return true;
    }

    // --- STEP 7: CREATE CONCURRENCY-LIMITED WORKER ---

    async function runWithConcurrency(items, worker) {
        const results = new Array(items.length);
        let nextIndex = 0;

        async function runner() {
            while (true) {
                const index = nextIndex++;

                if (index >= items.length) {
                    return;
                }

                results[index] = await worker(
                    items[index],
                    index
                );
            }
        }

        const workers = [];

        const workerCount = Math.min(
            concurrency,
            items.length
        );

        for (let i = 0; i < workerCount; i++) {
            workers.push(runner());
        }

        await Promise.all(workers);

        return results;
    }

    // --- STEP 8: READ MULTIPLE FILES ---

    async function readMultiple(paths) {
        if (
            !Array.isArray(paths) ||
            paths.some(path => !isValidPath(path))
        ) {
            return "Invalid Input";
        }

        const results = await runWithConcurrency(
            paths,
            async path => {
                try {
                    const content = await readFileAsync(path);

                    return {
                        path,
                        content,
                        error: null
                    };
                } catch (error) {
                    return {
                        path,
                        content: null,
                        error
                    };
                }
            }
        );

        return {
            results,
            succeeded: results.filter(
                item => item.error === null
            ).length,
            failed: results.filter(
                item => item.error !== null
            ).length
        };
    }

    // --- STEP 9: WRITE MULTIPLE FILES ---

    async function writeMultiple(fileList) {
        if (
            !Array.isArray(fileList) ||
            fileList.some(
                file =>
                    typeof file !== "object" ||
                    file === null ||
                    typeof file.path !== "string" ||
                    typeof file.content !== "string"
            )
        ) {
            return "Invalid Input";
        }

        const results = await runWithConcurrency(
            fileList,
            async file => {
                try {
                    await writeFileAsync(
                        file.path,
                        file.content
                    );

                    return {
                        path: file.path,
                        success: true,
                        error: null
                    };
                } catch (error) {
                    return {
                        path: file.path,
                        success: false,
                        error
                    };
                }
            }
        );

        return {
            results,
            succeeded: results.filter(
                item => item.success
            ).length,
            failed: results.filter(
                item => !item.success
            ).length
        };
    }

    // --- STEP 10: PROCESS FILES WITH TRANSFORMATION ---

    async function processFiles(paths, transformFn) {
        if (
            !Array.isArray(paths) ||
            paths.some(path => !isValidPath(path)) ||
            typeof transformFn !== "function"
        ) {
            return "Invalid Input";
        }

        const failedFiles = [];
        let processed = 0;
        let transformedCount = 0;

        await runWithConcurrency(
            paths,
            async path => {
                try {
                    const content = await readFileAsync(path);
                    const transformed = await transformFn(content);

                    if (typeof transformed !== "string") {
                        throw new Error(
                            "Transform function must return a string"
                        );
                    }

                    await writeFileAsync(
                        path,
                        transformed
                    );

                    processed++;
                    transformedCount++;
                } catch (error) {
                    failedFiles.push({
                        path,
                        error:
                            error instanceof Error
                                ? error.message
                                : error
                    });
                }
            }
        );

        return {
            processed,
            failed: failedFiles,
            transformedCount
        };
    }

    // --- STEP 11: SIMULATE ASYNC FILE WATCHING ---

    async function watchFile(path, fn) {
        if (
            !isValidPath(path) ||
            typeof fn !== "function"
        ) {
            return Promise.reject("Invalid Input");
        }

        watcherCounter++;

        const watcherId = `w${watcherCounter}`;

        watchers.set(watcherId, {
            watcherId,
            path,
            fn
        });

        await delay();

        return {
            watching: true,
            path,
            watcherId
        };
    }

    // --- STEP 12: PERFORM ATOMIC WRITE ---

    function atomicWrite(path, content) {
        if (
            !isValidPath(path) ||
            typeof content !== "string"
        ) {
            return "Invalid Input";
        }

        const tmpPath = `${path}.tmp`;

        totalAsync++;

        files.set(tmpPath, content);

        files.set(path, files.get(tmpPath));

        files.delete(tmpPath);

        succeeded++;

        return {
            success: true,
            path,
            tmpPath,
            atomic: true
        };
    }

    // --- STEP 13: GENERATE ASYNC OPERATION REPORT ---

    function getReport() {
        return {
            rootDir,
            concurrency,
            totalAsync,
            succeeded,
            failed,
            retried
        };
    }

    // --- STEP 14: RETURN ASYNC FILE ENGINE API ---

    return {
        readFileAsync,
        writeFileAsync,
        readMultiple,
        writeMultiple,
        processFiles,
        watchFile,
        atomicWrite,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const asyncEngine = createAsyncFileEngine({
    rootDir: "/app",
    concurrency: 3,
    retries: 2
});

asyncEngine.writeFileAsync(
    "/app/a.txt",
    "Content A"
).then(console.log);

asyncEngine.writeFileAsync(
    "/app/b.txt",
    "Content B"
).then(console.log);

asyncEngine.writeFileAsync(
    "/app/c.txt",
    "Content C"
).then(console.log);

asyncEngine.readMultiple([
    "/app/a.txt",
    "/app/b.txt",
    "/app/c.txt",
    "/app/missing.txt"
]).then(console.log);

asyncEngine.processFiles(
    [
        "/app/a.txt",
        "/app/b.txt"
    ],
    content => content.toUpperCase()
).then(console.log);

console.log(
    asyncEngine.atomicWrite(
        "/app/config.json",
        '{"key":"value"}'
    )
);

console.log(asyncEngine.getReport());