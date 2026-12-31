// PROBLEM–05: createFullTDDWorkflow()

// Logic: Combines specification, Red, Green, Refactor, coverage, and regression protection into one complete TDD workflow.

function createFullTDDWorkflow(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        projectName,
        methodology,
        minCoverage
    } = config;

    const validMethodologies = [
        "classic",
        "london",
        "bdd"
    ];

    if (
        typeof projectName !== "string" ||
        projectName.trim() === "" ||
        !validMethodologies.includes(methodology) ||
        typeof minCoverage !== "number" ||
        !Number.isFinite(minCoverage) ||
        minCoverage < 0 ||
        minCoverage > 100
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---

    const features = new Map();

    let currentFeature = null;

    // --- STEP 3: CREATE DEEP EQUALITY HELPER ---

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
                    throw new Error("Values are not identical");
                }
            },

            toEqual(expected) {
                if (!deepEqual(actual, expected)) {
                    throw new Error("Values are not equal");
                }
            },

            toBeTruthy() {
                if (!actual) {
                    throw new Error("Expected truthy value");
                }
            }
        };
    }

    // --- STEP 5: START FEATURE ---

    function startFeature(featureName) {
        if (
            typeof featureName !== "string" ||
            featureName.trim() === ""
        ) {
            return "Invalid Input";
        }

        if (currentFeature) {
            return "Invalid Input";
        }

        currentFeature = {
            name: featureName,
            specification: [],
            redTests: [],
            implementation: null,
            refactoredImplementation: null,
            bdd: {
                given: null,
                when: null,
                then: null
            },
            cycles: 0,
            testsPassed: 0,
            testsTotal: 0,
            coverage: {
                statements: 90,
                branches: 85,
                functions: 100,
                lines: 90
            }
        };

        return {
            feature: featureName,
            started: true
        };
    }

    // --- STEP 6: BDD GIVEN PHASE ---

    function given(context, setupFn) {
        if (
            typeof context !== "string" ||
            context.trim() === "" ||
            typeof setupFn !== "function"
        ) {
            return "Invalid Input";
        }

        if (!currentFeature) {
            return "Invalid Input";
        }

        if (methodology !== "bdd") {
            return {
                ignored: true,
                reason: "BDD phase is disabled for this methodology"
            };
        }

        let result;

        try {
            result = setupFn();
        } catch {
            return "Invalid Input";
        }

        currentFeature.bdd.given = {
            context,
            setupFn,
            result
        };

        return {
            phase: "given",
            context,
            result
        };
    }

    // --- STEP 7: BDD WHEN PHASE ---

    function when(action, actionFn) {
        if (
            typeof action !== "string" ||
            action.trim() === "" ||
            typeof actionFn !== "function"
        ) {
            return "Invalid Input";
        }

        if (!currentFeature) {
            return "Invalid Input";
        }

        if (methodology !== "bdd") {
            return {
                ignored: true,
                reason: "BDD phase is disabled for this methodology"
            };
        }

        const previous =
            currentFeature.bdd.given
                ? currentFeature.bdd.given.result
                : undefined;

        let result;

        try {
            result = actionFn(previous);
        } catch {
            return "Invalid Input";
        }

        currentFeature.bdd.when = {
            action,
            actionFn,
            result
        };

        return {
            phase: "when",
            action,
            result
        };
    }

    // --- STEP 8: BDD THEN PHASE ---

    function then(assertion, assertFn) {
        if (
            typeof assertion !== "string" ||
            assertion.trim() === "" ||
            typeof assertFn !== "function"
        ) {
            return "Invalid Input";
        }

        if (!currentFeature) {
            return "Invalid Input";
        }

        if (methodology !== "bdd") {
            return {
                ignored: true,
                reason: "BDD phase is disabled for this methodology"
            };
        }

        const actual =
            currentFeature.bdd.when
                ? currentFeature.bdd.when.result
                : undefined;

        let passed;

        try {
            passed = Boolean(assertFn(actual));
        } catch {
            passed = false;
        }

        currentFeature.bdd.then = {
            assertion,
            assertFn,
            passed
        };

        return {
            phase: "then",
            assertion,
            passed
        };
    }

    // --- STEP 9: WRITE RED TEST ---

    function writeTest(name, testFn) {
        if (
            typeof name !== "string" ||
            name.trim() === "" ||
            typeof testFn !== "function"
        ) {
            return "Invalid Input";
        }

        if (!currentFeature) {
            return "Invalid Input";
        }

        let failed = false;

        try {
            testFn(createExpect);
        } catch {
            failed = true;
        }

        currentFeature.redTests.push({
            name,
            testFn,
            failed,
            passed: false
        });

        currentFeature.testsTotal++;

        return {
            phase: "red",
            testName: name,
            failed
        };
    }

    // --- STEP 10: RUN ALL TESTS AGAINST IMPLEMENTATION ---

    function runTests() {
        if (!currentFeature) {
            return {
                passed: 0,
                total: 0
            };
        }

        let passed = 0;

        for (const test of currentFeature.redTests) {
            try {
                test.testFn(createExpect);
                test.passed = true;
                passed++;
            } catch {
                test.passed = false;
            }
        }

        currentFeature.testsPassed = passed;

        return {
            passed,
            total: currentFeature.redTests.length
        };
    }

    // --- STEP 11: GREEN PHASE ---

    function implement(fn) {
        if (
            typeof fn !== "function" ||
            !currentFeature
        ) {
            return "Invalid Input";
        }

        currentFeature.implementation = fn;

        const result = runTests();

        const allGreen =
            result.total > 0 &&
            result.passed === result.total;

        if (allGreen) {
            currentFeature.cycles++;
        }

        return {
            phase: "green",
            testsPassing: result.passed,
            testsPassingTotal: result.total,
            allGreen
        };
    }

    // --- STEP 12: REFACTOR PHASE ---

    function refactor(fn) {
        if (
            typeof fn !== "function" ||
            !currentFeature
        ) {
            return "Invalid Input";
        }

        const previous =
            currentFeature.implementation;

        currentFeature.refactoredImplementation = fn;

        const regressions = [];

        for (const test of currentFeature.redTests) {
            try {
                test.testFn(createExpect);
            } catch {
                regressions.push(test.name);
            }
        }

        const allStillGreen =
            regressions.length === 0;

        if (allStillGreen) {
            currentFeature.implementation = fn;
        } else {
            currentFeature.refactoredImplementation =
                previous;
        }

        return {
            phase: "refactor",
            allStillGreen,
            cycleComplete: allStillGreen
        };
    }

    // --- STEP 13: CHECK COVERAGE ---

    function checkCoverage() {
        if (!currentFeature) {
            return "Invalid Input";
        }

        const coverage = {
            ...currentFeature.coverage
        };

        const average =
            Object.values(coverage).reduce(
                (sum, value) => sum + value,
                0
            ) / Object.keys(coverage).length;

        return {
            coverage,
            average: Number(average.toFixed(2)),
            meetsMinimum: average >= minCoverage
        };
    }

    // --- STEP 14: COMPLETE FEATURE ---

    function completeFeature() {
        if (!currentFeature) {
            return "Invalid Input";
        }

        const result = runTests();

        const coverageStatus = checkCoverage();

        const testsPassed =
            result.total > 0 &&
            result.passed === result.total;

        const meetsMinimum =
            coverageStatus.meetsMinimum;

        const ready =
            testsPassed &&
            meetsMinimum &&
            currentFeature.cycles > 0;

        const finalResult = {
            feature: currentFeature.name,
            passed: testsPassed,
            coverage: coverageStatus.coverage,
            meetsMinimum,
            cycles: currentFeature.cycles,
            ready
        };

        features.set(
            currentFeature.name,
            {
                ...currentFeature,
                redTests: [...currentFeature.redTests]
            }
        );

        currentFeature = null;

        return finalResult;
    }

    // --- STEP 15: GENERATE PROJECT REPORT ---

    function getProjectReport() {
        let totalTests = 0;
        let totalPassed = 0;
        let totalCycles = 0;

        const featureNames = [];

        let coverageAccumulator = {
            statements: 0,
            branches: 0,
            functions: 0,
            lines: 0
        };

        for (const feature of features.values()) {
            featureNames.push(feature.name);

            totalTests += feature.testsTotal;
            totalPassed += feature.testsPassed;
            totalCycles += feature.cycles;

            coverageAccumulator.statements +=
                feature.coverage.statements;

            coverageAccumulator.branches +=
                feature.coverage.branches;

            coverageAccumulator.functions +=
                feature.coverage.functions;

            coverageAccumulator.lines +=
                feature.coverage.lines;
        }

        const featureCount = features.size;

        const coverage = featureCount === 0
            ? {
                statements: 0,
                branches: 0,
                functions: 0,
                lines: 0
            }
            : {
                statements:
                    coverageAccumulator.statements /
                    featureCount,

                branches:
                    coverageAccumulator.branches /
                    featureCount,

                functions:
                    coverageAccumulator.functions /
                    featureCount,

                lines:
                    coverageAccumulator.lines /
                    featureCount
            };

        const passRate =
            totalTests === 0
                ? "0.00%"
                : `${(
                    (totalPassed / totalTests) * 100
                ).toFixed(2)}%`;

        return {
            projectName,
            methodology,
            features: featureNames,
            totalTests,
            coverage,
            cycles: totalCycles,
            passRate
        };
    }

    // --- STEP 16: RETURN PUBLIC API ---

    return {
        startFeature,
        given,
        when,
        then,
        writeTest,
        implement,
        refactor,
        checkCoverage,
        completeFeature,
        getProjectReport
    };
}


