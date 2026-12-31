// PROBLEM–02: createTestFirstEngine()

// Logic: Stores feature specifications first, verifies their failing state, then validates an implementation against every specification.

function createTestFirstEngine(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        moduleName,
        requireFailingFirst,
        minTestsPerFeature
    } = config;

    if (
        typeof moduleName !== "string" ||
        moduleName.trim() === "" ||
        typeof requireFailingFirst !== "boolean" ||
        typeof minTestsPerFeature !== "number" ||
        !Number.isInteger(minTestsPerFeature) ||
        minTestsPerFeature <= 0
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---

    const features = new Map();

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

    // --- STEP 4: VALIDATE SPECIFICATION ---

    function isValidSpec(spec) {
        return (
            typeof spec === "object" &&
            spec !== null &&
            !Array.isArray(spec) &&
            typeof spec.description === "string" &&
            spec.description.trim() !== "" &&
            Array.isArray(spec.input) &&
            Object.prototype.hasOwnProperty.call(
                spec,
                "expectedOutput"
            ) &&
            typeof spec.edgeCase === "boolean"
        );
    }

    // --- STEP 5: EXECUTE A SPECIFICATION ---

    function executeSpec(spec, implementation) {
        try {
            const actual = implementation(...spec.input);

            return {
                passed: deepEqual(actual, spec.expectedOutput),
                actual
            };
        } catch (error) {
            return {
                passed: false,
                actual: error instanceof Error
                    ? error.message
                    : String(error)
            };
        }
    }

    // --- STEP 6: SPECIFY TEST-FIRST REQUIREMENTS ---

    function specify(featureName, specs) {
        if (
            typeof featureName !== "string" ||
            featureName.trim() === "" ||
            !Array.isArray(specs) ||
            specs.length === 0 ||
            specs.some(spec => !isValidSpec(spec))
        ) {
            return "Invalid Input";
        }

        // Prevent accidental replacement of an existing feature.
        if (features.has(featureName)) {
            return "Invalid Input";
        }

        const feature = {
            name: featureName,
            specs: [],
            implementation: null
        };

        for (const spec of specs) {
            feature.specs.push({
                ...spec,
                passing: false
            });
        }

        // Before implementation, every test should be considered failing.
        const allFailing = feature.specs.every(
            spec => spec.passing === false
        );

        feature.ready =
            !requireFailingFirst || allFailing;

        features.set(featureName, feature);

        return {
            feature: featureName,
            specsWritten: feature.specs.length,
            allFailing,
            ready: feature.ready
        };
    }

    // --- STEP 7: IMPLEMENT FEATURE ---

    function implement(featureName, implementationFn) {
        if (
            typeof featureName !== "string" ||
            typeof implementationFn !== "function"
        ) {
            return "Invalid Input";
        }

        const feature = features.get(featureName);

        if (!feature) {
            return "Invalid Input";
        }

        if (requireFailingFirst && !feature.ready) {
            return "Invalid Input";
        }

        feature.implementation = implementationFn;

        let specsPassing = 0;
        const failingSpecs = [];

        for (const spec of feature.specs) {
            const result = executeSpec(
                spec,
                implementationFn
            );

            spec.passing = result.passed;
            spec.actual = result.actual;

            if (result.passed) {
                specsPassing++;
            } else {
                failingSpecs.push({
                    description: spec.description,
                    input: spec.input,
                    expectedOutput: spec.expectedOutput
                });
            }
        }

        return {
            feature: featureName,
            specsPassing,
            specsTotal: feature.specs.length,
            complete:
                specsPassing === feature.specs.length &&
                feature.specs.length >= minTestsPerFeature,
            failingSpecs
        };
    }

    // --- STEP 8: ADD NEW SPECIFICATION ---

    function addSpec(featureName, spec) {
        if (
            typeof featureName !== "string" ||
            !isValidSpec(spec)
        ) {
            return "Invalid Input";
        }

        const feature = features.get(featureName);

        if (!feature) {
            return "Invalid Input";
        }

        feature.specs.push({
            ...spec,
            passing: false
        });

        // A new specification must be re-tested.
        if (feature.implementation) {
            const result = executeSpec(
                feature.specs[feature.specs.length - 1],
                feature.implementation
            );

            feature.specs[feature.specs.length - 1].passing =
                result.passed;

            feature.specs[feature.specs.length - 1].actual =
                result.actual;
        }

        return {
            feature: featureName,
            specAdded: true,
            totalSpecs: feature.specs.length
        };
    }

    // --- STEP 9: GET FAILING SPECS ---

    function getFailingSpecs(featureName) {
        const feature = features.get(featureName);

        if (!feature) {
            return "Invalid Input";
        }

        return feature.specs
            .filter(spec => !spec.passing)
            .map(spec => ({
                description: spec.description,
                input: spec.input,
                expectedOutput: spec.expectedOutput
            }));
    }

    // --- STEP 10: GET PASSING SPECS ---

    function getPassingSpecs(featureName) {
        const feature = features.get(featureName);

        if (!feature) {
            return "Invalid Input";
        }

        return feature.specs
            .filter(spec => spec.passing)
            .map(spec => ({
                description: spec.description,
                input: spec.input,
                expectedOutput: spec.expectedOutput
            }));
    }

    // --- STEP 11: CHECK FEATURE COMPLETION ---

    function isComplete(featureName) {
        const feature = features.get(featureName);

        if (!feature) {
            return "Invalid Input";
        }

        const total = feature.specs.length;
        const passing = feature.specs.filter(
            spec => spec.passing
        ).length;

        const failing = total - passing;

        const passRate =
            total === 0
                ? "0.00%"
                : `${((passing / total) * 100).toFixed(2)}%`;

        const complete =
            total >= minTestsPerFeature &&
            failing === 0;

        let reason = "Feature is complete";

        if (total < minTestsPerFeature) {
            reason =
                `Minimum ${minTestsPerFeature} tests required`;
        } else if (failing > 0) {
            reason =
                `${failing} spec${failing > 1 ? "s" : ""} failing`;
        }

        return {
            complete,
            reason,
            passRate
        };
    }

    // --- STEP 12: GENERATE TEST FILE ---

    function generateTestFile(featureName) {
        const feature = features.get(featureName);

        if (!feature) {
            return "Invalid Input";
        }

        const lines = [
            `// Test file for feature: ${featureName}`,
            "",
            `describe("${featureName}", () => {`
        ];

        for (const spec of feature.specs) {
            lines.push(
                `    test("${spec.description}", () => {`
            );

            lines.push(
                `        // Input: ${JSON.stringify(spec.input)}`
            );

            lines.push(
                `        // Expected: ${JSON.stringify(spec.expectedOutput)}`
            );

            lines.push("    });");
            lines.push("");
        }

        lines.push("});");

        return lines.join("\n");
    }

    // --- STEP 13: GENERATE PROJECT REPORT ---

    function getReport() {
        let totalSpecs = 0;
        let passing = 0;
        let complete = 0;

        for (const feature of features.values()) {
            totalSpecs += feature.specs.length;

            passing += feature.specs.filter(
                spec => spec.passing
            ).length;

            const status = isComplete(feature.name);

            if (status.complete) {
                complete++;
            }
        }

        return {
            moduleName,
            features: features.size,
            totalSpecs,
            passing,
            failing: totalSpecs - passing,
            complete
        };
    }

    // --- STEP 14: RETURN PUBLIC API ---

    return {
        specify,
        implement,
        addSpec,
        getFailingSpecs,
        getPassingSpecs,
        isComplete,
        generateTestFile,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const testFirst = createTestFirstEngine({
    moduleName: "Calculator",
    requireFailingFirst: true,
    minTestsPerFeature: 3
});

console.log(
    testFirst.specify("addition", [
        {
            description: "adds two positive numbers",
            input: [2, 3],
            expectedOutput: 5,
            edgeCase: false
        },
        {
            description: "adds negative numbers",
            input: [-1, -2],
            expectedOutput: -3,
            edgeCase: false
        },
        {
            description: "adds zero",
            input: [0, 5],
            expectedOutput: 5,
            edgeCase: true
        },
        {
            description: "handles large numbers",
            input: [999999, 1],
            expectedOutput: 1000000,
            edgeCase: true
        }
    ])
);

console.log(
    testFirst.implement(
        "addition",
        (a, b) => a + b
    )
);

console.log(
    testFirst.addSpec(
        "addition",
        {
            description: "handles NaN",
            input: [NaN, 5],
            expectedOutput: "Invalid Input",
            edgeCase: true
        }
    )
);

console.log(testFirst.getFailingSpecs("addition"));
console.log(testFirst.isComplete("addition"));
console.log(testFirst.getReport());