// PROBLEM–02: createStubEngine()

// Logic: This function creates a stub engine for replacing module methods with controlled behaviors such as returns, throws, resolves, rejects, callbacks, and conditional argument-based behavior.

function createStubEngine(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    if (
        !config ||
        typeof config !== "object" ||
        Array.isArray(config) ||
        typeof config.moduleName !== "string" ||
        config.moduleName.trim() === "" ||
        typeof config.strict !== "boolean"
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---
    const stubs = new Map();
    let globalCallOrder = 0;

    // --- STEP 3: CREATE BEHAVIOR VALIDATOR ---
    // A behavior must contain exactly one supported behavior type.
    const getBehaviorType = (behavior) => {
        if (
            !behavior ||
            typeof behavior !== "object" ||
            Array.isArray(behavior)
        ) {
            return null;
        }

        const keys = [
            "returns",
            "throws",
            "resolves",
            "rejects",
            "callsArg"
        ];

        const activeKeys = keys.filter(
            (key) =>
                Object.prototype.hasOwnProperty.call(
                    behavior,
                    key
                )
        );

        if (activeKeys.length !== 1) {
            return null;
        }

        return activeKeys[0];
    };

    // --- STEP 4: CREATE ARGUMENT COMPARISON HELPER ---
    const deepEqual = (a, b) => {
        if (Object.is(a, b)) {
            return true;
        }

        if (
            a === null ||
            b === null ||
            typeof a !== "object" ||
            typeof b !== "object"
        ) {
            return false;
        }

        if (Array.isArray(a) !== Array.isArray(b)) {
            return false;
        }

        if (Array.isArray(a)) {
            return (
                a.length === b.length &&
                a.every((value, index) =>
                    deepEqual(value, b[index])
                )
            );
        }

        const keysA = Object.keys(a);
        const keysB = Object.keys(b);

        return (
            keysA.length === keysB.length &&
            keysA.every(
                (key) =>
                    Object.prototype.hasOwnProperty.call(b, key) &&
                    deepEqual(a[key], b[key])
            )
        );
    };

    // --- STEP 5: CREATE STUB EXECUTION FUNCTION ---
    // Execute a configured behavior against the provided arguments.
    const executeBehavior = (behavior, args) => {
        const type = getBehaviorType(behavior);

        if (!type) {
            throw new Error("Invalid stub behavior");
        }

        if (type === "returns") {
            return behavior.returns;
        }

        if (type === "throws") {
            throw behavior.throws;
        }

        if (type === "resolves") {
            return Promise.resolve(behavior.resolves);
        }

        if (type === "rejects") {
            return Promise.reject(behavior.rejects);
        }

        if (type === "callsArg") {
            const callbackIndex = behavior.callsArg;

            if (
                !Number.isInteger(callbackIndex) ||
                callbackIndex < 0 ||
                typeof args[callbackIndex] !== "function"
            ) {
                throw new Error("Invalid callback argument");
            }

            const callbackValue =
                behavior.value;

            args[callbackIndex](callbackValue);

            return callbackValue;
        }
    };

    // --- STEP 6: DEFINE stub METHOD ---
    // Create a standalone stub function for a module method.
    const stub = (methodName, behavior) => {
        if (
            typeof methodName !== "string" ||
            methodName.trim() === "" ||
            !getBehaviorType(behavior)
        ) {
            return "Invalid Input";
        }

        const state = {
            name: methodName,
            behavior,
            callCount: 0,
            lastArgs: [],
            calls: [],
            restored: false,
            conditional: []
        };

        const stubFn = function (...args) {

            // Check conditional behaviors first.
            const conditionalMatch =
                state.conditional.find((item) =>
                    item.args.length === args.length &&
                    item.args.every((value, index) =>
                        deepEqual(value, args[index])
                    )
                );

            const selectedBehavior =
                conditionalMatch?.behavior ||
                state.behavior;

            state.callCount++;
            state.lastArgs = [...args];

            const callRecord = {
                order: ++globalCallOrder,
                args: [...args]
            };

            state.calls.push(callRecord);

            return executeBehavior(
                selectedBehavior,
                args
            );
        };

        Object.defineProperty(stubFn, "__stubState", {
            value: state,
            enumerable: false
        });

        stubs.set(methodName, {
            state,
            fn: stubFn,
            original: null,
            object: null
        });

        return stubFn;
    };

    // --- STEP 7: DEFINE stubMethod METHOD ---
    // Replace an object's original method with a generated stub.
    const stubMethod = (
        obj,
        methodName,
        behavior
    ) => {
        if (
            !obj ||
            typeof obj !== "object" ||
            typeof methodName !== "string" ||
            typeof obj[methodName] !== "function" ||
            !getBehaviorType(behavior)
        ) {
            return "Invalid Input";
        }

        const stubFn = stub(methodName, behavior);

        if (stubFn === "Invalid Input") {
            return "Invalid Input";
        }

        const record = stubs.get(methodName);

        record.original = obj[methodName];
        record.object = obj;

        obj[methodName] = stubFn;

        return stubFn;
    };

    // --- STEP 8: DEFINE restore METHOD ---
    // Restore the original implementation of a stubbed object method.
    const restore = (methodName) => {
        if (typeof methodName !== "string") {
            return "Invalid Input";
        }

        const record = stubs.get(methodName);

        if (!record) {
            return false;
        }

        if (
            record.object &&
            record.original
        ) {
            record.object[methodName] =
                record.original;
        }

        record.state.restored = true;

        return true;
    };

    // --- STEP 9: DEFINE restoreAll METHOD ---
    // Restore every object method that was replaced by this engine.
    const restoreAll = () => {
        stubs.forEach((record) => {
            if (
                record.object &&
                record.original
            ) {
                record.object[record.state.name] =
                    record.original;
            }

            record.state.restored = true;
        });

        return true;
    };

    // --- STEP 10: DEFINE withArgs METHOD ---
    // Add a behavior that only applies to a specific argument pattern.
    const withArgs = (
        methodName,
        ...expectedArgs
    ) => {
        const record = stubs.get(methodName);

        if (!record) {
            return "Invalid Input";
        }

        return {
            returns: (value) => {
                record.state.conditional.push({
                    args: expectedArgs,
                    behavior: { returns: value }
                });

                return record.fn;
            },

            throws: (error) => {
                record.state.conditional.push({
                    args: expectedArgs,
                    behavior: { throws: error }
                });

                return record.fn;
            },

            resolves: (value) => {
                record.state.conditional.push({
                    args: expectedArgs,
                    behavior: { resolves: value }
                });

                return record.fn;
            },

            rejects: (error) => {
                record.state.conditional.push({
                    args: expectedArgs,
                    behavior: { rejects: error }
                });

                return record.fn;
            }
        };
    };

    // --- STEP 11: DEFINE callCount METHOD ---
    // Return the number of times a stub was called.
    const callCount = (methodName) => {
        const record = stubs.get(methodName);

        if (!record) {
            return "Invalid Input";
        }

        return record.state.callCount;
    };

    // --- STEP 12: DEFINE calledBefore METHOD ---
    // Compare the first call order of two stubs.
    const calledBefore = (stub1, stub2) => {
        if (
            typeof stub1 !== "function" ||
            typeof stub2 !== "function" ||
            !stub1.__stubState ||
            !stub2.__stubState
        ) {
            return false;
        }

        const first1 = stub1.__stubState.calls[0];
        const first2 = stub2.__stubState.calls[0];

        if (!first1 || !first2) {
            return false;
        }

        return first1.order < first2.order;
    };

    // --- STEP 13: DEFINE calledAfter METHOD ---
    const calledAfter = (stub1, stub2) => {
        if (
            typeof stub1 !== "function" ||
            typeof stub2 !== "function" ||
            !stub1.__stubState ||
            !stub2.__stubState
        ) {
            return false;
        }

        const first1 = stub1.__stubState.calls[0];
        const first2 = stub2.__stubState.calls[0];

        if (!first1 || !first2) {
            return false;
        }

        return first1.order > first2.order;
    };

    // --- STEP 14: DEFINE getStubInfo METHOD ---
    // Return information about a particular stub.
    const getStubInfo = (methodName) => {
        const record = stubs.get(methodName);

        if (!record) {
            return "Invalid Input";
        }

        return {
            name: record.state.name,
            behavior: record.state.behavior,
            callCount: record.state.callCount,
            lastArgs: [...record.state.lastArgs],
            restored: record.state.restored
        };
    };

    // --- STEP 15: DEFINE getReport METHOD ---
    const getReport = () => {
        let activeStubs = 0;
        let restoredStubs = 0;
        let totalCalls = 0;

        stubs.forEach((record) => {
            if (record.state.restored) {
                restoredStubs++;
            } else {
                activeStubs++;
            }

            totalCalls += record.state.callCount;
        });

        return {
            moduleName: config.moduleName,
            totalStubs: stubs.size,
            activeStubs,
            restoredStubs,
            totalCalls
        };
    };

    // --- STEP 16: RETURN STUB ENGINE API ---
    return {
        stub,
        stubMethod,
        restore,
        restoreAll,
        withArgs,
        callCount,
        calledBefore,
        calledAfter,
        getStubInfo,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const engine = createStubEngine({
    moduleName: "DatabaseService",
    strict: true
});

const findUser = engine.stub(
    "findUser",
    {
        returns: {
            id: 1,
            name: "Rahim"
        }
    }
);

const saveUser = engine.stub(
    "saveUser",
    {
        resolves: {
            success: true
        }
    }
);

const deleteUser = engine.stub(
    "deleteUser",
    {
        throws: new Error("DB connection failed")
    }
);

const findById = engine.stub(
    "findById",
    {
        returns: null
    }
);

engine.withArgs(
    "findUser",
    1
).returns({
    id: 1,
    name: "Special User"
});

console.log(
    engine.getStubInfo("findUser")
);

console.log(
    engine.callCount("findUser")
);

engine.restore("findById");

console.log(
    engine.getReport()
);