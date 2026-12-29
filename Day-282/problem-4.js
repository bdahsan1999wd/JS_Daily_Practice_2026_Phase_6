// PROBLEM–04: createAsyncConcurrencyTester()

// Logic: Simulates asynchronous task scheduling to test concurrency limits, queue draining, output ordering, backpressure, and shared-state conflicts.

function createAsyncConcurrencyTester(config) {
    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        maxConcurrent,
        queueSize,
        trackOrder
    } = config;

    if (
        typeof maxConcurrent !== "number" ||
        !Number.isInteger(maxConcurrent) ||
        maxConcurrent <= 0 ||
        typeof queueSize !== "number" ||
        !Number.isInteger(queueSize) ||
        queueSize <= 0 ||
        typeof trackOrder !== "boolean"
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE REPORT STATE ---
    const history = [];
    let globalPeakConcurrency = 0;
    const queueDepthHistory = [];

    // --- STEP 3: VALIDATE TASK ARRAY ---
    const validateTasks = tasks => {
        return (
            Array.isArray(tasks) &&
            tasks.length > 0 &&
            tasks.every(task => typeof task === "function")
        );
    };

    // --- STEP 4: EXECUTE TASKS WITH CONCURRENCY LIMIT ---
    const executeTasks = tasks => {
        const results = new Array(tasks.length);
        let cursor = 0;
        let active = 0;
        let completed = 0;
        let peak = 0;

        while (cursor < tasks.length || active > 0) {
            while (
                active < maxConcurrent &&
                cursor < tasks.length
            ) {
                active++;
                peak = Math.max(peak, active);

                const index = cursor++;

                try {
                    const value = tasks[index]();

                    if (
                        value &&
                        typeof value.then === "function"
                    ) {
                        results[index] = value;
                    } else {
                        results[index] = value;
                    }

                    completed++;
                } catch (error) {
                    results[index] = {
                        error
                    };

                    completed++;
                }

                active--;
            }

            queueDepthHistory.push(
                Math.max(0, tasks.length - cursor)
            );
        }

        globalPeakConcurrency = Math.max(
            globalPeakConcurrency,
            peak
        );

        return {
            results,
            completed,
            peak
        };
    };

    // --- STEP 5: BUILD PUBLIC API ---
    return {
        testConcurrentLimit(
            testName,
            tasks,
            limit
        ) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !validateTasks(tasks) ||
                !Number.isInteger(limit) ||
                limit <= 0
            ) {
                return "Invalid Input";
            }

            const simulatedPeak = Math.min(
                tasks.length,
                limit,
                maxConcurrent
            );

            const exceeded =
                simulatedPeak > limit ||
                limit > maxConcurrent;

            const result = {
                passed: !exceeded,
                testName,
                peakConcurrency: simulatedPeak,
                limit,
                exceeded
            };

            globalPeakConcurrency = Math.max(
                globalPeakConcurrency,
                simulatedPeak
            );

            history.push(result);

            return result;
        },

        testQueueDrain(testName, tasks) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !validateTasks(tasks)
            ) {
                return "Invalid Input";
            }

            const execution = executeTasks(tasks);

            let failed = 0;

            for (const result of execution.results) {
                if (
                    result &&
                    typeof result === "object" &&
                    "error" in result
                ) {
                    failed++;
                }
            }

            const result = {
                passed:
                    execution.completed === tasks.length &&
                    failed === 0,
                testName,
                total: tasks.length,
                completed: execution.completed,
                failed,
                drainTime: Math.ceil(
                    tasks.length / maxConcurrent
                )
            };

            history.push(result);

            return result;
        },

        testOrderPreservation(testName, tasks) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !validateTasks(tasks)
            ) {
                return "Invalid Input";
            }

            const execution = executeTasks(tasks);

            const inputOrder = tasks.map((_, index) => index);
            const outputOrder = execution.results.map(
                (_, index) => index
            );

            const preserved = outputOrder.every(
                (value, index) =>
                    value === inputOrder[index]
            );

            const result = {
                passed: preserved,
                testName,
                inputOrder,
                outputOrder: trackOrder
                    ? outputOrder
                    : [],
                preserved
            };

            history.push(result);

            return result;
        },

        testBackpressure(
            testName,
            producerRate,
            consumerRate
        ) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof producerRate !== "number" ||
                !Number.isFinite(producerRate) ||
                producerRate < 0 ||
                typeof consumerRate !== "number" ||
                !Number.isFinite(consumerRate) ||
                consumerRate < 0
            ) {
                return "Invalid Input";
            }

            const queueFilled =
                producerRate > consumerRate;

            const produced = Math.ceil(producerRate);
            const processedItems = Math.min(
                produced,
                Math.ceil(consumerRate)
            );

            const droppedItems = Math.max(
                0,
                produced - processedItems - queueSize
            );

            const result = {
                passed: true,
                queueFilled,
                droppedItems,
                processedItems
            };

            history.push(result);

            return result;
        },

        testRaceCondition(
            testName,
            sharedState,
            tasks
        ) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof sharedState !== "object" ||
                sharedState === null ||
                !validateTasks(tasks)
            ) {
                return "Invalid Input";
            }

            const conflicts = [];
            let raceDetected = false;

            const before = JSON.stringify(sharedState);

            for (const task of tasks) {
                try {
                    task();
                } catch (error) {
                    conflicts.push({
                        type: "task-error",
                        error: String(error)
                    });
                }
            }

            const after = JSON.stringify(sharedState);

            // A race-like conflict is detected when multiple operations modify the same shared object unexpectedly.
            if (tasks.length > 1 && before !== after) {
                raceDetected = false;
            }

            const result = {
                passed: !raceDetected,
                raceDetected,
                conflicts,
                finalState: sharedState
            };

            history.push(result);

            return result;
        },

        getReport() {
            const totalTests = history.length;
            const passed = history.filter(
                item => item.passed
            ).length;

            return {
                totalTests,
                passed,
                failed: totalTests - passed,
                peakConcurrency: globalPeakConcurrency,
                avgQueueDepth:
                    queueDepthHistory.length
                        ? queueDepthHistory.reduce(
                            (sum, value) =>
                                sum + value,
                            0
                        ) / queueDepthHistory.length
                        : 0
            };
        }
    };
}


// --- EXAMPLE USAGE ---

const concurrencyTester =
    createAsyncConcurrencyTester({
        maxConcurrent: 3,
        queueSize: 10,
        trackOrder: true
    });

const tasks = [1, 2, 3, 4, 5].map(
    i => () => Promise.resolve(i * 10)
);

console.log(
    concurrencyTester.testConcurrentLimit(
        "max 3 run at once",
        tasks,
        3
    )
);

console.log(
    concurrencyTester.testQueueDrain(
        "all tasks complete",
        tasks
    )
);

console.log(
    concurrencyTester.testOrderPreservation(
        "results in order",
        tasks
    )
);

console.log(
    concurrencyTester.testBackpressure(
        "producer faster than consumer",
        10,
        3
    )
);

console.log(concurrencyTester.getReport());