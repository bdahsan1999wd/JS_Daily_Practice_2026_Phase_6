// PROBLEM–03: createAsyncTDDEngine()

// Logic: Provides an asynchronous Red-Green-Refactor workflow, retry testing, promise error testing, and fake timer simulation.

function createAsyncTDDEngine(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        featureName,
        timeout,
        retries
    } = config;

    if (
        typeof featureName !== "string" ||
        featureName.trim() === "" ||
        typeof timeout !== "number" ||
        !Number.isFinite(timeout) ||
        timeout <= 0 ||
        !Number.isInteger(retries) ||
        retries < 0
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---

    const asyncTests = [];
    const timerTests = [];
    const retryTests = [];

    let currentImplementation = null;
    let currentPhase = "idle";
    let cycles = 0;

    // --- STEP 3: RUN ASYNC TEST SAFELY ---

    async function executeAsyncTest(test) {
        try {
            await test(testExpect);

            return {
                passed: true,
                reason: ""
            };
        } catch (error) {
            return {
                passed: false,
                reason:
                    error instanceof Error
                        ? error.message
                        : String(error)
            };
        }
    }

    // --- STEP 4: CREATE ASYNC EXPECT API ---

    function testExpect(actual) {
        return {
            toBe(expected) {
                if (!Object.is(actual, expected)) {
                    throw new Error(
                        `Expected ${JSON.stringify(expected)}`
                    );
                }
            },

            toEqual(expected) {
                if (
                    JSON.stringify(actual) !==
                    JSON.stringify(expected)
                ) {
                    throw new Error(
                        "Values are not equal"
                    );
                }
            },

            toBeTruthy() {
                if (!actual) {
                    throw new Error(
                        "Expected truthy value"
                    );
                }
            }
        };
    }

    // --- STEP 5: RED ASYNC PHASE ---

    async function redAsync(
        testName,
        asyncTestFn
    ) {
        if (
            typeof testName !== "string" ||
            testName.trim() === "" ||
            typeof asyncTestFn !== "function"
        ) {
            return "Invalid Input";
        }

        currentPhase = "red";

        const result =
            await executeAsyncTest(asyncTestFn);

        asyncTests.push({
            name: testName,
            test: asyncTestFn,
            redFailed: !result.passed,
            passed: false
        });

        return {
            phase: "red",
            testName,
            failed: !result.passed,
            reason: result.reason
        };
    }

    // --- STEP 6: GREEN ASYNC PHASE ---

    async function greenAsync(asyncImplementation) {
        if (
            typeof asyncImplementation !== "function"
        ) {
            return "Invalid Input";
        }

        currentPhase = "green";

        currentImplementation =
            asyncImplementation;

        let testsPassing = 0;

        for (const test of asyncTests) {
            const result =
                await executeAsyncTest(
                    test.test
                );

            test.passed = result.passed;

            if (result.passed) {
                testsPassing++;
            }
        }

        const allGreen =
            asyncTests.length > 0 &&
            testsPassing === asyncTests.length;

        if (allGreen) {
            cycles++;
        }

        return {
            phase: "green",
            testsPassing,
            allGreen
        };
    }

    // --- STEP 7: REFACTOR ASYNC PHASE ---

    async function refactorAsync(
        newAsyncImpl
    ) {
        if (
            typeof newAsyncImpl !== "function"
        ) {
            return "Invalid Input";
        }

        currentPhase = "refactor";

        let allStillGreen = true;

        for (const test of asyncTests) {
            const result =
                await executeAsyncTest(
                    test.test
                );

            if (!result.passed) {
                allStillGreen = false;
            }
        }

        if (allStillGreen) {
            currentImplementation =
                newAsyncImpl;
        }

        currentPhase = "idle";

        return {
            phase: "refactor",
            allStillGreen,
            cycleComplete: allStillGreen
        };
    }

    // --- STEP 8: FAKE TIMER TEST ---

    async function testWithFakeTimers(
        testName,
        timerFn,
        advanceMs
    ) {
        if (
            typeof testName !== "string" ||
            testName.trim() === "" ||
            typeof timerFn !== "function" ||
            typeof advanceMs !== "number" ||
            !Number.isFinite(advanceMs) ||
            advanceMs < 0
        ) {
            return "Invalid Input";
        }

        let timersFired = 0;
        let result;

        const fakeSetTimeout = (
            callback,
            delay
        ) => {
            if (delay <= advanceMs) {
                timersFired++;

                result = callback();
            }
        };

        try {
            result = await timerFn(
                fakeSetTimeout
            );

            const passed = timersFired > 0;

            const output = {
                passed,
                testName,
                timersFired,
                result
            };

            timerTests.push(output);

            return output;
        } catch (error) {
            const output = {
                passed: false,
                testName,
                timersFired,
                result:
                    error instanceof Error
                        ? error.message
                        : String(error)
            };

            timerTests.push(output);

            return output;
        }
    }

    // --- STEP 9: TEST RETRY BEHAVIOR ---

    async function testRetryBehavior(
        testName,
        fn,
        failTimes,
        expectedRetries
    ) {
        if (
            typeof testName !== "string" ||
            typeof fn !== "function" ||
            !Number.isInteger(failTimes) ||
            failTimes < 0 ||
            !Number.isInteger(expectedRetries) ||
            expectedRetries < 0
        ) {
            return "Invalid Input";
        }

        let attempts = 0;
        let succeeded = false;

        const maxAttempts =
            expectedRetries + 1;

        while (
            attempts < maxAttempts
        ) {
            attempts++;

            try {
                await fn(attempts - 1);
                succeeded = true;
                break;
            } catch {
                if (
                    attempts >= maxAttempts
                ) {
                    break;
                }
            }
        }

        const expectedAttempts =
            failTimes + 1;

        const passed =
            succeeded &&
            attempts === expectedAttempts &&
            expectedRetries === failTimes;

        const output = {
            passed,
            testName,
            retried: attempts > 1,
            succeeded,
            attempts
        };

        retryTests.push(output);

        return output;
    }

    // --- STEP 10: TEST ASYNC ERROR ---

    async function testAsyncError(
        testName,
        fn,
        expectedError
    ) {
        if (
            typeof testName !== "string" ||
            typeof fn !== "function" ||
            typeof expectedError !== "string"
        ) {
            return "Invalid Input";
        }

        let caughtError = null;

        try {
            await fn();
        } catch (error) {
            caughtError =
                error instanceof Error
                    ? error.message
                    : String(error);
        }

        const matched =
            caughtError === expectedError;

        const output = {
            passed: matched,
            testName,
            caughtError,
            matched
        };

        asyncTests.push({
            name: testName,
            test: fn,
            passed: matched
        });

        return output;
    }

    // --- STEP 11: GENERATE REPORT ---

    function getReport() {
        const allTests =
            asyncTests.length +
            timerTests.length +
            retryTests.length;

        const passed =
            asyncTests.filter(
                test => test.passed
            ).length +
            timerTests.filter(
                test => test.passed
            ).length +
            retryTests.filter(
                test => test.passed
            ).length;

        return {
            featureName,
            cycles,
            asyncTests: asyncTests.length,
            timerTests: timerTests.length,
            retryTests: retryTests.length,
            passRate:
                allTests === 0
                    ? "0.00%"
                    : `${(
                        passed /
                        allTests *
                        100
                    ).toFixed(2)}%`
        };
    }

    // --- STEP 12: RETURN PUBLIC API ---

    return {
        redAsync,
        greenAsync,
        refactorAsync,
        testWithFakeTimers,
        testRetryBehavior,
        testAsyncError,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const asyncEngine = createAsyncTDDEngine({
    featureName: "Async User Fetcher",
    timeout: 100,
    retries: 3
});

asyncEngine.redAsync(
    "fetches user by id",
    async expect => {
        const user = await Promise.reject(
            new Error("fetchUser is not defined")
        );

        expect(user).toEqual({
            id: 1,
            name: "Rahim"
        });
    }
).then(console.log);

asyncEngine.greenAsync(
    async id => {
        if (id < 1) {
            throw new Error("Invalid ID");
        }

        return {
            id,
            name: "Rahim"
        };
    }
).then(console.log);

asyncEngine.testRetryBehavior(
    "retries on network error",
    async attempt => {
        if (attempt < 2) {
            throw new Error("Network Error");
        }

        return "ok";
    },
    2,
    2
).then(console.log);

asyncEngine.testAsyncError(
    "throws on negative id",
    async () => {
        throw new Error("Invalid ID");
    },
    "Invalid ID"
).then(console.log);