// PROBLEM–01: createIntegrationSuite()

// Logic: Creates an integration test suite that verifies multi-step data flows, component interactions, data pipelines, state consistency, and test reports.

function createIntegrationSuite(config) {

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
        components,
        setupFn,
        teardownFn
    } = config;

    if (
        typeof suiteName !== "string" ||
        !suiteName.trim() ||
        !Array.isArray(components) ||
        components.length === 0 ||
        !components.every(
            component =>
                typeof component === "string" &&
                component.trim().length > 0
        ) ||
        (setupFn !== null && typeof setupFn !== "function") ||
        (teardownFn !== null && typeof teardownFn !== "function")
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---
    const tests = [];

    // --- STEP 3: CREATE DEEP EQUALITY HELPER ---
    const isEqual = (a, b) => {
        try {
            return JSON.stringify(a) === JSON.stringify(b);
        } catch {
            return Object.is(a, b);
        }
    };

    // --- STEP 4: REGISTER TEST RESULT ---
    const registerTest = result => {
        tests.push(result);
        return result;
    };

    // --- STEP 5: BUILD PUBLIC API ---
    return {
        testFlow(testName, steps) {
            // --- STEP 6: VALIDATE FLOW INPUT ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !Array.isArray(steps) ||
                steps.length === 0
            ) {
                return "Invalid Input";
            }

            if (
                !steps.every(step =>
                    step &&
                    typeof step === "object" &&
                    typeof step.component === "string" &&
                    components.includes(step.component) &&
                    typeof step.fn === "function" &&
                    Object.prototype.hasOwnProperty.call(
                        step,
                        "expectedOutput"
                    )
                )
            ) {
                return "Invalid Input";
            }

            // --- STEP 7: EXECUTE DATA FLOW ---
            let currentOutput;
            let failedAt = null;

            for (let index = 0; index < steps.length; index++) {
                const step = steps[index];

                // The first step uses its own input.
                // Every following step receives the previous output unless an explicit input is provided.
                const input =
                    index === 0
                        ? step.input
                        : step.input === null ||
                          step.input === undefined
                            ? currentOutput
                            : step.input;

                try {
                    currentOutput = step.fn(input);

                    if (
                        !isEqual(
                            currentOutput,
                            step.expectedOutput
                        )
                    ) {
                        failedAt = index + 1;
                        break;
                    }
                } catch {
                    failedAt = index + 1;
                    break;
                }
            }

            const result = {
                passed: failedAt === null,
                testName,
                steps: steps.length,
                failedAt,
                finalOutput: currentOutput
            };

            return registerTest(result);
        },

        testComponentInteraction(
            testName,
            comp1,
            comp2,
            interactionFn
        ) {
            // --- STEP 8: VALIDATE COMPONENT INTERACTION ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof comp1 !== "string" ||
                typeof comp2 !== "string" ||
                !components.includes(comp1) ||
                !components.includes(comp2) ||
                typeof interactionFn !== "function"
            ) {
                return "Invalid Input";
            }

            try {
                const result = interactionFn();

                const output = {
                    passed: true,
                    testName,
                    interaction: `${comp1} -> ${comp2}`,
                    result
                };

                return registerTest(output);
            } catch (error) {
                const output = {
                    passed: false,
                    testName,
                    interaction: `${comp1} -> ${comp2}`,
                    result: error instanceof Error
                        ? error.message
                        : String(error)
                };

                return registerTest(output);
            }
        },

        testDataPipeline(
            testName,
            pipeline,
            initialData
        ) {
            // --- STEP 9: VALIDATE PIPELINE ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !Array.isArray(pipeline) ||
                pipeline.length === 0
            ) {
                return "Invalid Input";
            }

            if (
                !pipeline.every(stage =>
                    stage &&
                    typeof stage === "object" &&
                    typeof stage.name === "string" &&
                    stage.name.trim() &&
                    typeof stage.transform === "function"
                )
            ) {
                return "Invalid Input";
            }

            // --- STEP 10: EXECUTE PIPELINE ---
            let currentData = initialData;
            const transformations = [];
            let failedStage = null;

            for (let index = 0; index < pipeline.length; index++) {
                const stage = pipeline[index];

                try {
                    currentData = stage.transform(currentData);
                    transformations.push(stage.name);
                } catch {
                    failedStage = stage.name;
                    break;
                }
            }

            const result = {
                passed: failedStage === null,
                stages: pipeline.length,
                transformations,
                finalData: currentData,
                failedStage
            };

            return registerTest(result);
        },

        testStateConsistency(
            testName,
            operations,
            stateValidator
        ) {
            // --- STEP 11: VALIDATE STATE TEST ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !Array.isArray(operations) ||
                operations.length === 0 ||
                !operations.every(
                    operation =>
                        typeof operation === "function"
                ) ||
                typeof stateValidator !== "function"
            ) {
                return "Invalid Input";
            }

            const violations = [];
            let operationsRun = 0;

            for (const operation of operations) {
                try {
                    const state = operation();
                    operationsRun++;

                    const valid = stateValidator(state);

                    if (!valid) {
                        violations.push({
                            operation: operationsRun,
                            reason: "State validation failed"
                        });
                    }
                } catch (error) {
                    operationsRun++;

                    violations.push({
                        operation: operationsRun,
                        reason:
                            error instanceof Error
                                ? error.message
                                : String(error)
                    });
                }
            }

            const stateValid = violations.length === 0;

            const result = {
                passed: stateValid,
                operationsRun,
                stateValid,
                violations
            };

            return registerTest(result);
        },

        run() {
            // --- STEP 12: RUN GLOBAL SETUP ---
            if (setupFn) {
                try {
                    setupFn();
                } catch {
                    return {
                        total: tests.length,
                        passed: 0,
                        failed: tests.length,
                        components,
                        results: tests.map(test => ({
                            ...test,
                            setupFailed: true
                        }))
                    };
                }
            }

            const passed = tests.filter(
                test => test.passed
            ).length;

            const failed = tests.length - passed;

            // --- STEP 13: RUN GLOBAL TEARDOWN ---
            if (teardownFn) {
                teardownFn();
            }

            return {
                total: tests.length,
                passed,
                failed,
                components,
                results: [...tests]
            };
        },

        getReport() {
            const totalTests = tests.length;

            const passed = tests.filter(
                test => test.passed
            ).length;

            const dataFlowTests = tests.filter(
                test =>
                    Object.prototype.hasOwnProperty.call(
                        test,
                        "finalOutput"
                    ) ||
                    Object.prototype.hasOwnProperty.call(
                        test,
                        "transformations"
                    )
            ).length;

            return {
                suiteName,
                totalTests,
                componentsTested: [...components],
                passRate:
                    totalTests === 0
                        ? "0.00%"
                        : `${(
                              (passed / totalTests) *
                              100
                          ).toFixed(2)}%`,
                dataFlowTests
            };
        }
    };
}

