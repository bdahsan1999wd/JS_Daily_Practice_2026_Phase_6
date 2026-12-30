// PROBLEM–02: createServiceIntegrationTester()

// Logic: Tests service methods, chained service calls, service contracts, side effects, and isolation between multiple services.

function createServiceIntegrationTester(config) {
    
    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        services,
        mockExternalDeps,
        validateContracts
    } = config;

    if (
        typeof services !== "object" ||
        services === null ||
        Array.isArray(services) ||
        typeof mockExternalDeps !== "boolean" ||
        typeof validateContracts !== "boolean"
    ) {
        return "Invalid Input";
    }

    const serviceNames = Object.keys(services);

    if (
        serviceNames.length === 0 ||
        !serviceNames.every(
            name =>
                services[name] &&
                typeof services[name] === "object" &&
                !Array.isArray(services[name])
        )
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---
    const history = [];
    let contractViolations = 0;

    // --- STEP 3: CREATE DEEP EQUALITY HELPER ---
    const isEqual = (a, b) => {
        try {
            return JSON.stringify(a) === JSON.stringify(b);
        } catch {
            return Object.is(a, b);
        }
    };

    // --- STEP 4: RESOLVE METHOD ---
    const getMethod = (serviceName, method) => {
        if (!serviceNames.includes(serviceName)) {
            return null;
        }

        const service = services[serviceName];

        if (typeof service[method] !== "function") {
            return null;
        }

        return service[method];
    };

    // --- STEP 5: BUILD PUBLIC API ---
    return {
        testServiceCall(
            testName,
            serviceName,
            method,
            input,
            expected
        ) {
            // --- STEP 6: VALIDATE SERVICE CALL ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof serviceName !== "string" ||
                !serviceNames.includes(serviceName) ||
                typeof method !== "string"
            ) {
                return "Invalid Input";
            }

            const serviceMethod = getMethod(
                serviceName,
                method
            );

            if (!serviceMethod) {
                const result = {
                    passed: false,
                    testName,
                    service: serviceName,
                    method,
                    input,
                    expected,
                    actual: undefined
                };

                history.push(result);
                return result;
            }

            try {
                const actual = Array.isArray(input)
                    ? serviceMethod(...input)
                    : serviceMethod(input);

                const result = {
                    passed: isEqual(actual, expected),
                    testName,
                    service: serviceName,
                    method,
                    input,
                    expected,
                    actual
                };

                history.push(result);
                return result;
            } catch {
                const result = {
                    passed: false,
                    testName,
                    service: serviceName,
                    method,
                    input,
                    expected,
                    actual: undefined
                };

                history.push(result);
                return result;
            }
        },

        testServiceChain(testName, chain) {
            // --- STEP 7: VALIDATE SERVICE CHAIN ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !Array.isArray(chain) ||
                chain.length === 0
            ) {
                return "Invalid Input";
            }

            if (
                !chain.every(step =>
                    step &&
                    typeof step.service === "string" &&
                    serviceNames.includes(step.service) &&
                    typeof step.method === "string" &&
                    Object.prototype.hasOwnProperty.call(
                        step,
                        "input"
                    ) &&
                    (
                        step.transformOutput === null ||
                        typeof step.transformOutput === "function"
                    )
                )
            ) {
                return "Invalid Input";
            }

            // --- STEP 8: EXECUTE CHAIN ---
            let currentInput;
            const results = [];
            let passed = true;

            for (let index = 0; index < chain.length; index++) {
                const step = chain[index];

                const serviceMethod = getMethod(
                    step.service,
                    step.method
                );

                if (!serviceMethod) {
                    passed = false;
                    break;
                }

                const input =
                    index === 0
                        ? step.input
                        : step.input === null ||
                          step.input === undefined
                            ? currentInput
                            : step.input;

                try {
                    currentInput = Array.isArray(input)
                        ? serviceMethod(...input)
                        : serviceMethod(input);

                    results.push(currentInput);

                    if (step.transformOutput) {
                        currentInput =
                            step.transformOutput(
                                currentInput
                            );
                    }
                } catch {
                    passed = false;
                    break;
                }
            }

            const result = {
                passed,
                testName,
                chainLength: chain.length,
                results,
                finalOutput:
                    results.length > 0
                        ? results[results.length - 1]
                        : undefined
            };

            history.push(result);
            return result;
        },

        testContractCompliance(serviceName) {
            // --- STEP 9: VALIDATE SERVICE CONTRACT ---
            if (
                typeof serviceName !== "string" ||
                !serviceNames.includes(serviceName)
            ) {
                return "Invalid Input";
            }

            const service = services[serviceName];
            const violations = [];

            for (const methodName of Object.keys(service)) {
                if (typeof service[methodName] !== "function") {
                    violations.push(
                        `${methodName} must be a function`
                    );
                }
            }

            const compliant = violations.length === 0;

            if (!compliant) {
                contractViolations += violations.length;
            }

            return {
                compliant,
                serviceName,
                violations
            };
        },

        testSideEffects(
            testName,
            serviceName,
            method,
            input,
            sideEffectChecks
        ) {
            // --- STEP 10: VALIDATE SIDE EFFECT CHECKS ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !serviceNames.includes(serviceName) ||
                typeof method !== "string" ||
                !Array.isArray(sideEffectChecks) ||
                !sideEffectChecks.every(
                    check =>
                        check &&
                        typeof check.description === "string" &&
                        typeof check.verify === "function"
                )
            ) {
                return "Invalid Input";
            }

            const serviceMethod = getMethod(
                serviceName,
                method
            );

            if (!serviceMethod) {
                return "Invalid Input";
            }

            try {
                const output = Array.isArray(input)
                    ? serviceMethod(...input)
                    : serviceMethod(input);

                const sideEffects = sideEffectChecks.map(
                    check => ({
                        description: check.description,
                        verified: Boolean(
                            check.verify(output)
                        )
                    })
                );

                const allVerified = sideEffects.every(
                    effect => effect.verified
                );

                const result = {
                    passed: allVerified,
                    testName,
                    sideEffects,
                    allVerified
                };

                history.push(result);
                return result;
            } catch {
                const result = {
                    passed: false,
                    testName,
                    sideEffects: [],
                    allVerified: false
                };

                history.push(result);
                return result;
            }
        },

        testIsolation(
            testName,
            service1,
            service2
        ) {
            // --- STEP 11: VALIDATE SERVICES ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !serviceNames.includes(service1) ||
                !serviceNames.includes(service2) ||
                service1 === service2
            ) {
                return "Invalid Input";
            }

            const firstService = services[service1];
            const secondService = services[service2];

            const sharedState = [];

            const firstKeys = Object.keys(firstService);
            const secondKeys = Object.keys(secondService);

            const overlap = firstKeys.filter(
                key => secondKeys.includes(key)
            );

            if (overlap.length > 0) {
                sharedState.push(...overlap);
            }

            const isolated = sharedState.length === 0;

            const result = {
                passed: isolated,
                testName,
                isolated,
                sharedState
            };

            history.push(result);
            return result;
        },

        getReport() {
            const passed = history.filter(
                item => item.passed
            ).length;

            return {
                totalTests: history.length,
                services: [...serviceNames],
                passed,
                failed: history.length - passed,
                contractViolations
            };
        }
    };
}

