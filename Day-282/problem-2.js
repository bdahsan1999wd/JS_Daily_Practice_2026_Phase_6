// PROBLEM–02: createAsyncTestSuite()

// Logic: Creates an async test suite that supports test registration, lifecycle hooks, simulated timeouts, async errors, and ordered steps.

function createAsyncTestSuite(config) {
    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        suiteName,
        defaultTimeout,
        concurrency
    } = config;

    if (
        typeof suiteName !== "string" ||
        !suiteName.trim() ||
        typeof defaultTimeout !== "number" ||
        !Number.isFinite(defaultTimeout) ||
        defaultTimeout <= 0 ||
        typeof concurrency !== "number" ||
        !Number.isInteger(concurrency) ||
        concurrency <= 0
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---
    const tests = [];
    let beforeEachHook = null;
    let afterEachHook = null;
    const history = [];

    // --- STEP 3: CREATE DEEP EQUALITY HELPER ---
    const isEqual = (a, b) => {
        try {
            return JSON.stringify(a) === JSON.stringify(b);
        } catch {
            return Object.is(a, b);
        }
    };

    // --- STEP 4: CREATE EXPECT API ---
    const createExpect = (actual) => ({
        toBe(expected) {
            if (!Object.is(actual, expected)) {
                throw new Error("Expected values to be identical");
            }
        },

        toEqual(expected) {
            if (!isEqual(actual, expected)) {
                throw new Error("Expected values to be equal");
            }
        },

        toBeTruthy() {
            if (!actual) {
                throw new Error("Expected value to be truthy");
            }
        },

        toBeFalsy() {
            if (actual) {
                throw new Error("Expected value to be falsy");
            }
        }
    });

    // --- STEP 5: SIMULATE ASYNC EXECUTION ---
    const executeAsync = async (fn, timeout) => {
        const started = Date.now();

        try {
            const value = await fn(createExpect);

            const duration = Math.max(1, Date.now() - started);

            return {
                status: duration > timeout ? "timedOut" : "passed",
                duration,
                value
            };
        } catch (error) {
            const duration = Math.max(1, Date.now() - started);

            return {
                status: duration > timeout ? "timedOut" : "failed",
                duration,
                error
            };
        }
    };

    // --- STEP 6: BUILD PUBLIC API ---
    return {
        it(testName, asyncFn, timeout = defaultTimeout) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof asyncFn !== "function" ||
                typeof timeout !== "number" ||
                !Number.isFinite(timeout) ||
                timeout <= 0
            ) {
                return "Invalid Input";
            }

            tests.push({
                name: testName,
                fn: asyncFn,
                timeout,
                concurrent: false
            });

            return true;
        },

        itConcurrent(testName, asyncFn) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof asyncFn !== "function"
            ) {
                return "Invalid Input";
            }

            tests.push({
                name: testName,
                fn: asyncFn,
                timeout: defaultTimeout,
                concurrent: true
            });

            return true;
        },

        beforeEach(asyncFn) {
            if (typeof asyncFn !== "function") {
                return "Invalid Input";
            }

            beforeEachHook = asyncFn;
            return true;
        },

        afterEach(asyncFn) {
            if (typeof asyncFn !== "function") {
                return "Invalid Input";
            }

            afterEachHook = asyncFn;
            return true;
        },

        async run() {
            const started = Date.now();
            const results = [];

            let passed = 0;
            let failed = 0;
            let timedOut = 0;

            // --- STEP 7: RUN TESTS IN REGISTERED ORDER ---
            for (let i = 0; i < tests.length; i += concurrency) {
                const batch = tests.slice(i, i + concurrency);

                const batchResults = await Promise.all(
                    batch.map(async test => {
                        try {
                            if (beforeEachHook) {
                                await beforeEachHook();
                            }

                            const result = await executeAsync(
                                test.fn,
                                test.timeout
                            );

                            if (afterEachHook) {
                                await afterEachHook();
                            }

                            if (result.status === "passed") {
                                passed++;
                            } else if (result.status === "timedOut") {
                                timedOut++;
                            } else {
                                failed++;
                            }

                            return {
                                name: test.name,
                                status: result.status,
                                duration: result.duration
                            };
                        } catch (error) {
                            failed++;

                            return {
                                name: test.name,
                                status: "failed",
                                duration: 1
                            };
                        }
                    })
                );

                results.push(...batchResults);
            }

            const duration = Math.max(1, Date.now() - started);

            const finalResult = {
                total: tests.length,
                passed,
                failed,
                timedOut,
                duration,
                results
            };

            history.push(finalResult);

            return finalResult;
        },

        async testAsyncError(testName, asyncFn, expectedError) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof asyncFn !== "function" ||
                typeof expectedError !== "string"
            ) {
                return "Invalid Input";
            }

            try {
                await asyncFn();

                return {
                    passed: false,
                    testName,
                    caughtError: null,
                    matched: false
                };
            } catch (error) {
                const caughtError =
                    error instanceof Error
                        ? error.message
                        : String(error);

                return {
                    passed: caughtError === expectedError,
                    testName,
                    caughtError,
                    matched: caughtError === expectedError
                };
            }
        },

        async testAsyncSequence(testName, steps) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !Array.isArray(steps) ||
                steps.length === 0
            ) {
                return "Invalid Input";
            }

            const log = [];
            let stepsPassed = 0;

            for (let i = 0; i < steps.length; i++) {
                const step = steps[i];

                if (
                    !step ||
                    typeof step.fn !== "function"
                ) {
                    return "Invalid Input";
                }

                try {
                    const actual = await step.fn();
                    const passed = isEqual(actual, step.expectedResult);

                    if (passed) {
                        stepsPassed++;
                    }

                    log.push({
                        step: i + 1,
                        passed
                    });
                } catch {
                    log.push({
                        step: i + 1,
                        passed: false
                    });
                }
            }

            const stepsFailed = steps.length - stepsPassed;

            return {
                passed: stepsFailed === 0,
                stepsTotal: steps.length,
                stepsPassed,
                stepsFailed,
                log
            };
        },

        getReport() {
            const runs = history;

            const totalTests = tests.length;
            const passed = runs.reduce(
                (sum, run) => sum + run.passed,
                0
            );

            const failed = runs.reduce(
                (sum, run) => sum + run.failed,
                0
            );

            const totalDuration = runs.reduce(
                (sum, run) => sum + run.duration,
                0
            );

            return {
                suiteName,
                totalTests,
                passed,
                failed,
                avgDuration: runs.length
                    ? totalDuration / runs.length
                    : 0
            };
        }
    };
}


