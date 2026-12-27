// PROBLEM–04: createDependencyIsolator()

// Logic: This function creates a dependency-isolation engine that registers real dependencies, replaces them with mocks or stubs, spies on methods, injects the active dependency map into target functions, and restores original implementations when testing is complete.

function createDependencyIsolator(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    if (
        !config ||
        typeof config !== "object" ||
        Array.isArray(config) ||
        typeof config.moduleName !== "string" ||
        config.moduleName.trim() === "" ||
        !Array.isArray(config.dependencies) ||
        !config.dependencies.every(
            (name) =>
                typeof name === "string" &&
                name.trim() !== ""
        ) ||
        !["full", "partial"].includes(
            config.isolationLevel
        )
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE DEPENDENCY STATE ---
    const dependencyMap = new Map();

    config.dependencies.forEach((name) => {
        dependencyMap.set(name, {
            name,
            real: null,
            current: null,
            mode: "registered",
            callCount: 0,
            methods: new Map()
        });
    });

    // --- STEP 3: CREATE DEEP CLONE HELPER ---
    // Create a shallow structural clone for dependency objects.
    const cloneDependency = (value) => {
        if (
            !value ||
            typeof value !== "object"
        ) {
            return value;
        }

        return {
            ...value
        };
    };

    // --- STEP 4: DEFINE register METHOD ---
    // Register the real implementation of a dependency.
    const register = (
        depName,
        realImplementation
    ) => {
        const record = dependencyMap.get(depName);

        if (
            !record ||
            !realImplementation ||
            typeof realImplementation !== "object"
        ) {
            return "Invalid Input";
        }

        record.real =
            cloneDependency(realImplementation);

        record.current = record.real;
        record.mode = "registered";

        return record.current;
    };

    // --- STEP 5: DEFINE mock METHOD ---
    // Replace the complete dependency with a mock implementation.
    const mock = (
        depName,
        mockImplementation
    ) => {
        const record = dependencyMap.get(depName);

        if (
            !record ||
            !mockImplementation ||
            typeof mockImplementation !== "object"
        ) {
            return "Invalid Input";
        }

        record.current =
            cloneDependency(mockImplementation);

        record.mode = "mock";

        return record.current;
    };

    // --- STEP 6: DEFINE stub METHOD ---
    // Replace one specific method with a controlled behavior.
    const stub = (
        depName,
        methodName,
        behavior
    ) => {
        const record = dependencyMap.get(depName);

        if (
            !record ||
            typeof methodName !== "string" ||
            !behavior ||
            typeof behavior !== "object"
        ) {
            return "Invalid Input";
        }

        if (
            !record.current ||
            typeof record.current[methodName] !== "function"
        ) {
            return "Invalid Input";
        }

        const original =
            record.current[methodName];

        let stubFn;

        if (
            Object.prototype.hasOwnProperty.call(
                behavior,
                "returns"
            )
        ) {
            stubFn = (...args) => {
                record.callCount++;
                return behavior.returns;
            };
        } else if (
            Object.prototype.hasOwnProperty.call(
                behavior,
                "throws"
            )
        ) {
            stubFn = (...args) => {
                record.callCount++;
                throw behavior.throws;
            };
        } else if (
            Object.prototype.hasOwnProperty.call(
                behavior,
                "resolves"
            )
        ) {
            stubFn = (...args) => {
                record.callCount++;
                return Promise.resolve(
                    behavior.resolves
                );
            };
        } else if (
            Object.prototype.hasOwnProperty.call(
                behavior,
                "rejects"
            )
        ) {
            stubFn = (...args) => {
                record.callCount++;
                return Promise.reject(
                    behavior.rejects
                );
            };
        } else {
            return "Invalid Input";
        }

        record.current[methodName] = stubFn;

        record.methods.set(methodName, {
            original,
            mode: "stub",
            calls: 0
        });

        record.mode = "stub";

        return stubFn;
    };

    // --- STEP 7: DEFINE spy METHOD ---
    // Wrap one dependency method while keeping its real behavior.
    const spy = (
        depName,
        methodName
    ) => {
        const record = dependencyMap.get(depName);

        if (
            !record ||
            !record.current ||
            typeof record.current[methodName] !== "function"
        ) {
            return "Invalid Input";
        }

        const original =
            record.current[methodName];

        const methodState = {
            original,
            mode: "spy",
            calls: 0
        };

        const spyFn = function (...args) {
            methodState.calls++;

            return original.apply(
                this,
                args
            );
        };

        record.current[methodName] = spyFn;

        record.methods.set(
            methodName,
            methodState
        );

        record.mode = "spy";

        return spyFn;
    };

    // --- STEP 8: DEFINE inject METHOD ---
    // Return a wrapper around the target function that receives the currently active dependency map as its first argument.
    const inject = (targetFn) => {
        if (typeof targetFn !== "function") {
            return "Invalid Input";
        }

        return function (...args) {
            const injectedDependencies = {};

            dependencyMap.forEach(
                (record, name) => {
                    injectedDependencies[name] =
                        record.current;
                }
            );

            return targetFn(
                injectedDependencies,
                ...args
            );
        };
    };

    // --- STEP 9: DEFINE restore METHOD ---
    // Restore one dependency to its original implementation.
    const restore = (depName) => {
        const record = dependencyMap.get(depName);

        if (!record) {
            return "Invalid Input";
        }

        if (record.real) {
            record.current =
                cloneDependency(record.real);

            record.mode = "restored";
        }

        record.methods.clear();
        record.callCount = 0;

        return true;
    };

    // --- STEP 10: DEFINE restoreAll METHOD ---
    // Restore every registered dependency.
    const restoreAll = () => {
        dependencyMap.forEach((record) => {
            if (record.real) {
                record.current =
                    cloneDependency(record.real);

                record.mode = "restored";
            }

            record.methods.clear();
            record.callCount = 0;
        });

        return true;
    };

    // --- STEP 11: DEFINE getInjectedDeps METHOD ---
    // Return the currently active dependency implementations.
    const getInjectedDeps = () => {
        const result = {};

        dependencyMap.forEach(
            (record, name) => {
                result[name] = record.current;
            }
        );

        return result;
    };

    // --- STEP 12: DEFINE verifyAllCalled METHOD ---
    // A mocked dependency is considered called when its call counter or one of its tracked method counters is greater than zero.
    const verifyAllCalled = () => {
        const uncalled = [];
        let calledCount = 0;

        dependencyMap.forEach(
            (record, name) => {
                let hasBeenCalled =
                    record.callCount > 0;

                record.methods.forEach(
                    (methodState) => {
                        if (methodState.calls > 0) {
                            hasBeenCalled = true;
                        }
                    }
                );

                if (
                    record.mode === "mock" ||
                    record.mode === "stub" ||
                    record.mode === "spy"
                ) {
                    if (hasBeenCalled) {
                        calledCount++;
                    } else {
                        uncalled.push(name);
                    }
                }
            }
        );

        return {
            allCalled: uncalled.length === 0,
            uncalled,
            calledCount
        };
    };

    // --- STEP 13: DEFINE getReport METHOD ---
    const getReport = () => {
        let mocked = 0;
        let stubbed = 0;
        let spied = 0;
        let restored = 0;

        dependencyMap.forEach((record) => {
            if (record.mode === "mock") {
                mocked++;
            }

            if (record.mode === "stub") {
                stubbed++;
            }

            if (record.mode === "spy") {
                spied++;
            }

            if (record.mode === "restored") {
                restored++;
            }
        });

        return {
            module: config.moduleName,
            totalDeps: dependencyMap.size,
            mocked,
            stubbed,
            spied,
            restored
        };
    };

    // --- STEP 14: RETURN DEPENDENCY ISOLATION API ---
    return {
        register,
        mock,
        stub,
        spy,
        inject,
        restore,
        restoreAll,
        getInjectedDeps,
        verifyAllCalled,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const isolator = createDependencyIsolator({
    moduleName: "OrderService",
    dependencies: [
        "UserRepo",
        "PaymentGateway",
        "EmailService"
    ],
    isolationLevel: "full"
});

isolator.register(
    "UserRepo",
    {
        findById: (id) => ({
            id,
            name: "Real User"
        })
    }
);

isolator.register(
    "PaymentGateway",
    {
        charge: (amount) => ({
            success: true,
            txId: "TX123"
        })
    }
);

isolator.register(
    "EmailService",
    {
        send: (email) => ({
            sent: true,
            email
        })
    }
);

isolator.mock(
    "UserRepo",
    {
        findById: (id) => ({
            id,
            name: "Mock User"
        })
    }
);

isolator.stub(
    "PaymentGateway",
    "charge",
    {
        returns: {
            success: true,
            txId: "MOCK_TX"
        }
    }
);

isolator.spy(
    "EmailService",
    "send"
);

const injected =
    isolator.getInjectedDeps();

console.log(
    injected.UserRepo.findById(1)
);

console.log(
    injected.PaymentGateway.charge(100)
);

console.log(
    isolator.verifyAllCalled()
);

isolator.restoreAll();

console.log(
    isolator.getReport()
);