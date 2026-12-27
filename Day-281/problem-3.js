// PROBLEM–03: createSpyEngine()

// Logic: This function creates a spy engine that wraps functions or object methods and records calls, arguments, return values, errors, timestamps, and call order while optionally allowing the original function to run.

function createSpyEngine(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    if (
        !config ||
        typeof config !== "object" ||
        Array.isArray(config) ||
        typeof config.passThrough !== "boolean" ||
        typeof config.trackArgs !== "boolean" ||
        typeof config.trackReturns !== "boolean"
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---
    const spies = new Map();
    let globalCallIndex = 0;

    // --- STEP 3: CREATE DEEP ARGUMENT COMPARISON ---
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

    // --- STEP 4: CREATE SPY WRAPPER ---
    const createWrapper = (
        originalFn,
        spyName,
        context
    ) => {
        const state = {
            name: spyName,
            calls: [],
            originalFn
        };

        const wrapper = function (...args) {
            const callIndex = ++globalCallIndex;

            const record = {
                args: config.trackArgs
                    ? [...args]
                    : [],
                returnValue: undefined,
                timestamp: Date.now(),
                callIndex,
                error: undefined
            };

            try {
                if (config.passThrough) {
                    record.returnValue =
                        originalFn.apply(
                            context ?? this,
                            args
                        );
                }

                state.calls.push(record);

                return record.returnValue;
            } catch (error) {
                record.error = error;

                state.calls.push(record);

                throw error;
            }
        };

        Object.defineProperty(wrapper, "__spyState", {
            value: state,
            enumerable: false
        });

        spies.set(spyName, {
            state,
            wrapper,
            originalFn,
            context
        });

        return wrapper;
    };

    // --- STEP 5: DEFINE spy METHOD ---
    // Wrap an object's method and replace the original method.
    const spy = (obj, methodName) => {
        if (
            !obj ||
            typeof obj !== "object" ||
            typeof methodName !== "string" ||
            typeof obj[methodName] !== "function"
        ) {
            return "Invalid Input";
        }

        const wrapper = createWrapper(
            obj[methodName],
            methodName,
            obj
        );

        obj[methodName] = wrapper;

        return wrapper;
    };

    // --- STEP 6: DEFINE spyOn METHOD ---
    // Wrap a standalone function without modifying an object.
    const spyOn = (fn, name) => {
        if (
            typeof fn !== "function" ||
            typeof name !== "string" ||
            name.trim() === ""
        ) {
            return "Invalid Input";
        }

        return createWrapper(fn, name, null);
    };

    // --- STEP 7: DEFINE getCalls METHOD ---
    // Return all recorded calls for a specific spy.
    const getCalls = (spyName) => {
        const record = spies.get(spyName);

        if (!record) {
            return "Invalid Input";
        }

        return record.state.calls.map((call) => ({
            args: [...call.args],
            returnValue: config.trackReturns
                ? call.returnValue
                : undefined,
            timestamp: call.timestamp,
            callIndex: call.callIndex
        }));
    };

    // --- STEP 8: DEFINE getCall METHOD ---
    const getCall = (spyName, index) => {
        const calls = getCalls(spyName);

        if (
            calls === "Invalid Input" ||
            !Number.isInteger(index) ||
            index < 0 ||
            index >= calls.length
        ) {
            return "Invalid Input";
        }

        return calls[index];
    };

    // --- STEP 9: DEFINE firstCall AND lastCall ---
    const firstCall = (spyName) => {
        const calls = getCalls(spyName);

        if (
            calls === "Invalid Input" ||
            calls.length === 0
        ) {
            return undefined;
        }

        return calls[0];
    };

    const lastCall = (spyName) => {
        const calls = getCalls(spyName);

        if (
            calls === "Invalid Input" ||
            calls.length === 0
        ) {
            return undefined;
        }

        return calls[calls.length - 1];
    };

    // --- STEP 10: DEFINE calledWith METHOD ---
    // Check whether at least one call contains the expected arguments.
    const calledWith = (spyName, ...expectedArgs) => {
        const calls = getCalls(spyName);

        if (calls === "Invalid Input") {
            return false;
        }

        return calls.some(
            (call) =>
                call.args.length === expectedArgs.length &&
                call.args.every((arg, index) =>
                    deepEqual(arg, expectedArgs[index])
                )
        );
    };

    // --- STEP 11: DEFINE alwaysCalledWith METHOD ---
    // Return true only when every recorded call matches the expected args.
    const alwaysCalledWith = (
        spyName,
        ...expectedArgs
    ) => {
        const calls = getCalls(spyName);

        if (
            calls === "Invalid Input" ||
            calls.length === 0
        ) {
            return false;
        }

        return calls.every(
            (call) =>
                call.args.length === expectedArgs.length &&
                call.args.every((arg, index) =>
                    deepEqual(arg, expectedArgs[index])
                )
        );
    };

    // --- STEP 12: DEFINE returnValues METHOD ---
    // Return all successfully returned values.
    const returnValues = (spyName) => {
        const record = spies.get(spyName);

        if (!record) {
            return "Invalid Input";
        }

        return record.state.calls.map(
            (call) => call.returnValue
        );
    };

    // --- STEP 13: DEFINE throwValues METHOD ---
    // Return all errors thrown by the original functions.
    const throwValues = (spyName) => {
        const record = spies.get(spyName);

        if (!record) {
            return "Invalid Input";
        }

        return record.state.calls
            .filter((call) => call.error)
            .map((call) => call.error);
    };

    // --- STEP 14: DEFINE reset METHOD ---
    // Clear all recorded calls for a spy.
    const reset = (spyName) => {
        const record = spies.get(spyName);

        if (!record) {
            return "Invalid Input";
        }

        record.state.calls.length = 0;

        return true;
    };

    // --- STEP 15: DEFINE getReport METHOD ---
    const getReport = () => {
        let totalCalls = 0;

        spies.forEach((record) => {
            totalCalls += record.state.calls.length;
        });

        return {
            totalSpies: spies.size,
            totalCalls,
            passThrough: config.passThrough,
            avgCallsPerSpy:
                spies.size === 0
                    ? 0
                    : totalCalls / spies.size
        };
    };

    // --- STEP 16: RETURN SPY ENGINE API ---
    return {
        spy,
        spyOn,
        getCalls,
        getCall,
        firstCall,
        lastCall,
        calledWith,
        alwaysCalledWith,
        returnValues,
        throwValues,
        reset,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const engine = createSpyEngine({
    passThrough: true,
    trackArgs: true,
    trackReturns: true
});

const mathObj = {
    add: (a, b) => a + b,
    multiply: (a, b) => a * b
};

engine.spy(mathObj, "add");
engine.spy(mathObj, "multiply");

console.log(mathObj.add(2, 3));
console.log(mathObj.add(10, 20));
console.log(mathObj.multiply(4, 5));

console.log(
    engine.getCalls("add")
);

console.log(
    engine.firstCall("add")
);

console.log(
    engine.lastCall("add")
);

console.log(
    engine.calledWith("add", 2, 3)
);

console.log(
    engine.alwaysCalledWith("add", 2, 3)
);

console.log(
    engine.returnValues("add")
);

console.log(
    engine.throwValues("add")
);

console.log(
    engine.getReport()
);