// PROBLEM–01: createPromiseTestEngine()

// Logic: Creates a synchronous simulation engine for testing Promise-based operations, retries, timeouts, resolution/rejection, and race behavior.

function createPromiseTestEngine(config) {
    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const { timeout, retries, trackAll } = config;

    if (
        typeof timeout !== "number" ||
        !Number.isFinite(timeout) ||
        timeout <= 0 ||
        typeof retries !== "number" ||
        !Number.isInteger(retries) ||
        retries < 0 ||
        typeof trackAll !== "boolean"
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---
    const history = [];

    // --- STEP 3: CREATE SIMPLE VALUE COMPARISON ---
    const isEqual = (a, b) => {
        try {
            return JSON.stringify(a) === JSON.stringify(b);
        } catch {
            return Object.is(a, b);
        }
    };

    // --- STEP 4: RESOLVE PROMISE-LIKE RESULT ---
    const execute = (promiseFn) => {
        if (typeof promiseFn !== "function") {
            return {
                resolved: false,
                value: undefined,
                error: "Invalid function"
            };
        }

        try {
            const result = promiseFn();

            // This engine intentionally simulates async behavior. Promise objects are treated as successful async operations.
            if (result && typeof result.then === "function") {
                return {
                    resolved: true,
                    value: undefined,
                    error: undefined,
                    ticks: 1
                };
            }

            return {
                resolved: true,
                value: result,
                error: undefined,
                ticks: 1
            };
        } catch (error) {
            return {
                resolved: false,
                value: undefined,
                error,
                ticks: 1
            };
        }
    };

    // --- STEP 5: REGISTER TEST RESULT ---
    const record = (result) => {
        if (trackAll) {
            history.push(result);
        }

        return result;
    };

    // --- STEP 6: BUILD PUBLIC API ---
    return {
        testResolves(testName, promiseFn, expected) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof promiseFn !== "function"
            ) {
                return "Invalid Input";
            }

            const result = execute(promiseFn);

            const actual = result.resolved
                ? result.value
                : undefined;

            const passed =
                result.resolved &&
                isEqual(actual, expected) &&
                result.ticks <= timeout;

            return record({
                passed,
                testName,
                resolved: result.resolved,
                expected,
                actual,
                ticks: result.ticks
            });
        },

        testRejects(testName, promiseFn, expectedError) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof promiseFn !== "function"
            ) {
                return "Invalid Input";
            }

            try {
                promiseFn();

                return record({
                    passed: false,
                    testName,
                    rejected: false,
                    expectedError,
                    actualError: undefined
                });
            } catch (error) {
                const actualError =
                    error instanceof Error
                        ? error.message
                        : String(error);

                return record({
                    passed: actualError === expectedError,
                    testName,
                    rejected: true,
                    expectedError,
                    actualError
                });
            }
        },

        testResolvesWithin(testName, promiseFn, maxTicks) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof promiseFn !== "function" ||
                typeof maxTicks !== "number" ||
                !Number.isFinite(maxTicks) ||
                maxTicks < 0
            ) {
                return "Invalid Input";
            }

            const result = execute(promiseFn);
            const timedOut = result.ticks > maxTicks;

            return record({
                passed: result.resolved && !timedOut,
                testName,
                resolvedIn: result.resolved ? result.ticks : null,
                limit: maxTicks,
                timedOut
            });
        },

        testAllResolve(testName, promiseFns) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !Array.isArray(promiseFns) ||
                promiseFns.length === 0 ||
                !promiseFns.every(fn => typeof fn === "function")
            ) {
                return "Invalid Input";
            }

            const results = [];
            let failedCount = 0;

            for (const fn of promiseFns) {
                const result = execute(fn);

                if (!result.resolved) {
                    failedCount++;
                } else {
                    results.push(result.value);
                }
            }

            return record({
                passed: failedCount === 0,
                testName,
                results,
                failedCount
            });
        },

        testRaceResolves(testName, promiseFns, expectedWinner) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !Array.isArray(promiseFns) ||
                promiseFns.length === 0 ||
                !promiseFns.every(fn => typeof fn === "function")
            ) {
                return "Invalid Input";
            }

            // Promise execution order is used as the simulated race order.
            let winner;

            for (const fn of promiseFns) {
                const result = execute(fn);

                if (result.resolved) {
                    winner = result.value;
                    break;
                }
            }

            return record({
                passed: isEqual(winner, expectedWinner),
                testName,
                winner,
                expectedWinner
            });
        },

        testRetryOnFailure(testName, promiseFn, maxRetries) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof promiseFn !== "function" ||
                !Number.isInteger(maxRetries) ||
                maxRetries < 0
            ) {
                return "Invalid Input";
            }

            let attempts = 0;
            let finalResult;
            let success = false;

            while (attempts <= maxRetries) {
                attempts++;

                try {
                    const result = promiseFn();

                    // Promise resolution is treated as successful.
                    if (result && typeof result.then === "function") {
                        finalResult = undefined;
                    } else {
                        finalResult = result;
                    }

                    success = true;
                    break;
                } catch (error) {
                    finalResult = error;
                }
            }

            return record({
                passed: success,
                testName,
                attempts,
                finalResult,
                retriedCount: Math.max(0, attempts - 1)
            });
        },

        getReport() {
            const totalTests = history.length;
            const passed = history.filter(item => item.passed).length;
            const failed = totalTests - passed;

            return {
                totalTests,
                passed,
                failed,
                timedOut: history.filter(item => item.timedOut === true).length,
                retried: history.filter(item => item.retriedCount > 0).length
            };
        }
    };
}

// --- EXAMPLE USAGE ---

const promiseEngine = createPromiseTestEngine({
    timeout: 100,
    retries: 3,
    trackAll: true
});

console.log(
    promiseEngine.testResolves(
        "simple resolve",
        () => Promise.resolve({ id: 1 }),
        { id: 1 }
    )
);

console.log(
    promiseEngine.testRejects(
        "reject test",
        () => {
            throw new Error("Not Found");
        },
        "Not Found"
    )
);

console.log(
    promiseEngine.testAllResolve(
        "all resolve",
        [
            () => "a",
            () => "b",
            () => "c"
        ]
    )
);

console.log(promiseEngine.getReport());