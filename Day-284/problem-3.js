// PROBLEM–03: createIncrementalTDDEngine()

// Logic: Builds a feature increment-by-increment while validating each increment through tests before considering the implementation stable.

function createIncrementalTDDEngine(config) {
    
    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const { featureName, incrementSize } = config;

    const validSizes = ["tiny", "small", "medium"];

    if (
        typeof featureName !== "string" ||
        featureName.trim() === "" ||
        !validSizes.includes(incrementSize)
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: DEFINE SIZE LIMITS ---

    const sizeRules = {
        tiny: {
            min: 1,
            max: 1
        },
        small: {
            min: 2,
            max: 3
        },
        medium: {
            min: 4,
            max: 5
        }
    };

    // --- STEP 3: INITIALIZE PRIVATE STATE ---

    const increments = [];
    const timeline = [];

    let incrementCounter = 0;
    let timestampCounter = 0;

    let currentState = null;
    let currentImplementation = null;

    // --- STEP 4: EXECUTE TESTS ---

    function executeTests(tests, state) {
        const results = [];

        for (const test of tests) {
            try {
                const passed = Boolean(
                    test.test(state)
                );

                results.push({
                    name: test.name,
                    passed
                });
            } catch {
                results.push({
                    name: test.name,
                    passed: false
                });
            }
        }

        return results;
    }

    // --- STEP 5: BUILD STATE USING IMPLEMENTATION ---

    function applyImplementation(implementation, previousState) {
        try {
            if (previousState === null) {
                return implementation();
            }

            return implementation(previousState);
        } catch {
            return null;
        }
    }

    // --- STEP 6: ADD NEW INCREMENT ---

    function addIncrement(tests, implementation) {
        const rule = sizeRules[incrementSize];

        if (
            !Array.isArray(tests) ||
            tests.length < rule.min ||
            tests.length > rule.max ||
            typeof implementation !== "function"
        ) {
            return "Invalid Input";
        }

        for (const test of tests) {
            if (
                typeof test !== "object" ||
                test === null ||
                typeof test.name !== "string" ||
                test.name.trim() === "" ||
                typeof test.test !== "function"
            ) {
                return "Invalid Input";
            }
        }

        // --- STEP 6A: CREATE INCREMENT ---

        incrementCounter++;

        const increment = {
            incrementId: incrementCounter,
            tests: tests.map(test => ({
                name: test.name,
                test: test.test
            })),
            implementation,
            status: "pending",
            stateBefore: currentState
        };

        // --- STEP 6B: APPLY IMPLEMENTATION ---

        const nextState = applyImplementation(
            implementation,
            currentState
        );

        if (nextState === null || nextState === undefined) {
            increment.status = "failed";

            increments.push(increment);

            return {
                incrementId: increment.incrementId,
                tests: tests.length,
                passed: 0,
                failed: tests.length,
                implementationAdded: false
            };
        }

        // --- STEP 6C: VERIFY TESTS ---

        const results = executeTests(
            tests,
            nextState
        );

        const passed = results.filter(
            result => result.passed
        ).length;

        const failed = results.length - passed;

        increment.status =
            failed === 0
                ? "passed"
                : "failed";

        increment.results = results;

        // Only accept the implementation if every test passes.
        if (failed === 0) {
            currentState = nextState;
            currentImplementation = implementation;
        }

        increments.push(increment);

        // --- STEP 6D: TRACK TIMELINE ---

        timestampCounter++;

        timeline.push({
            incrementId: increment.incrementId,
            testsAdded: tests.length,
            passed,
            timestamp: timestampCounter
        });

        return {
            incrementId: increment.incrementId,
            tests: tests.length,
            passed,
            failed,
            implementationAdded: failed === 0
        };
    }

    // --- STEP 7: RUN SPECIFIC INCREMENT ---

    function runIncrement(incrementId) {
        if (
            !Number.isInteger(incrementId) ||
            incrementId <= 0
        ) {
            return "Invalid Input";
        }

        const increment = increments.find(
            item => item.incrementId === incrementId
        );

        if (!increment) {
            return "Invalid Input";
        }

        const baseState = increment.stateBefore;

        const state = applyImplementation(
            increment.implementation,
            baseState
        );

        if (state === null || state === undefined) {
            return {
                incrementId,
                status: "failed",
                results: increment.tests.map(test => ({
                    name: test.name,
                    passed: false
                }))
            };
        }

        const results = executeTests(
            increment.tests,
            state
        );

        const status =
            results.every(result => result.passed)
                ? "passed"
                : "failed";

        increment.status = status;
        increment.results = results;

        return {
            incrementId,
            status,
            results
        };
    }

    // --- STEP 8: GET ALL INCREMENTS ---

    function getIncrements() {
        return increments.map(increment => ({
            incrementId: increment.incrementId,
            tests: increment.tests.length,
            status: increment.status
        }));
    }

    // --- STEP 9: BUILD FINAL FEATURE ---

    function buildFeature() {
        if (increments.length === 0) {
            return "Invalid Input";
        }

        const successfulIncrements = increments.filter(
            increment => increment.status === "passed"
        );

        return {
            featureName,
            totalIncrements: successfulIncrements.length,
            totalTests: successfulIncrements.reduce(
                (total, increment) =>
                    total + increment.tests.length,
                0
            ),
            finalImplementation: "combined"
        };
    }

    // --- STEP 10: ROLLBACK FROM AN INCREMENT ---

    function rollback(incrementId) {
        if (
            !Number.isInteger(incrementId) ||
            incrementId <= 0
        ) {
            return "Invalid Input";
        }

        const index = increments.findIndex(
            increment =>
                increment.incrementId === incrementId
        );

        if (index === -1) {
            return "Invalid Input";
        }

        const removed = increments.splice(index);

        const removedIncrements = removed.length;

        const testsRemoved = removed.reduce(
            (total, increment) =>
                total + increment.tests.length,
            0
        );

        const previous = increments[
            increments.length - 1
        ];

        currentState = previous
            ? applyImplementation(
                previous.implementation,
                previous.stateBefore
            )
            : null;

        currentImplementation = previous
            ? previous.implementation
            : null;

        return {
            rolledBackTo:
                previous
                    ? previous.incrementId
                    : 0,
            removedIncrements,
            testsRemoved
        };
    }

    // --- STEP 11: GET DEVELOPMENT TIMELINE ---

    function getTimeline() {
        return timeline.map(item => ({
            ...item
        }));
    }

    // --- STEP 12: GET REPORT ---

    function getReport() {
        const totalTests = increments.reduce(
            (total, increment) =>
                total + increment.tests.length,
            0
        );

        const passedTests = increments.reduce(
            (total, increment) =>
                total +
                (increment.results
                    ? increment.results.filter(
                        result => result.passed
                    ).length
                    : 0),
            0
        );

        const passRate =
            totalTests === 0
                ? "0.00%"
                : `${(
                    (passedTests / totalTests) * 100
                ).toFixed(2)}%`;

        const avgTestsPerIncrement =
            increments.length === 0
                ? 0
                : totalTests / increments.length;

        return {
            featureName,
            totalIncrements: increments.length,
            totalTests,
            passRate,
            avgTestsPerIncrement
        };
    }

    // --- STEP 13: RETURN PUBLIC API ---

    return {
        addIncrement,
        runIncrement,
        getIncrements,
        buildFeature,
        rollback,
        getTimeline,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const incremental = createIncrementalTDDEngine({
    featureName: "Shopping Cart",
    incrementSize: "small"
});

console.log(
    incremental.addIncrement(
        [
            {
                name: "empty cart has 0 items",
                test: cart => cart.items.length === 0
            },
            {
                name: "empty cart has 0 total",
                test: cart => cart.total === 0
            }
        ],
        () => ({
            items: [],
            total: 0
        })
    )
);

console.log(
    incremental.addIncrement(
        [
            {
                name: "add item increases count",
                test: cart => {
                    cart.addItem({
                        name: "Laptop",
                        price: 50000
                    });

                    return cart.items.length === 1;
                }
            },
            {
                name: "add item updates total",
                test: cart => {
                    return cart.total === 50000;
                }
            }
        ],
        cart => {
            cart.addItem = item => {
                cart.items.push(item);
                cart.total += item.price;
            };

            return cart;
        }
    )
);

console.log(incremental.buildFeature());
console.log(incremental.getTimeline());
console.log(incremental.getReport());