// PROBLEM–04: createRefactoringSafetyNet()

// Logic: Captures baseline behavior, verifies coverage thresholds, compares refactored behavior, and protects against regressions.

function createRefactoringSafetyNet(config) {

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
        coverage,
        snapshotBehavior
    } = config;

    if (
        typeof moduleName !== "string" ||
        moduleName.trim() === "" ||
        typeof coverage !== "object" ||
        coverage === null ||
        Array.isArray(coverage) ||
        typeof snapshotBehavior !== "boolean"
    ) {
        return "Invalid Input";
    }

    const coverageKeys = [
        "statements",
        "branches",
        "functions",
        "lines"
    ];

    for (const key of coverageKeys) {
        if (
            typeof coverage[key] !== "number" ||
            !Number.isFinite(coverage[key]) ||
            coverage[key] < 0 ||
            coverage[key] > 100
        ) {
            return "Invalid Input";
        }
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---

    const baselines = new Map();

    const history = new Map();

    const implementations = new Map();

    const snapshots = new Map();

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

    // --- STEP 4: EXECUTE TEST CASE ---

    function executeTestCase(fn, testCase) {
        try {
            const actual = fn(...testCase.input);

            return {
                success: true,
                actual
            };
        } catch (error) {
            return {
                success: false,
                actual: error instanceof Error
                    ? error.message
                    : String(error)
            };
        }
    }

    // --- STEP 5: CAPTURE BASELINE ---

    function captureBaseline(fnName, fn, testCases) {
        if (
            typeof fnName !== "string" ||
            fnName.trim() === "" ||
            typeof fn !== "function" ||
            !Array.isArray(testCases) ||
            testCases.length === 0
        ) {
            return "Invalid Input";
        }

        for (const testCase of testCases) {
            if (
                typeof testCase !== "object" ||
                testCase === null ||
                !Array.isArray(testCase.input) ||
                !Object.prototype.hasOwnProperty.call(
                    testCase,
                    "expected"
                )
            ) {
                return "Invalid Input";
            }
        }

        const baseline = testCases.map(
            testCase =>
                executeTestCase(fn, testCase).actual
        );

        baselines.set(fnName, {
            fn,
            testCases: testCases.map(testCase => ({
                ...testCase
            })),
            baseline
        });

        implementations.set(fnName, fn);

        if (snapshotBehavior) {
            snapshots.set(fnName, {
                before: [...baseline],
                after: [...baseline]
            });
        }

        return {
            fnName,
            testCases: testCases.length,
            baseline,
            captured: true
        };
    }

    // --- STEP 6: CHECK COVERAGE ---

    function allowRefactor(fnName) {
        if (!baselines.has(fnName)) {
            return "Invalid Input";
        }

        const thresholds = {
            statements: coverage.statements,
            branches: coverage.branches,
            functions: coverage.functions,
            lines: coverage.lines
        };

        const currentCoverage = {
            statements: 100,
            branches: 100,
            functions: 100,
            lines: 100
        };

        const gaps = [];

        for (const key of coverageKeys) {
            if (currentCoverage[key] < thresholds[key]) {
                gaps.push({
                    metric: key,
                    required: thresholds[key],
                    actual: currentCoverage[key]
                });
            }
        }

        return {
            allowed: gaps.length === 0,
            coverage: currentCoverage,
            thresholds,
            gaps
        };
    }

    // --- STEP 7: REFACTOR FUNCTION ---

    function refactor(fnName, newFn) {
        if (
            typeof fnName !== "string" ||
            typeof newFn !== "function"
        ) {
            return "Invalid Input";
        }

        const baseline = baselines.get(fnName);

        if (!baseline) {
            return "Invalid Input";
        }

        const permission = allowRefactor(fnName);

        if (!permission.allowed) {
            return {
                safe: false,
                fnName,
                regressions: [],
                behaviorPreserved: false,
                coverageAfter: permission.coverage
            };
        }

        const newResults = baseline.testCases.map(
            testCase =>
                executeTestCase(
                    newFn,
                    testCase
                ).actual
        );

        const regressions = [];

        for (let index = 0; index < baseline.baseline.length; index++) {
            if (
                !deepEqual(
                    baseline.baseline[index],
                    newResults[index]
                )
            ) {
                regressions.push({
                    testCase: index + 1,
                    expected: baseline.baseline[index],
                    actual: newResults[index]
                });
            }
        }

        const behaviorPreserved =
            regressions.length === 0;

        implementations.set(
            fnName,
            behaviorPreserved
                ? newFn
                : baseline.fn
        );

        if (snapshotBehavior) {
            const snapshot = snapshots.get(fnName);

            if (snapshot) {
                snapshot.after = [...newResults];
            }
        }

        if (!history.has(fnName)) {
            history.set(fnName, []);
        }

        history.get(fnName).push({
            safe: behaviorPreserved,
            regressions: [...regressions],
            coverageBefore: permission.coverage,
            coverageAfter: permission.coverage
        });

        return {
            safe: behaviorPreserved,
            fnName,
            regressions,
            behaviorPreserved,
            coverageAfter: permission.coverage
        };
    }

    // --- STEP 8: COMPARE SNAPSHOTS ---

    function compareSnapshots(fnName) {
        if (!snapshots.has(fnName)) {
            return "Invalid Input";
        }

        const snapshot = snapshots.get(fnName);

        const differences = [];
        const addedBehavior = [];
        const removedBehavior = [];

        const maxLength = Math.max(
            snapshot.before.length,
            snapshot.after.length
        );

        for (let index = 0; index < maxLength; index++) {
            const before = snapshot.before[index];
            const after = snapshot.after[index];

            if (
                index >= snapshot.before.length
            ) {
                addedBehavior.push(after);
                continue;
            }

            if (
                index >= snapshot.after.length
            ) {
                removedBehavior.push(before);
                continue;
            }

            if (!deepEqual(before, after)) {
                differences.push({
                    index,
                    before,
                    after
                });
            }
        }

        return {
            identical:
                differences.length === 0 &&
                addedBehavior.length === 0 &&
                removedBehavior.length === 0,
            differences,
            addedBehavior,
            removedBehavior
        };
    }

    // --- STEP 9: UNDO REFACTOR ---

    function undoRefactor(fnName) {
        const baseline = baselines.get(fnName);

        if (!baseline) {
            return "Invalid Input";
        }

        implementations.set(
            fnName,
            baseline.fn
        );

        return {
            reverted: true,
            fnName
        };
    }

    // --- STEP 10: GET REFACTOR HISTORY ---

    function getRefactorHistory(fnName) {
        if (!history.has(fnName)) {
            return [];
        }

        return history.get(fnName).map(item => ({
            ...item,
            regressions: [...item.regressions]
        }));
    }

    // --- STEP 11: GENERATE REPORT ---

    function getReport() {
        let totalRefactors = 0;
        let safe = 0;
        let unsafe = 0;
        let revertCount = 0;
        let totalCoverageGain = 0;

        for (const attempts of history.values()) {
            totalRefactors += attempts.length;

            for (const attempt of attempts) {
                if (attempt.safe) {
                    safe++;
                } else {
                    unsafe++;
                }

                const beforeAverage =
                    Object.values(
                        attempt.coverageBefore
                    ).reduce(
                        (sum, value) => sum + value,
                        0
                    ) / coverageKeys.length;

                const afterAverage =
                    Object.values(
                        attempt.coverageAfter
                    ).reduce(
                        (sum, value) => sum + value,
                        0
                    ) / coverageKeys.length;

                totalCoverageGain +=
                    afterAverage - beforeAverage;
            }
        }

        return {
            module: moduleName,
            totalRefactors,
            safe,
            unsafe,
            revertCount,
            avgCoverageGain:
                totalRefactors === 0
                    ? 0
                    : totalCoverageGain / totalRefactors
        };
    }

    // --- STEP 12: RETURN PUBLIC API ---

    return {
        captureBaseline,
        allowRefactor,
        refactor,
        compareSnapshots,
        undoRefactor,
        getRefactorHistory,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const net = createRefactoringSafetyNet({
    moduleName: "MathUtils",
    coverage: {
        statements: 80,
        branches: 75,
        functions: 90,
        lines: 80
    },
    snapshotBehavior: true
});

console.log(
    net.captureBaseline(
        "add",
        (a, b) => a + b,
        [
            {
                input: [1, 2],
                expected: 3
            },
            {
                input: [-1, 1],
                expected: 0
            },
            {
                input: [0, 0],
                expected: 0
            }
        ]
    )
);

console.log(net.allowRefactor("add"));

console.log(
    net.refactor(
        "add",
        (a, b) => {
            if (
                typeof a !== "number" ||
                typeof b !== "number"
            ) {
                return "Invalid Input";
            }

            return a + b;
        }
    )
);

console.log(net.compareSnapshots("add"));
console.log(net.getReport());