// --- EXAMPLE USAGE ---

const asyncSuite = createAsyncTestSuite({
    suiteName: "API Tests",
    defaultTimeout: 50,
    concurrency: 3
});

asyncSuite.beforeEach(async () => "DB connected");

asyncSuite.afterEach(async () => "DB disconnected");

asyncSuite.it(
    "fetches user successfully",
    async expect => {
        const user = await Promise.resolve({
            id: 1,
            name: "Rahim"
        });

        expect(user).toEqual({
            id: 1,
            name: "Rahim"
        });
    }
);

asyncSuite.it(
    "handles network error",
    async expect => {
        try {
            await Promise.reject(
                new Error("Network Error")
            );
        } catch (error) {
            expect(error.message).toBe("Network Error");
        }
    }
);


(async () => {
    console.log(
        await asyncSuite.testAsyncError(
            "rejects invalid id",
            async () => {
                throw new Error("Invalid ID");
            },
            "Invalid ID"
        )
    );

    console.log(
        await asyncSuite.testAsyncSequence(
            "login flow",
            [
                {
                    fn: async () => "authenticated",
                    expectedResult: "authenticated"
                },
                {
                    fn: async () => ({ token: "abc123" }),
                    expectedResult: { token: "abc123" }
                },
                {
                    fn: async () => "profile loaded",
                    expectedResult: "profile loaded"
                }
            ]
        )
    );

    console.log(await asyncSuite.run());
    console.log(asyncSuite.getReport());
})();