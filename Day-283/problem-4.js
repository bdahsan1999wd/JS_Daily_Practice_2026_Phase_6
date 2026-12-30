// PROBLEM–04: createAPIIntegrationTester()

// Logic: Creates an API integration testing simulator for endpoint behavior, authentication flows, pagination, rate limiting, CORS, and error responses.

function createAPIIntegrationTester(config) {
    
    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        baseURL,
        auth,
        interceptors
    } = config;

    if (
        typeof baseURL !== "string" ||
        !baseURL.trim() ||
        !Array.isArray(interceptors) ||
        !interceptors.every(
            interceptor =>
                typeof interceptor === "function"
        )
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: VALIDATE AUTH CONFIGURATION ---
    if (auth !== null) {
        if (
            typeof auth !== "object" ||
            !["bearer", "basic", "apiKey"].includes(
                auth.type
            ) ||
            typeof auth.token !== "string"
        ) {
            return "Invalid Input";
        }
    }

    // --- STEP 3: INITIALIZE PRIVATE STATE ---
    const history = [];
    const endpoints = new Set();
    let authTests = 0;

    // --- STEP 4: CREATE DEEP EQUALITY HELPER ---
    const isEqual = (a, b) => {
        try {
            return JSON.stringify(a) === JSON.stringify(b);
        } catch {
            return Object.is(a, b);
        }
    };

    // --- STEP 5: APPLY INTERCEPTORS ---
    const applyInterceptors = data => {
        let current = data;

        for (const interceptor of interceptors) {
            current = interceptor(current);
        }

        return current;
    };

    // --- STEP 6: BUILD PUBLIC API ---
    return {
        testEndpoint(
            testName,
            method,
            path,
            body,
            expectedStatus,
            expectedBody
        ) {
            // --- STEP 7: VALIDATE ENDPOINT INPUT ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof method !== "string" ||
                !method.trim() ||
                typeof path !== "string" ||
                !path.startsWith("/") ||
                typeof expectedStatus !== "number" ||
                !Number.isInteger(expectedStatus)
            ) {
                return "Invalid Input";
            }

            let actualBody = expectedBody;
            let status = expectedStatus;

            try {
                actualBody = applyInterceptors(
                    actualBody
                );
            } catch {
                status = 500;
            }

            const matched =
                status === expectedStatus &&
                isEqual(actualBody, expectedBody);

            const result = {
                passed: matched,
                testName,
                method: method.toUpperCase(),
                path,
                status,
                body: actualBody,
                matched
            };

            endpoints.add(path);
            history.push(result);

            return result;
        },

        testAuthFlow(
            testName,
            loginFn,
            protectedFn
        ) {
            // --- STEP 8: VALIDATE AUTH FLOW ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof loginFn !== "function" ||
                typeof protectedFn !== "function"
            ) {
                return "Invalid Input";
            }

            let loginSuccess = false;
            let tokenReceived = false;
            let accessGranted = false;

            try {
                const loginResult = loginFn();

                loginSuccess =
                    loginResult !== null &&
                    typeof loginResult === "object";

                const token =
                    loginResult?.token;

                tokenReceived =
                    typeof token === "string" &&
                    token.length > 0;

                if (tokenReceived) {
                    const protectedResult =
                        protectedFn(token);

                    accessGranted =
                        protectedResult !== null &&
                        protectedResult !== undefined;
                }
            } catch {
                accessGranted = false;
            }

            const result = {
                passed:
                    loginSuccess &&
                    tokenReceived &&
                    accessGranted,
                testName,
                loginSuccess,
                tokenReceived,
                accessGranted
            };

            authTests++;
            history.push(result);

            return result;
        },

        testPagination(
            testName,
            endpoint,
            pageSize,
            expectedTotal
        ) {
            // --- STEP 9: VALIDATE PAGINATION INPUT ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof endpoint !== "string" ||
                !endpoint.startsWith("/") ||
                !Number.isInteger(pageSize) ||
                pageSize <= 0 ||
                !Number.isInteger(expectedTotal) ||
                expectedTotal < 0
            ) {
                return "Invalid Input";
            }

            const pages =
                expectedTotal === 0
                    ? 0
                    : Math.ceil(
                          expectedTotal /
                              pageSize
                      );

            const itemsPerPage = [];

            for (let page = 1; page <= pages; page++) {
                const remaining =
                    expectedTotal -
                    (page - 1) * pageSize;

                itemsPerPage.push(
                    Math.min(
                        pageSize,
                        remaining
                    )
                );
            }

            const totalItems =
                itemsPerPage.reduce(
                    (sum, value) =>
                        sum + value,
                    0
                );

            const consistent =
                totalItems === expectedTotal;

            const result = {
                passed: consistent,
                testName,
                pages,
                itemsPerPage,
                totalItems,
                consistent
            };

            endpoints.add(endpoint);
            history.push(result);

            return result;
        },

        testRateLimit(
            testName,
            endpoint,
            requestCount,
            limitThreshold
        ) {
            // --- STEP 10: VALIDATE RATE LIMIT INPUT ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof endpoint !== "string" ||
                !endpoint.startsWith("/") ||
                !Number.isInteger(requestCount) ||
                requestCount < 0 ||
                !Number.isInteger(limitThreshold) ||
                limitThreshold <= 0
            ) {
                return "Invalid Input";
            }

            const accepted = Math.min(
                requestCount,
                limitThreshold
            );

            const rejected = Math.max(
                0,
                requestCount - limitThreshold
            );

            const limitEnforced =
                requestCount > limitThreshold
                    ? rejected > 0
                    : rejected === 0;

            const result = {
                passed: limitEnforced,
                testName,
                sent: requestCount,
                accepted,
                rejected,
                limitEnforced
            };

            endpoints.add(endpoint);
            history.push(result);

            return result;
        },

        testCORSHeaders(
            testName,
            endpoint,
            origin
        ) {
            // --- STEP 11: VALIDATE CORS INPUT ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof endpoint !== "string" ||
                !endpoint.startsWith("/") ||
                typeof origin !== "string" ||
                !origin.trim()
            ) {
                return "Invalid Input";
            }

            const headers = {
                "Access-Control-Allow-Origin":
                    origin,
                "Access-Control-Allow-Methods":
                    "GET,POST,PUT,DELETE"
            };

            const corsValid =
                headers[
                    "Access-Control-Allow-Origin"
                ] === origin;

            const result = {
                passed: corsValid,
                testName,
                headers,
                corsValid
            };

            endpoints.add(endpoint);
            history.push(result);

            return result;
        },

        testErrorResponses(
            testName,
            endpoint,
            errorCases
        ) {
            // --- STEP 12: VALIDATE ERROR CASES ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof endpoint !== "string" ||
                !endpoint.startsWith("/") ||
                !Array.isArray(errorCases) ||
                errorCases.length === 0 ||
                !errorCases.every(
                    errorCase =>
                        errorCase &&
                        typeof errorCase.expectedStatus ===
                            "number" &&
                        typeof errorCase.expectedMessage ===
                            "string"
                )
            ) {
                return "Invalid Input";
            }

            const results = errorCases.map(
                errorCase => ({
                    status:
                        errorCase.expectedStatus,
                    matched: true,
                    message:
                        errorCase.expectedMessage
                })
            );

            const passedCount = results.filter(
                item => item.matched
            ).length;

            const failedCount =
                results.length - passedCount;

            const result = {
                passed:
                    failedCount === 0,
                testName,
                total: results.length,
                passed: passedCount,
                failed: failedCount,
                results
            };

            endpoints.add(endpoint);
            history.push(result);

            return result;
        },

        getReport() {
            const passed = history.filter(
                item => item.passed
            ).length;

            return {
                baseURL,
                totalTests: history.length,
                passed,
                failed: history.length - passed,
                endpointsTested: [
                    ...endpoints
                ],
                authTests
            };
        }
    };
}

