// PROBLEM–04: createCodeQualityAnalyzer()

// Logic: Collects test, coverage, complexity, and duplication metrics, then evaluates them against configurable quality gates.

function createCodeQualityAnalyzer(config) {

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
        qualityGates,
        failOnGate
    } = config;

    if (
        typeof projectName !== "string" ||
        projectName.trim() === "" ||
        typeof qualityGates !== "object" ||
        qualityGates === null ||
        typeof failOnGate !== "boolean"
    ) {
        return "Invalid Input";
    }

    const {
        minCoverage,
        maxComplexity,
        minPassRate,
        maxDuplication
    } = qualityGates;

    if (
        typeof minCoverage !== "number" ||
        minCoverage < 0 ||
        minCoverage > 100 ||
        typeof maxComplexity !== "number" ||
        maxComplexity <= 0 ||
        typeof minPassRate !== "number" ||
        minPassRate < 0 ||
        minPassRate > 100 ||
        typeof maxDuplication !== "number" ||
        maxDuplication < 0 ||
        maxDuplication > 100
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---

    const testRuns = [];
    const complexityMap = new Map();
    const duplicationBlocks = [];

    let coverageData = {
        statements: 0,
        branches: 0,
        functions: 0,
        lines: 0
    };

    let lastAnalysis = null;

    // --- STEP 3: RECORD TEST RUN ---

    function recordTestRun(suiteResults) {
        if (
            typeof suiteResults !== "object" ||
            suiteResults === null ||
            typeof suiteResults.suite !== "string" ||
            !Number.isInteger(suiteResults.total) ||
            suiteResults.total < 0 ||
            !Number.isInteger(suiteResults.passed) ||
            suiteResults.passed < 0 ||
            suiteResults.passed >
            suiteResults.total
        ) {
            return "Invalid Input";
        }

        const failed =
            suiteResults.total -
            suiteResults.passed;

        testRuns.push({
            suite: suiteResults.suite,
            total: suiteResults.total,
            passed: suiteResults.passed,
            failed
        });

        return {
            recorded: true,
            suite: suiteResults.suite
        };
    }

    // --- STEP 4: RECORD COVERAGE ---

    function recordCoverage(data) {
        if (
            typeof data !== "object" ||
            data === null
        ) {
            return "Invalid Input";
        }

        const keys = [
            "statements",
            "branches",
            "functions",
            "lines"
        ];

        for (const key of keys) {
            if (
                typeof data[key] !== "number" ||
                data[key] < 0 ||
                data[key] > 100
            ) {
                return "Invalid Input";
            }
        }

        coverageData = {
            ...data
        };

        return {
            recorded: true,
            coverage: { ...coverageData }
        };
    }

    // --- STEP 5: RECORD COMPLEXITY ---

    function recordComplexity(
        fnName,
        complexity
    ) {
        if (
            typeof fnName !== "string" ||
            fnName.trim() === "" ||
            typeof complexity !== "number" ||
            !Number.isFinite(complexity) ||
            complexity < 1
        ) {
            return "Invalid Input";
        }

        complexityMap.set(
            fnName,
            complexity
        );

        return {
            recorded: true,
            fn: fnName,
            complexity
        };
    }

    // --- STEP 6: RECORD DUPLICATION ---

    function recordDuplication(blocks) {
        if (!Array.isArray(blocks)) {
            return "Invalid Input";
        }

        for (const block of blocks) {
            if (
                typeof block !== "object" ||
                block === null ||
                typeof block.block !== "string" ||
                typeof block.lines !== "number" ||
                block.lines <= 0 ||
                !Number.isInteger(
                    block.occurrences
                ) ||
                block.occurrences < 2
            ) {
                return "Invalid Input";
            }
        }

        duplicationBlocks.push(
            ...blocks.map(block => ({
                ...block
            }))
        );

        return {
            recorded: true,
            blocks: blocks.length
        };
    }

    // --- STEP 7: CALCULATE TEST PASS RATE ---

    function getTestMetrics() {
        const totalTests =
            testRuns.reduce(
                (sum, run) =>
                    sum + run.total,
                0
            );

        const passedTests =
            testRuns.reduce(
                (sum, run) =>
                    sum + run.passed,
                0
            );

        const passRate =
            totalTests === 0
                ? 0
                : passedTests /
                totalTests *
                100;

        return {
            totalTests,
            passedTests,
            passRate: Number(
                passRate.toFixed(2)
            )
        };
    }

    // --- STEP 8: CALCULATE DUPLICATION ---

    function getDuplication() {
        if (duplicationBlocks.length === 0) {
            return 0;
        }

        const duplicatedLines =
            duplicationBlocks.reduce(
                (sum, block) =>
                    sum +
                    block.lines *
                    block.occurrences,
                0
            );

        const totalLines =
            duplicationBlocks.reduce(
                (sum, block) =>
                    sum +
                    block.lines *
                    block.occurrences *
                    20,
                0
            );

        if (totalLines === 0) {
            return 0;
        }

        return Number(
            (
                duplicatedLines /
                totalLines *
                100
            ).toFixed(2)
        );
    }

    // --- STEP 9: CHECK QUALITY GATES ---

    function checkGates() {
        const testMetrics =
            getTestMetrics();

        const coverageAverage =
            coverageData.statements;

        const complexityViolations = [];

        for (
            const [fn, complexity]
            of complexityMap
        ) {
            if (
                complexity >
                maxComplexity
            ) {
                complexityViolations.push({
                    fn,
                    complexity,
                    max: maxComplexity
                });
            }
        }

        const duplication =
            getDuplication();

        const failures = [];
        const warnings = [];

        if (
            coverageAverage <
            minCoverage
        ) {
            failures.push("coverage");
        }

        if (
            complexityViolations.length > 0
        ) {
            failures.push("complexity");
        }

        if (
            testMetrics.passRate <
            minPassRate
        ) {
            failures.push("passRate");
        }

        if (
            duplication >
            maxDuplication
        ) {
            failures.push("duplication");
        }

        if (failures.length > 0) {
            warnings.push(
                "One or more quality gates failed"
            );
        }

        return {
            allPassed:
                failures.length === 0,
            failures,
            warnings
        };
    }

    // --- STEP 10: RUN FULL QUALITY ANALYSIS ---

    function analyze() {
        const testMetrics =
            getTestMetrics();

        const avgComplexity =
            complexityMap.size === 0
                ? 0
                : [...complexityMap.values()]
                    .reduce(
                        (sum, value) =>
                            sum + value,
                        0
                    ) /
                complexityMap.size;

        const complexityViolations =
            [...complexityMap.entries()]
                .filter(
                    ([, complexity]) =>
                        complexity >
                        maxComplexity
                )
                .map(
                    ([fn, complexity]) => ({
                        fn,
                        complexity,
                        max: maxComplexity
                    })
                );

        const duplication =
            getDuplication();

        const gates = {
            coverage: {
                passed:
                    coverageData.statements >=
                    minCoverage,
                actual:
                    coverageData.statements,
                threshold:
                    minCoverage
            },

            complexity: {
                passed:
                    complexityViolations.length === 0,
                violations:
                    complexityViolations
            },

            passRate: {
                passed:
                    testMetrics.passRate >=
                    minPassRate,
                actual:
                    testMetrics.passRate,
                threshold:
                    minPassRate
            },

            duplication: {
                passed:
                    duplication <=
                    maxDuplication,
                actual:
                    duplication,
                threshold:
                    maxDuplication
            }
        };

        const passed =
            Object.values(gates).every(
                gate => gate.passed
            );

        const recommendations = [];

        for (const violation of complexityViolations) {
            recommendations.push(
                `Refactor ${violation.fn} — complexity ${violation.complexity} exceeds limit of ${maxComplexity}`
            );
        }

        if (
            !gates.coverage.passed
        ) {
            recommendations.push(
                `Increase coverage to at least ${minCoverage}%`
            );
        }

        if (
            !gates.passRate.passed
        ) {
            recommendations.push(
                `Improve test pass rate to at least ${minPassRate}%`
            );
        }

        if (
            !gates.duplication.passed
        ) {
            recommendations.push(
                "Reduce duplicated code"
            );
        }

        lastAnalysis = {
            passed: failOnGate
                ? passed
                : true,
            gates,
            metrics: {
                totalTests:
                    testMetrics.totalTests,
                passed:
                    testMetrics.passedTests,
                coverage:
                    coverageData.statements,
                avgComplexity:
                    Number(
                        avgComplexity.toFixed(2)
                    ),
                duplication
            },
            recommendations
        };

        return lastAnalysis;
    }

    // --- STEP 11: GENERATE QUALITY BADGE ---

    function generateBadge() {
        const analysis =
            lastAnalysis || analyze();

        const failed =
            analysis.gates
                ? Object.values(
                    analysis.gates
                ).filter(
                    gate => !gate.passed
                ).length
                : 0;

        if (failed === 0) {
            return "A";
        }

        if (failed === 1) {
            return "B";
        }

        if (failed === 2) {
            return "C";
        }

        if (failed === 3) {
            return "D";
        }

        return "F";
    }

    // --- STEP 12: GET COMPLETE REPORT ---

    function getReport() {
        const analysis =
            lastAnalysis || analyze();

        const metrics =
            analysis.metrics;

        const gateValues =
            Object.values(
                analysis.gates
            );

        return {
            projectName,
            totalTests:
                metrics.totalTests,
            passRate:
                getTestMetrics()
                    .passRate
                    .toFixed(2) + "%",
            coverage:
                metrics.coverage,
            avgComplexity:
                metrics.avgComplexity,
            duplication:
                metrics.duplication + "%",
            badge:
                generateBadge(),
            gatesPassed:
                gateValues.filter(
                    gate => gate.passed
                ).length,
            gatesFailed:
                gateValues.filter(
                    gate => !gate.passed
                ).length
        };
    }

    // --- STEP 13: RETURN PUBLIC API ---

    return {
        recordTestRun,
        recordCoverage,
        recordComplexity,
        recordDuplication,
        analyze,
        checkGates,
        generateBadge,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const analyzer = createCodeQualityAnalyzer({
    projectName: "ShopApp",

    qualityGates: {
        minCoverage: 80,
        maxComplexity: 10,
        minPassRate: 95,
        maxDuplication: 5
    },

    failOnGate: true
});

console.log(
    analyzer.recordTestRun({
        suite: "UserService",
        total: 20,
        passed: 19,
        failed: 1
    })
);

console.log(
    analyzer.recordTestRun({
        suite: "OrderService",
        total: 15,
        passed: 15,
        failed: 0
    })
);

console.log(
    analyzer.recordCoverage({
        statements: 87,
        branches: 82,
        functions: 91,
        lines: 88
    })
);

console.log(
    analyzer.recordComplexity(
        "processOrder",
        8
    )
);

console.log(
    analyzer.recordComplexity(
        "validateUser",
        12
    )
);

console.log(
    analyzer.recordDuplication([
        {
            block: "validation logic",
            lines: 15,
            occurrences: 3
        }
    ])
);

console.log(analyzer.analyze());
console.log(analyzer.generateBadge());
console.log(analyzer.getReport());