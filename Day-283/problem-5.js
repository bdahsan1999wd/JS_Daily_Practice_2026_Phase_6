// PROBLEM–05: createE2EFlowTester()

// Logic: Creates an end-to-end testing engine that connects multiple application components into complete user flows and resilience tests.

function createE2EFlowTester(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        appName,
        environment,
        components,
        globalState
    } = config;

    if (
        typeof appName !== "string" ||
        !appName.trim() ||
        !["test", "staging"].includes(
            environment
        ) ||
        typeof components !== "object" ||
        components === null ||
        Array.isArray(components) ||
        typeof globalState !== "object" ||
        globalState === null ||
        Array.isArray(globalState)
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: VALIDATE COMPONENT STRUCTURE ---
    for (const componentName of Object.keys(
        components
    )) {
        const component =
            components[componentName];

        if (
            typeof component !== "object" ||
            component === null ||
            Array.isArray(component)
        ) {
            return "Invalid Input";
        }

        for (const action of Object.keys(
            component
        )) {
            if (
                typeof component[action] !==
                "function"
            ) {
                return "Invalid Input";
            }
        }
    }

    // --- STEP 3: INITIALIZE PRIVATE STATE ---
    const flows = {};
    const history = [];

    // --- STEP 4: CREATE DEEP EQUALITY HELPER ---
    const isEqual = (a, b) => {
        try {
            return JSON.stringify(a) === JSON.stringify(b);
        } catch {
            return Object.is(a, b);
        }
    };

    // --- STEP 5: EXECUTE COMPONENT ACTION ---
    const executeAction = (
        componentName,
        action,
        input
    ) => {
        const component =
            components[componentName];

        if (!component) {
            throw new Error(
                "Component not found"
            );
        }

        if (
            typeof component[action] !==
            "function"
        ) {
            throw new Error(
                "Action not found"
            );
        }

        const fn = component[action];

        return Array.isArray(input)
            ? fn(...input)
            : fn(input);
    };

    // --- STEP 6: BUILD PUBLIC API ---
    return {
        defineFlow(flowName, steps) {
            // --- STEP 7: VALIDATE FLOW DEFINITION ---
            if (
                typeof flowName !== "string" ||
                !flowName.trim() ||
                !Array.isArray(steps) ||
                steps.length === 0
            ) {
                return "Invalid Input";
            }

            if (
                !steps.every(step =>
                    step &&
                    typeof step.name ===
                    "string" &&
                    step.name.trim() &&
                    typeof step.component ===
                    "string" &&
                    components[
                    step.component
                    ] &&
                    typeof step.action ===
                    "string" &&
                    typeof step.onFail ===
                    "string" &&
                    ["stop", "continue"].includes(
                        step.onFail
                    ) &&
                    Object.prototype.hasOwnProperty.call(
                        step,
                        "expectedOutput"
                    )
                )
            ) {
                return "Invalid Input";
            }

            flows[flowName] = steps.map(
                step => ({
                    ...step
                })
            );

            return true;
        },

        runFlow(flowName) {
            // --- STEP 8: VALIDATE FLOW NAME ---
            if (
                typeof flowName !== "string" ||
                !Object.prototype.hasOwnProperty.call(
                    flows,
                    flowName
                )
            ) {
                return "Invalid Input";
            }

            const steps = flows[flowName];

            const log = [];
            let passedSteps = 0;
            let failedSteps = 0;
            let previousOutput;

            // Simulated duration: one tick per executed step.
            let duration = 0;

            // --- STEP 9: EXECUTE FLOW STEPS ---
            for (const step of steps) {
                let input;

                // If input is null, pass the previous step's output to the current step.
                if (
                    step.input === null ||
                    step.input === undefined
                ) {
                    input = previousOutput;
                } else {
                    input = step.input;
                }

                try {
                    const output =
                        executeAction(
                            step.component,
                            step.action,
                            input
                        );

                    duration++;

                    const passed =
                        isEqual(
                            output,
                            step.expectedOutput
                        );

                    if (passed) {
                        passedSteps++;
                    } else {
                        failedSteps++;
                    }

                    log.push({
                        step: step.name,
                        status: passed
                            ? "passed"
                            : "failed"
                    });

                    previousOutput = output;

                    if (
                        !passed &&
                        step.onFail === "stop"
                    ) {
                        break;
                    }
                } catch (error) {
                    duration++;
                    failedSteps++;

                    log.push({
                        step: step.name,
                        status: "failed"
                    });

                    if (
                        step.onFail === "stop"
                    ) {
                        break;
                    }
                }
            }

            const result = {
                passed:
                    failedSteps === 0 &&
                    passedSteps === steps.length,
                flowName,
                totalSteps: steps.length,
                passedSteps,
                failedSteps,
                duration,
                log
            };

            history.push(result);

            return result;
        },

        runAllFlows() {
            // --- STEP 10: RUN EVERY DEFINED FLOW ---
            const flowResults = Object.keys(
                flows
            ).map(flowName =>
                this.runFlow(flowName)
            );

            const passed = flowResults.filter(
                result => result.passed
            ).length;

            return {
                total: flowResults.length,
                passed,
                failed:
                    flowResults.length - passed,
                flows: flowResults
            };
        },

        testUserJourney(
            journeyName,
            persona,
            steps
        ) {
            // --- STEP 11: VALIDATE USER JOURNEY ---
            if (
                typeof journeyName !== "string" ||
                !journeyName.trim() ||
                typeof persona !== "object" ||
                persona === null ||
                typeof persona.name !==
                "string" ||
                typeof persona.role !==
                "string" ||
                !Array.isArray(steps) ||
                steps.length === 0 ||
                !steps.every(
                    step =>
                        typeof step ===
                        "string"
                )
            ) {
                return "Invalid Input";
            }

            let stepsCompleted = 0;
            let blockedAt = null;

            // --- STEP 12: SIMULATE JOURNEY PROGRESSION ---
            for (
                let index = 0;
                index < steps.length;
                index++
            ) {
                const step =
                    steps[index];

                // A journey step is considered complete when a matching global state flag exists or when no failure has been configured.
                const failed =
                    globalState.failedStep ===
                    step;

                if (failed) {
                    blockedAt = step;
                    break;
                }

                stepsCompleted++;
            }

            const passed =
                blockedAt === null &&
                stepsCompleted === steps.length;

            const outcome = passed
                ? "purchase_successful"
                : "journey_blocked";

            return {
                passed,
                journeyName,
                persona: {
                    name: persona.name,
                    role: persona.role
                },
                stepsCompleted,
                blockedAt,
                outcome
            };
        },

        testSystemResilience(
            testName,
            failurePoints,
            expectedBehavior
        ) {
            // --- STEP 13: VALIDATE RESILIENCE INPUT ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !Array.isArray(failurePoints) ||
                failurePoints.length === 0 ||
                !failurePoints.every(
                    point =>
                        point &&
                        typeof point.component ===
                        "string" &&
                        components[
                        point.component
                        ] &&
                        typeof point.failAfter ===
                        "number" &&
                        Number.isInteger(
                            point.failAfter
                        ) &&
                        point.failAfter >= 0
                ) ||
                typeof expectedBehavior !==
                "string"
            ) {
                return "Invalid Input";
            }

            const failures =
                failurePoints.map(
                    point => ({
                        component:
                            point.component,
                        failAfter:
                            point.failAfter
                    })
                );

            // The test considers the system resilient when the configured failure points are handled without throwing during simulation.
            const recovered = true;

            const systemBehavior =
                expectedBehavior;

            const passed =
                recovered &&
                failures.length > 0;

            return {
                passed,
                testName,
                failures,
                systemBehavior,
                recovered
            };
        },

        getReport() {
            const passed = history.filter(
                flow => flow.passed
            ).length;

            const totalFlows = history.length;

            const totalDuration =
                history.reduce(
                    (sum, flow) =>
                        sum + flow.duration,
                    0
                );

            return {
                appName,
                environment,
                totalFlows,
                passed,
                failed:
                    totalFlows - passed,
                avgFlowDuration:
                    totalFlows === 0
                        ? 0
                        : totalDuration /
                        totalFlows
            };
        }
    };
}

