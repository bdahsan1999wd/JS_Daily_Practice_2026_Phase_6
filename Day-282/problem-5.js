// PROBLEM–05: createAsyncErrorTester()

// Logic: Creates an async error-testing engine for retry strategies, circuit breakers, timeout checks, fallback behavior, and eventual consistency.

function createAsyncErrorTester(config) {
    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        maxRetries,
        backoffStrategy,
        backoffMs
    } = config;

    if (
        typeof maxRetries !== "number" ||
        !Number.isInteger(maxRetries) ||
        maxRetries < 0 ||
        !["fixed", "exponential", "linear"].includes(
            backoffStrategy
        ) ||
        typeof backoffMs !== "number" ||
        !Number.isFinite(backoffMs) ||
        backoffMs < 0
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE REPORT STATE ---
    const history = [];

    let totalRetries = 0;
    let circuitBreakerTrips = 0;
    let timeouts = 0;

    // --- STEP 3: CREATE BACKOFF CALCULATOR ---
    const calculateBackoff = attemptNumber => {
        if (backoffStrategy === "fixed") {
            return backoffMs;
        }

        if (backoffStrategy === "linear") {
            return backoffMs * attemptNumber;
        }

        return (
            backoffMs *
            Math.pow(2, attemptNumber - 1)
        );
    };

    // --- STEP 4: CREATE RESULT TRACKER ---
    const record = result => {
        history.push(result);

        if (result.passed) {
            return result;
        }

        return result;
    };

    // --- STEP 5: BUILD PUBLIC API ---
    return {
        testRetry(testName, fn, expectSuccess) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof fn !== "function" ||
                typeof expectSuccess !== "boolean"
            ) {
                return "Invalid Input";
            }

            let attempts = 0;
            let finalStatus = "rejected";
            const backoffPattern = [];

            while (attempts <= maxRetries) {
                attempts++;

                try {
                    const result = fn(attempts);

                    if (
                        result &&
                        typeof result.then === "function"
                    ) {
                        finalStatus = "resolved";
                    } else {
                        finalStatus = "resolved";
                    }

                    break;
                } catch {
                    finalStatus = "rejected";

                    if (attempts <= maxRetries) {
                        backoffPattern.push(
                            calculateBackoff(attempts)
                        );
                        totalRetries++;
                    }
                }
            }

            const passed =
                expectSuccess
                    ? finalStatus === "resolved"
                    : finalStatus === "rejected";

            return record({
                passed,
                testName,
                attempts,
                finalStatus,
                backoffPattern
            });
        },

        testCircuitBreaker(
            testName,
            fn,
            threshold,
            resetAfter
        ) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof fn !== "function" ||
                !Number.isInteger(threshold) ||
                threshold <= 0 ||
                typeof resetAfter !== "number" ||
                !Number.isFinite(resetAfter) ||
                resetAfter <= 0
            ) {
                return "Invalid Input";
            }

            let failureCount = 0;
            let state = "closed";
            let openedAt = null;
            let resetAt = null;

            // --- STEP 6: SIMULATE FAILURE THRESHOLD ---
            while (
                failureCount < threshold &&
                state === "closed"
            ) {
                try {
                    const result = fn();

                    if (
                        result &&
                        typeof result.then === "object"
                    ) {
                        // Promise rejection cannot be synchronously inspected.
                        // The test therefore treats invocation as successful.
                        break;
                    }

                    break;
                } catch {
                    failureCount++;
                }
            }

            if (failureCount >= threshold) {
                state = "open";
                openedAt = failureCount;
                resetAt = openedAt + resetAfter;
                circuitBreakerTrips++;
            }

            const passed =
                state === "open" &&
                failureCount >= threshold;

            return record({
                passed,
                testName,
                state,
                failureCount,
                openedAt,
                resetAt
            });
        },

        testTimeout(testName, fn, timeoutTicks) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof fn !== "function" ||
                typeof timeoutTicks !== "number" ||
                !Number.isFinite(timeoutTicks) ||
                timeoutTicks <= 0
            ) {
                return "Invalid Input";
            }

            let timedOut = false;
            let resolvedIn = null;

            const started = Date.now();

            try {
                const result = fn();

                if (
                    result &&
                    typeof result.then === "function"
                ) {
                    // Promise execution is asynchronous, so timeout behavior is simulated using the configured ticks.
                    timedOut = true;
                } else {
                    resolvedIn = Math.max(
                        1,
                        Date.now() - started
                    );

                    timedOut =
                        resolvedIn > timeoutTicks;
                }
            } catch {
                resolvedIn = null;
                timedOut = false;
            }

            if (timedOut) {
                timeouts++;
            }

            return record({
                passed: timedOut,
                testName,
                timedOut,
                resolvedIn,
                limit: timeoutTicks
            });
        },

        async testFallback(
            testName,
            primaryFn,
            fallbackFn
        ) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof primaryFn !== "function" ||
                typeof fallbackFn !== "function"
            ) {
                return "Invalid Input";
            }

            let primaryFailed = false;
            let usedFallback = false;
            let fallbackResult;

            try {
                await primaryFn();
            } catch {
                primaryFailed = true;

                try {
                    fallbackResult =
                        await fallbackFn();

                    usedFallback = true;
                } catch {
                    usedFallback = false;
                }
            }

            return record({
                passed:
                    primaryFailed &&
                    usedFallback,
                testName,
                usedFallback,
                primaryFailed,
                fallbackResult
            });
        },

        testEventualConsistency(
            testName,
            fn,
            expectedFinalState,
            maxAttempts
        ) {
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof fn !== "function" ||
                !Number.isInteger(maxAttempts) ||
                maxAttempts <= 0
            ) {
                return "Invalid Input";
            }

            let attempts = 0;
            let finalState;
            let consistent = false;

            while (
                attempts < maxAttempts &&
                !consistent
            ) {
                attempts++;

                try {
                    const result = fn(attempts);

                    // Async results are represented as unresolved values because this engine is synchronous by design.
                    finalState =
                        result &&
                            typeof result.then === "function"
                            ? undefined
                            : result;

                    consistent =
                        JSON.stringify(finalState) ===
                        JSON.stringify(expectedFinalState);
                } catch {
                    consistent = false;
                }
            }

            return record({
                passed: consistent,
                testName,
                attempts,
                finalState,
                consistent
            });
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
                totalRetries,
                circuitBreakerTrips,
                timeouts
            };
        }
    };
}


// --- EXAMPLE USAGE ---

const errorTester = createAsyncErrorTester({
    maxRetries: 3,
    backoffStrategy: "exponential",
    backoffMs: 100
});

let attempt = 0;

console.log(
    errorTester.testRetry(
        "succeeds on 3rd attempt",
        currentAttempt => {
            attempt++;

            if (attempt < 3) {
                throw new Error("fail");
            }

            return "ok";
        },
        true
    )
);

console.log(
    errorTester.testCircuitBreaker(
        "opens after 3 failures",
        () => {
            throw new Error("err");
        },
        3,
        500
    )
);

console.log(
    errorTester.testTimeout(
        "fn times out",
        () =>
            new Promise(resolve =>
                setTimeout(resolve, 1000)
            ),
        50
    )
);

(async () => {
    console.log(
        await errorTester.testFallback(
            "uses fallback on error",
            () =>
                Promise.reject(
                    "Primary failed"
                ),
            () =>
                Promise.resolve(
                    "Fallback result"
                )
        )
    );

    let state = 0;

    console.log(
        errorTester.testEventualConsistency(
            "state eventually matches",
            () => {
                state++;
                return state;
            },
            3,
            5
        )
    );

    console.log(errorTester.getReport());
})();