// --- EXAMPLE USAGE ---

const integrationSuite = createIntegrationSuite({
    suiteName: "Order System Integration",
    components: [
        "UserService",
        "OrderService",
        "PaymentService"
    ],
    setupFn: null,
    teardownFn: null
});

console.log(
    integrationSuite.testFlow(
        "complete order flow",
        [
            {
                component: "UserService",
                fn: id => ({
                    id,
                    name: "Rahim",
                    balance: 1000
                }),
                input: 1,
                expectedOutput: {
                    id: 1,
                    name: "Rahim",
                    balance: 1000
                }
            },
            {
                component: "OrderService",
                fn: user => ({
                    orderId: 101,
                    userId: user.id,
                    total: 500
                }),
                input: null,
                expectedOutput: {
                    orderId: 101,
                    userId: 1,
                    total: 500
                }
            },
            {
                component: "PaymentService",
                fn: order => ({
                    success: true,
                    txId: "TX001",
                    amount: order.total
                }),
                input: null,
                expectedOutput: {
                    success: true,
                    txId: "TX001",
                    amount: 500
                }
            }
        ]
    )
);

console.log(
    integrationSuite.testDataPipeline(
        "user data transformation",
        [
            {
                name: "validate",
                transform: data => ({
                    ...data,
                    valid: true
                })
            },
            {
                name: "normalize",
                transform: data => ({
                    ...data,
                    name: data.name
                        .trim()
                        .toLowerCase()
                })
            },
            {
                name: "enrich",
                transform: data => ({
                    ...data,
                    role: "user",
                    createdAt: "2024-01-01"
                })
            }
        ],
        {
            name: " Rahim ",
            email: "r@mail.com"
        }
    )
);

console.log(integrationSuite.run());
console.log(integrationSuite.getReport());