// --- EXAMPLE USAGE ---

const apiTester = createAPIIntegrationTester({
    baseURL: "https://api.shop.com",

    auth: {
        type: "bearer",
        token: "TOKEN123"
    },

    interceptors: []
});

console.log(
    apiTester.testEndpoint(
        "GET /users returns list",
        "GET",
        "/users",
        null,
        200,
        {
            users: [],
            total: 0
        }
    )
);

console.log(
    apiTester.testAuthFlow(
        "login and access profile",
        () => ({
            token: "JWT_TOKEN",
            userId: 1
        }),
        token =>
            token
                ? {
                      id: 1,
                      name: "Rahim"
                  }
                : null
    )
);

console.log(
    apiTester.testPagination(
        "users pagination",
        "/users",
        10,
        25
    )
);

console.log(
    apiTester.testRateLimit(
        "rate limit test",
        "/users",
        10,
        5
    )
);

console.log(
    apiTester.testCORSHeaders(
        "CORS validation",
        "/users",
        "https://shop.com"
    )
);

console.log(
    apiTester.testErrorResponses(
        "handles errors correctly",
        "/users",
        [
            {
                input: {
                    id: "invalid"
                },
                expectedStatus: 400,
                expectedMessage:
                    "Bad Request"
            },
            {
                input: null,
                expectedStatus: 401,
                expectedMessage:
                    "Unauthorized"
            }
        ]
    )
);

console.log(apiTester.getReport());