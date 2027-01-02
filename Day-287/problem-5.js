// PROBLEM–05: createFileWatcherEngine()

// Logic: Simulates a file watcher that tracks change/add/remove events, applies ignore patterns, debounce rules, notifies specific watchers, maintains change history, and generates event reports.

function createFileWatcherEngine(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        watchDir,
        debounceMs,
        ignorePatterns,
        persistent
    } = config;

    if (
        typeof watchDir !== "string" ||
        watchDir.trim() === "" ||
        typeof debounceMs !== "number" ||
        !Number.isFinite(debounceMs) ||
        debounceMs < 0 ||
        !Array.isArray(ignorePatterns) ||
        ignorePatterns.some(
            pattern => typeof pattern !== "string"
        ) ||
        typeof persistent !== "boolean"
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE WATCHER STATE ---

    const watchers = new Map();
    const anyListeners = [];

    const changeHistory = [];

    let watcherCounter = 0;
    let totalEvents = 0;
    let ignored = 0;
    let debounced = 0;

    const lastEventTime = new Map();

    // --- STEP 3: CHECK WHETHER PATH IS INSIDE WATCH DIRECTORY ---

    function isInsideWatchDir(path) {
        return (
            path === watchDir ||
            path.startsWith(
                watchDir.endsWith("/")
                    ? watchDir
                    : `${watchDir}/`
            )
        );
    }

    // --- STEP 4: CONVERT GLOB PATTERN TO REGULAR EXPRESSION ---

    function globToRegex(pattern) {
        let regex = "";
        let i = 0;

        while (i < pattern.length) {
            const char = pattern[i];

            if (
                char === "*" &&
                pattern[i + 1] === "*"
            ) {
                regex += ".*";
                i += 2;
                continue;
            }

            if (char === "*") {
                regex += ".*";
                i++;
                continue;
            }

            if (char === "?") {
                regex += ".";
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

    // --- STEP 5: CHECK IGNORE PATTERNS ---

    function isIgnored(path) {
        const relativePath =
            path.startsWith(`${watchDir}/`)
                ? path.slice(watchDir.length + 1)
                : path;

        return ignorePatterns.some(pattern => {
            const regex = globToRegex(pattern);

            return (
                regex.test(path) ||
                regex.test(relativePath)
            );
        });
    }

    // --- STEP 6: CHECK WHETHER WATCHER MATCHES PATH ---

    function watcherMatches(watcherPath, targetPath) {
        return (
            watcherPath === targetPath ||
            targetPath.startsWith(
                watcherPath.endsWith("/")
                    ? watcherPath
                    : `${watcherPath}/`
            )
        );
    }

    // --- STEP 7: REGISTER FILE WATCHER ---

    function watch(path, events, fn) {
        if (
            typeof path !== "string" ||
            path.trim() === "" ||
            !isInsideWatchDir(path) ||
            !Array.isArray(events) ||
            events.length === 0 ||
            events.some(
                event =>
                    ![
                        "change",
                        "add",
                        "unlink",
                        "addDir",
                        "unlinkDir"
                    ].includes(event)
            ) ||
            typeof fn !== "function"
        ) {
            return "Invalid Input";
        }

        watcherCounter++;

        const watcherId = `w${watcherCounter}`;

        watchers.set(watcherId, {
            watcherId,
            path,
            events: [...events],
            fn,
            active: true
        });

        return {
            watcherId,
            path,
            events: [...events],
            active: true
        };
    }

    // --- STEP 8: STOP WATCHER ---

    function unwatch(watcherId) {
        if (
            typeof watcherId !== "string" ||
            watcherId.trim() === ""
        ) {
            return "Invalid Input";
        }

        const watcher = watchers.get(watcherId);

        if (!watcher) {
            return {
                stopped: false,
                watcherId
            };
        }

        watcher.active = false;
        watchers.delete(watcherId);

        return {
            stopped: true,
            watcherId
        };
    }

    // --- STEP 9: SIMULATE FILE CHANGE ---

    function simulateChange(path, event, content) {
        if (
            typeof path !== "string" ||
            path.trim() === "" ||
            !isInsideWatchDir(path) ||
            ![
                "change",
                "add",
                "unlink",
                "addDir",
                "unlinkDir"
            ].includes(event) ||
            (content !== undefined &&
                typeof content !== "string")
        ) {
            return "Invalid Input";
        }

        // Check ignore patterns first.
        if (isIgnored(path)) {
            ignored++;

            return {
                fired: false,
                watchersFired: [],
                ignored: true,
                debounced: false
            };
        }

        // Apply debounce rule.
        const now = Date.now();
        const eventKey = `${path}:${event}`;

        const previousTime =
            lastEventTime.get(eventKey);

        if (
            previousTime !== undefined &&
            now - previousTime < debounceMs
        ) {
            debounced++;

            return {
                fired: false,
                watchersFired: [],
                ignored: false,
                debounced: true
            };
        }

        lastEventTime.set(eventKey, now);

        // Record the event.
        changeHistory.push({
            path,
            event,
            content:
                content === undefined
                    ? null
                    : content,
            timestamp: now
        });

        totalEvents++;

        const watchersFired = [];

        // Notify matching watchers.
        watchers.forEach(watcher => {
            if (
                watcher.active &&
                watcher.events.includes(event) &&
                watcherMatches(
                    watcher.path,
                    path
                )
            ) {
                watcher.fn(event, path);

                watchersFired.push(
                    watcher.watcherId
                );
            }
        });

        // Notify global listeners.
        anyListeners.forEach(listener => {
            listener(event, path);
        });

        // Non-persistent watchers stop after their first event.
        if (!persistent) {
            watchersFired.forEach(id => {
                watchers.delete(id);
            });
        }

        return {
            fired: watchersFired.length > 0,
            watchersFired,
            ignored: false,
            debounced: false
        };
    }

    // --- STEP 10: GET ACTIVE WATCHERS ---

    function getActiveWatchers() {
        return [...watchers.values()]
            .filter(watcher => watcher.active)
            .map(watcher => ({
                watcherId: watcher.watcherId,
                path: watcher.path,
                events: [...watcher.events]
            }));
    }

    // --- STEP 11: GET CHANGE HISTORY ---

    function getChangeHistory() {
        return changeHistory.map(item => ({
            ...item
        }));
    }

    // --- STEP 12: REGISTER GLOBAL EVENT LISTENER ---

    function onAny(fn) {
        if (typeof fn !== "function") {
            return "Invalid Input";
        }

        anyListeners.push(fn);

        return {
            registered: true,
            listeners: anyListeners.length
        };
    }

    // --- STEP 13: GENERATE CHANGE SUMMARY ---

    function generateChangeSummary() {
        let added = 0;
        let removed = 0;
        let modified = 0;

        changeHistory.forEach(item => {
            if (
                item.event === "add" ||
                item.event === "addDir"
            ) {
                added++;
            }

            if (
                item.event === "unlink" ||
                item.event === "unlinkDir"
            ) {
                removed++;
            }

            if (item.event === "change") {
                modified++;
            }
        });

        return {
            added,
            removed,
            modified,
            total: changeHistory.length
        };
    }

    // --- STEP 14: GENERATE WATCHER REPORT ---

    function getReport() {
        return {
            watchDir,
            activeWatchers: watchers.size,
            totalEvents,
            ignored,
            debounced
        };
    }

    // --- STEP 15: RETURN FILE WATCHER API ---

    return {
        watch,
        unwatch,
        simulateChange,
        getActiveWatchers,
        getChangeHistory,
        onAny,
        generateChangeSummary,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const watcher = createFileWatcherEngine({
    watchDir: "/app/src",
    debounceMs: 300,
    ignorePatterns: [
        "node_modules/**",
        "*.log",
        ".git/**"
    ],
    persistent: true
});

console.log(
    watcher.watch(
        "/app/src",
        ["change", "add"],
        (event, path) =>
            event + ": " + path
    )
);

console.log(
    watcher.watch(
        "/app/src/utils.js",
        ["change"],
        (event, path) =>
            "utils changed"
    )
);

console.log(
    watcher.simulateChange(
        "/app/src/index.js",
        "add",
        "// new file"
    )
);

console.log(
    watcher.simulateChange(
        "/app/src/utils.js",
        "change",
        "// updated"
    )
);

console.log(
    watcher.simulateChange(
        "/app/src/debug.log",
        "add",
        "log content"
    )
);

console.log(
    watcher.generateChangeSummary()
);

console.log(
    watcher.unwatch("w2")
);

console.log(
    watcher.getActiveWatchers()
);

console.log(
    watcher.getReport()
);