// PROBLEM–01: createTDDCycleEngine()

// Logic: Manages the Red → Green → Refactor TDD cycle and tracks completed cycles.

function createTDDCycleEngine(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const { featureName, enforceOrder, trackCycles } = config;

    if (
        typeof featureName !== "string" ||
        featureName.trim() === "" ||
        typeof enforceOrder !== "boolean" ||
        typeof trackCycles !== "boolean"
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---

    let currentPhase = "idle";
    let tests = [];
    let cycles = [];
    let currentCycle = null;
    let cycleCounter = 0;
    let implementation = null;

    // --- STEP 3: DEEP EQUALITY HELPER ---

    function deepEqual(a, b) {
        if (Object.is(a, b)) {
            return true;
        }

        if (
            typeof a !== "object" ||
            typeof b !== "object" ||
            a === null ||
            b === null
        ) {
            return false;
        }

        if (Array.isArray(a) !== Array.isArray(b)) {
            return false;
        }

        const keysA = Object.keys(a);
        const keysB = Object.keys(b);

        if (keysA.length !== keysB.length) {
            return false;
        }

        for (const key of keysA) {
            if (!Object.prototype.hasOwnProperty.call(b, key)) {
                return false;
            }

            if (!deepEqual(a[key], b[key])) {
                return false;
            }
        }

        return true;
    }

    // --- STEP 4: CREATE EXPECT API ---

    function createExpect(actual) {
        return {
            toBe(expected) {
                if (!Object.is(actual, expected)) {
                    throw new Error(
                        `Expected ${JSON.stringify(expected)} but received ${JSON.stringify(actual)}`
                    );
                }
            },

            toEqual(expected) {
                if (!deepEqual(actual, expected)) {
                    throw new Error("Values are not equal");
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
        };
    }

    // --- STEP 5: EXECUTE A TEST ---

    function executeTest(test) {
        try {
            test.testFn(createExpect);
            return {
                passed: true,
                reason: ""
            };
        } catch (error) {
            return {
                passed: false,
                reason: error instanceof Error
                    ? error.message
                    : String(error)
            };
        }
    }

    // --- STEP 6: TRY TO CONNECT IMPLEMENTATION TO UNDEFINED FUNCTION ---

    function connectImplementation(error, fn) {
        if (!(error instanceof ReferenceError)) {
            return false;
        }

        const message = error.message || "";

        // Example:
        // "reverse is not defined"
        const match = message.match(/^([A-Za-z_$][\w$]*) is not defined$/);

        if (!match) {
            return false;
        }

        const functionName = match[1];

        try {
            globalThis[functionName] = fn;
            return true;
        } catch {
            return false;
        }
    }

    // --- STEP 7: RED PHASE ---

    function red(testName, testFn) {
        if (
            typeof testName !== "string" ||
            testName.trim() === "" ||
            typeof testFn !== "function"
        ) {
            return "Invalid Input";
        }

        if (enforceOrder && currentPhase !== "idle" && currentPhase !== "red") {
            return "Invalid Input";
        }

        currentPhase = "red";

        let failed = false;
        let reason = "";

        try {
            testFn(createExpect);

            reason = "Test passed before implementation";
        } catch (error) {
            failed = true;
            reason = error instanceof Error
                ? error.message
                : String(error);
        }

        tests.push({
            testName,
            testFn,
            redPassed: failed,
            greenPassed: false
        });

        if (!currentCycle) {
            cycleCounter++;

            currentCycle = {
                cycleId: cycleCounter,
                tests: [],
                green: false,
                refactored: false
            };
        }

        currentCycle.tests.push(testName);

        return {
            phase: "red",
            testName,
            failed,
            reason
        };
    }

    // --- STEP 8: GREEN PHASE ---

    function green(implementationFn) {
        if (typeof implementationFn !== "function") {
            return "Invalid Input";
        }

        if (
            enforceOrder &&
            currentPhase !== "red"
        ) {
            return "Invalid Input";
        }

        currentPhase = "green";
        implementation = implementationFn;

        let testsPassing = 0;

        for (const test of tests) {
            try {
                test.testFn(createExpect);
                test.greenPassed = true;
                testsPassing++;
            } catch (error) {
                if (connectImplementation(error, implementationFn)) {
                    try {
                        test.testFn(createExpect);
                        test.greenPassed = true;
                        testsPassing++;
                    } catch {
                        test.greenPassed = false;
                    }
                }
            }
        }

        const allGreen =
            tests.length > 0 &&
            testsPassing === tests.length;

        if (currentCycle) {
            currentCycle.green = allGreen;
        }

        return {
            phase: "green",
            testsPassing,
            testsTotal: tests.length,
            allGreen
        };
    }

    // --- STEP 9: REFACTOR PHASE ---

    function refactor(refactoredFn, testsFn) {
        if (typeof refactoredFn !== "function") {
            return "Invalid Input";
        }

        if (
            enforceOrder &&
            currentPhase !== "green"
        ) {
            return "Invalid Input";
        }

        currentPhase = "refactor";

        const previousImplementation = implementation;
        implementation = refactoredFn;

        let allStillGreen = true;

        const runner = typeof testsFn === "function"
            ? testsFn
            : () => {
                for (const test of tests) {
                    try {
                        test.testFn(createExpect);
                    } catch (error) {
                        if (!connectImplementation(error, refactoredFn)) {
                            throw error;
                        }

                        test.testFn(createExpect);
                    }
                }
            };

        try {
            runner();
        } catch {
            allStillGreen = false;
        }

        const improved =
            allStillGreen &&
            refactoredFn !== previousImplementation;

        const cycleComplete = allStillGreen;

        if (currentCycle) {
            currentCycle.refactored = cycleComplete;

            if (trackCycles && cycleComplete) {
                cycles.push({
                    cycleId: currentCycle.cycleId,
                    tests: [...currentCycle.tests],
                    green: currentCycle.green,
                    refactored: currentCycle.refactored
                });
            }
        }

        currentCycle = null;
        currentPhase = "idle";

        return {
            phase: "refactor",
            allStillGreen,
            improved,
            cycleComplete
        };
    }

    // --- STEP 10: PUBLIC API ---

    return {
        red,
        green,
        refactor,

        getCycles() {
            return cycles.map(cycle => ({
                ...cycle,
                tests: [...cycle.tests]
            }));
        },

        getCurrentPhase() {
            return currentPhase;
        },

        getProgress() {
            return {
                feature: featureName,
                totalCycles: cycles.length,
                currentPhase,
                testsWritten: tests.length,
                testsGreen: tests.filter(test => test.greenPassed).length
            };
        },

        getReport() {
            const totalCycleLength = cycles.length * 3;

            return {
                featureName,
                cycles: cycles.length,
                avgCycleLength: cycles.length === 0
                    ? 0
                    : totalCycleLength / cycles.length,
                testCount: tests.length,
                refactorCount: cycles.filter(
                    cycle => cycle.refactored
                ).length
            };
        }
    };
}


// --- EXAMPLE USAGE ---

const engine = createTDDCycleEngine({
    featureName: "String Reverser",
    enforceOrder: true,
    trackCycles: true
});

console.log(
    engine.red(
        "reverses a string",
        expect => {
            expect(reverse("hello")).toBe("olleh");
        }
    )
);

console.log(
    engine.red(
        "handles empty string",
        expect => {
            expect(reverse("")).toBe("");
        }
    )
);

console.log(
    engine.green(
        input => input.split("").reverse().join("")
    )
);

console.log(
    engine.refactor(
        input => [...input].reverse().join(""),
        null
    )
);

console.log(engine.getCycles());
console.log(engine.getProgress());
console.log(engine.getReport());