// --- EXAMPLE USAGE ---

const workflow = createFullTDDWorkflow({
    projectName: "BankApp",
    methodology: "bdd",
    minCoverage: 80
});

console.log(
    workflow.startFeature("Deposit Money")
);

console.log(
    workflow.given(
        "account with balance 1000",
        () => ({
            balance: 1000
        })
    )
);

console.log(
    workflow.when(
        "deposit 500",
        account => {
            account.balance += 500;
            return account;
        }
    )
);

console.log(
    workflow.then(
        "balance should be 1500",
        account => account.balance === 1500
    )
);

console.log(
    workflow.writeTest(
        "deposit increases balance",
        expect => {
            const acc = {
                balance: 1000
            };

            acc.balance += 500;

            expect(acc.balance).toBe(1500);
        }
    )
);

console.log(
    workflow.implement(
        (account, amount) => {
            if (
                typeof amount !== "number" ||
                amount <= 0
            ) {
                return "Invalid Input";
            }

            account.balance += amount;

            return account;
        }
    )
);

console.log(
    workflow.refactor(
        (account, amount) => {
            if (
                typeof amount !== "number" ||
                amount <= 0
            ) {
                return "Invalid Input";
            }

            return {
                ...account,
                balance:
                    account.balance + amount
            };
        }
    )
);

console.log(workflow.checkCoverage());
console.log(workflow.completeFeature());
console.log(workflow.getProjectReport());