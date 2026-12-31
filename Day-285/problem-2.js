// PROBLEM–02: buildMockIntegrationSystem()

// Logic: Manages real services, mocks, spies, dependency isolation, interaction tracking, and integration test execution.

function buildMockIntegrationSystem(config) {
    
    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        systemName,
        services,
        isolationLevel
    } = config;

    if (
        typeof systemName !== "string" ||
        systemName.trim() === "" ||
        !Array.isArray(services) ||
        services.length === 0 ||
        services.some(
            service =>
                typeof service !== "string" ||
                service.trim() === ""
        ) ||
        !["unit", "integration", "e2e"].includes(
            isolationLevel
        )
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---

    const implementations = new Map();
    const mocks = new Map();
    const spies = new Map();
    const tests = [];
    const interactions = [];

    // --- STEP 3: SETUP SERVICE ---

    function setupService(name, implementation) {
        if (
            !services.includes(name) ||
            typeof implementation !== "object" ||
            implementation === null
        ) {
            return "Invalid Input";
        }

        implementations.set(
            name,
            implementation
        );

        return {
            service: name,
            registered: true
        };
    }

    // --- STEP 4: MOCK SERVICE ---

    function mockService(name, mockImpl) {
        if (
            !services.includes(name) ||
            typeof mockImpl !== "object" ||
            mockImpl === null
        ) {
            return "Invalid Input";
        }

        mocks.set(name, mockImpl);

        return {
            service: name,
            mocked: true
        };
    }

    // --- STEP 5: CREATE SPY FOR SERVICE METHOD ---

    function spyService(name, method) {
        if (
            !services.includes(name) ||
            typeof method !== "string"
        ) {
            return "Invalid Input";
        }

        const service = implementations.get(name);

        if (
            !service ||
            typeof service[method] !== "function"
        ) {
            return "Invalid Input";
        }

        if (!spies.has(name)) {
            spies.set(name, new Set());
        }

        const original = service[method];
        const calls = [];

        service[method] = function (...args) {
            calls.push([...args]);

            interactions.push({
                service: name,
                method,
                args
            });

            return original.apply(this, args);
        };

        spies.get(name).add(method);

        return {
            service: name,
            method,
            spied: true
        };
    }

    // --- STEP 6: BUILD DEPENDENCY CONTAINER ---

    function buildDependencies() {
        const container = {};

        for (const serviceName of services) {
            if (
                isolationLevel === "unit"
            ) {
                container[serviceName] =
                    mocks.get(serviceName) ||
                    createAutoMock(serviceName);
            } else if (
                isolationLevel === "integration"
            ) {
                container[serviceName] =
                    mocks.get(serviceName) ||
                    implementations.get(serviceName) ||
                    createAutoMock(serviceName);
            } else {
                container[serviceName] =
                    implementations.get(serviceName) ||
                    mocks.get(serviceName) ||
                    createAutoMock(serviceName);
            }
        }

        return container;
    }

    // --- STEP 7: CREATE FALLBACK MOCK ---

    function createAutoMock(serviceName) {
        return new Proxy(
            {},
            {
                get() {
                    return function () {
                        interactions.push({
                            service: serviceName,
                            method: "autoMock",
                            args: []
                        });

                        return undefined;
                    };
                }
            }
        );
    }

    // --- STEP 8: RUN INTEGRATION TEST ---

    function runTest(testName, testFn) {
        if (
            typeof testName !== "string" ||
            testName.trim() === "" ||
            typeof testFn !== "function"
        ) {
            return "Invalid Input";
        }

        const dependencies = buildDependencies();

        let passed = false;

        try {
            passed = testFn(dependencies) === true;
        } catch {
            passed = false;
        }

        const mocksUsed = [];

        for (const serviceName of services) {
            if (mocks.has(serviceName)) {
                mocksUsed.push(serviceName);
            }
        }

        const spiesUsed = [];

        for (const [serviceName, methods] of spies) {
            for (const method of methods) {
                spiesUsed.push(
                    `${serviceName}.${method}`
                );
            }
        }

        const result = {
            passed,
            testName,
            isolationLevel,
            mocksUsed,
            spiesUsed
        };

        tests.push(result);

        return result;
    }

    // --- STEP 9: VERIFY SERVICE INTERACTION ---

    function verifyInteractions(
        service1,
        service2,
        expectedCalls
    ) {
        if (
            !services.includes(service1) ||
            !services.includes(service2) ||
            !Number.isInteger(expectedCalls) ||
            expectedCalls < 0
        ) {
            return "Invalid Input";
        }

        const actual = interactions.filter(
            interaction =>
                interaction.service === service2
        ).length;

        return {
            verified: actual === expectedCalls,
            interactions: actual,
            expected: expectedCalls,
            actual
        };
    }

    // --- STEP 10: BUILD CALL GRAPH ---

    function getCallGraph() {
        const nodes = [...services];

        const edges = [];

        for (let i = 0; i < interactions.length; i++) {
            const current = interactions[i];

            if (i > 0) {
                const previous = interactions[i - 1];

                if (
                    previous.service !==
                    current.service
                ) {
                    edges.push({
                        from: previous.service,
                        to: current.service
                    });
                }
            }
        }

        return {
            nodes,
            edges
        };
    }

    // --- STEP 11: GENERATE REPORT ---

    function getReport() {
        const passed = tests.filter(
            test => test.passed
        ).length;

        return {
            systemName,
            isolationLevel,
            services: services.length,
            mocked: mocks.size,
            spied: [...spies.values()].reduce(
                (total, set) => total + set.size,
                0
            ),
            tests: tests.length,
            passRate:
                tests.length === 0
                    ? "0.00%"
                    : `${(
                        passed /
                        tests.length *
                        100
                    ).toFixed(2)}%`
        };
    }

    // --- STEP 12: RETURN PUBLIC API ---

    return {
        setupService,
        mockService,
        spyService,
        runTest,
        verifyInteractions,
        getCallGraph,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const system = buildMockIntegrationSystem({
    systemName: "OrderSystem",
    services: [
        "UserService",
        "OrderService",
        "PaymentService"
    ],
    isolationLevel: "integration"
});

system.setupService(
    "UserService",
    {
        findById: id => ({
            id,
            name: "Rahim"
        })
    }
);

system.setupService(
    "OrderService",
    {
        create: data => ({
            orderId: 101,
            ...data
        })
    }
);

system.mockService(
    "PaymentService",
    {
        charge: () => ({
            success: true,
            txId: "TX001"
        })
    }
);

system.spyService(
    "OrderService",
    "create"
);

console.log(
    system.runTest(
        "order creation flow",
        ({
            UserService,
            OrderService,
            PaymentService
        }) => {
            const user =
                UserService.findById(1);

            const order =
                OrderService.create({
                    userId: user.id,
                    total: 500
                });

            const payment =
                PaymentService.charge(
                    order.total
                );

            return payment.success;
        }
    )
);

console.log(
    system.verifyInteractions(
        "OrderService",
        "PaymentService",
        1
    )
);

console.log(system.getCallGraph());
console.log(system.getReport());