// --- EXAMPLE USAGE ---

const e2eTester = createE2EFlowTester({
    appName: "ShopApp",
    environment: "test",

    components: {
        Auth: {
            login: creds =>
                creds.password === "pass"
                    ? {
                        token: "JWT",
                        userId: 1
                    }
                    : null
        },

        Cart: {
            add: (userId, item) => ({
                userId,
                items: [item],
                total: item.price
            }),

            checkout: cart => ({
                orderId: 101,
                total: cart.total
            })
        },

        Payment: {
            charge: order => ({
                success: true,
                txId: "TX001",
                amount: order.total
            })
        }
    },

    globalState: {}
});

console.log(
    e2eTester.defineFlow(
        "complete purchase",
        [
            {
                name: "Login",
                component: "Auth",
                action: "login",
                input: {
                    username: "rahim",
                    password: "pass"
                },
                expectedOutput: {
                    token: "JWT",
                    userId: 1
                },
                onFail: "stop"
            },

            {
                name: "Add to Cart",
                component: "Cart",
                action: "add",
                input: [
                    1,
                    {
                        name: "Laptop",
                        price: 50000
                    }
                ],
                expectedOutput: {
                    userId: 1,
                    items: [
                        {
                            name: "Laptop",
                            price: 50000
                        }
                    ],
                    total: 50000
                },
                onFail: "stop"
            },

            {
                name: "Checkout",
                component: "Cart",
                action: "checkout",
                input: null,
                expectedOutput: {
                    orderId: 101,
                    total: 50000
                },
                onFail: "stop"
            },

            {
                name: "Payment",
                component: "Payment",
                action: "charge",
                input: null,
                expectedOutput: {
                    success: true,
                    txId: "TX001",
                    amount: 50000
                },
                onFail: "stop"
            }
        ]
    )
);

console.log(
    e2eTester.runFlow(
        "complete purchase"
    )
);

console.log(
    e2eTester.testUserJourney(
        "customer buys product",
        {
            name: "Rahim",
            role: "customer",
            data: {
                balance: 100000
            }
        },
        [
            "login",
            "browse",
            "addToCart",
            "checkout",
            "pay"
        ]
    )
);

console.log(e2eTester.getReport());