// --- EXAMPLE USAGE ---

const serviceTester = createServiceIntegrationTester({
    services: {
        UserService: {
            create: data => ({
                id: 1,
                ...data,
                createdAt: "2024-01-01"
            }),

            findById: id => ({
                id,
                name: "Rahim",
                email: "r@mail.com"
            }),

            delete: id => ({
                deleted: true,
                id
            })
        },

        EmailService: {
            send: (to, subject, body) => ({
                sent: true,
                to,
                messageId: "MSG001"
            })
        }
    },

    mockExternalDeps: true,
    validateContracts: true
});

console.log(
    serviceTester.testServiceCall(
        "UserService creates user",
        "UserService",
        "create",
        {
            name: "Rahim",
            email: "r@mail.com"
        },
        {
            id: 1,
            name: "Rahim",
            email: "r@mail.com",
            createdAt: "2024-01-01"
        }
    )
);

console.log(
    serviceTester.testServiceChain(
        "create user then send email",
        [
            {
                service: "UserService",
                method: "create",
                input: {
                    name: "Rahim",
                    email: "r@mail.com"
                },
                transformOutput: user => [
                    user.email,
                    "Welcome!",
                    "Hello " + user.name
                ]
            },
            {
                service: "EmailService",
                method: "send",
                input: null,
                transformOutput: null
            }
        ]
    )
);

console.log(
    serviceTester.testContractCompliance(
        "UserService"
    )
);

console.log(serviceTester.getReport());