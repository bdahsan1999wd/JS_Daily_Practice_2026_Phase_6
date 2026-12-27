// PROBLEM–01: createMockEngine()

// Logic: This function creates a mock-function engine that can create controllable mock functions, track calls, arguments, return values, call order, and assertion results.

function createMockEngine(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    // Ensure config is a valid object and both configuration properties have boolean values.
    if (
        !config ||
        typeof config !== "object" ||
        Array.isArray(config) ||
        typeof config.strict !== "boolean" ||
        typeof config.autoReset !== "boolean"
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---
    // Store all created mocks and assertion statistics privately.
    const mocks = new Set();

    let totalCalls = 0;
    let assertions = 0;
    let passed = 0;
    let failed = 0;
    let globalCallOrder = 0;

    // --- STEP 3: CREATE ARGUMENT COMPARISON HELPER ---
    // Compare arguments using deep equality so arrays and objects can also be matched correctly.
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
            if (a.length !== b.length) {
                return false;
            }

            return a.every((value, index) =>
                deepEqual(value, b[index])
            );
        }

        const keysA = Object.keys(a);
        const keysB = Object.keys(b);

        if (keysA.length !== keysB.length) {
            return false;
        }

        return keysA.every(
            (key) =>
                Object.prototype.hasOwnProperty.call(b, key) &&
                deepEqual(a[key], b[key])
        );
    };

    // --- STEP 4: DEFINE createMock METHOD ---
    // Create a callable mock function with private metadata.
    const createMock = (name, returnValue) => {
        if (
            typeof name !== "string" ||
            name.trim() === ""
        ) {
            return "Invalid Input";
        }

        const state = {
            name,
            defaultReturnValue: returnValue,
            defaultImplementation: null,
            onceQueue: [],
            calls: []
        };

        const mockFn = function (...args) {

            // Strict mode does not allow an unexpected call when no behavior has been configured.
            if (
                config.strict &&
                state.calls.length === 0 &&
                state.defaultImplementation === null &&
                state.onceQueue.length === 0 &&
                state.defaultReturnValue === undefined
            ) {
                throw new Error(`Unexpected mock call: ${name}`);
            }

            const callOrder = ++globalCallOrder;

            const behavior = state.onceQueue.length > 0
                ? state.onceQueue.shift()
                : null;

            let returned;

            if (behavior) {
                if (behavior.type === "return") {
                    returned = behavior.value;
                } else if (behavior.type === "implementation") {
                    returned = behavior.fn(...args);
                }
            } else if (state.defaultImplementation) {
                returned = state.defaultImplementation(...args);
            } else {
                returned = state.defaultReturnValue;
            }

            state.calls.push({
                call: state.calls.length + 1,
                args: [...args],
                returned,
                callOrder
            });

            totalCalls++;

            return returned;
        };

        // Attach private state through a Symbol so the public API does not expose ordinary metadata properties.
        Object.defineProperty(mockFn, "__mockState", {
            value: state,
            enumerable: false,
            configurable: false,
            writable: false
        });

        mocks.add(mockFn);

        return mockFn;
    };

    // --- STEP 5: VALIDATE MOCK FUNCTION ---
    // Ensure a value is one of the mocks created by this engine.
    const getMockState = (mockFn) => {
        if (
            typeof mockFn !== "function" ||
            !mocks.has(mockFn)
        ) {
            return null;
        }

        return mockFn.__mockState;
    };

    // --- STEP 6: DEFINE mockReturnValue METHOD ---
    // Change the default value returned by the mock.
    const mockReturnValue = (mockFn, value) => {
        const state = getMockState(mockFn);

        if (!state) {
            return "Invalid Input";
        }

        state.defaultReturnValue = value;
        state.defaultImplementation = null;

        return mockFn;
    };

    // --- STEP 7: DEFINE mockReturnValueOnce METHOD ---
    // Queue a value that will be returned only on the next call.
    const mockReturnValueOnce = (mockFn, value) => {
        const state = getMockState(mockFn);

        if (!state) {
            return "Invalid Input";
        }

        state.onceQueue.push({
            type: "return",
            value
        });

        return mockFn;
    };

    // --- STEP 8: DEFINE mockImplementation METHOD ---
    // Replace the default return behavior with a custom function.
    const mockImplementation = (mockFn, fn) => {
        const state = getMockState(mockFn);

        if (
            !state ||
            typeof fn !== "function"
        ) {
            return "Invalid Input";
        }

        state.defaultImplementation = fn;

        return mockFn;
    };

    // --- STEP 9: DEFINE mockImplementationOnce METHOD ---
    // Queue a custom implementation for one call only.
    const mockImplementationOnce = (mockFn, fn) => {
        const state = getMockState(mockFn);

        if (
            !state ||
            typeof fn !== "function"
        ) {
            return "Invalid Input";
        }

        state.onceQueue.push({
            type: "implementation",
            fn
        });

        return mockFn;
    };

    // --- STEP 10: DEFINE ASYNC MOCK METHODS ---
    // Configure the mock to return resolved or rejected promises.
    const mockResolvedValue = (mockFn, value) => {
        const state = getMockState(mockFn);

        if (!state) {
            return "Invalid Input";
        }

        state.defaultImplementation = () =>
            Promise.resolve(value);

        return mockFn;
    };

    const mockRejectedValue = (mockFn, error) => {
        const state = getMockState(mockFn);

        if (!state) {
            return "Invalid Input";
        }

        state.defaultImplementation = () =>
            Promise.reject(error);

        return mockFn;
    };

    // --- STEP 11: DEFINE assertCalledWith METHOD ---
    // Check whether the mock was called with the expected arguments.
    const assertCalledWith = (mockFn, ...expectedArgs) => {
        const state = getMockState(mockFn);

        if (!state) {
            return "Invalid Input";
        }

        assertions++;

        const callIndex = state.calls.findIndex((call) =>
            call.args.length === expectedArgs.length &&
            call.args.every((arg, index) =>
                deepEqual(arg, expectedArgs[index])
            )
        );

        const passedResult = callIndex !== -1;

        if (passedResult) {
            passed++;
        } else {
            failed++;
        }

        const actual = passedResult
            ? state.calls[callIndex].args
            : state.calls.length > 0
                ? state.calls[state.calls.length - 1].args
                : [];

        const result = {
            passed: passedResult,
            expected: expectedArgs,
            actual,
            callIndex
        };

        if (config.autoReset) {
            state.calls.length = 0;
        }

        return result;
    };

    // --- STEP 12: DEFINE assertCalledTimes METHOD ---
    // Verify the exact number of calls made to a mock.
    const assertCalledTimes = (mockFn, n) => {
        const state = getMockState(mockFn);

        if (
            !state ||
            !Number.isInteger(n) ||
            n < 0
        ) {
            return "Invalid Input";
        }

        assertions++;

        const passedResult = state.calls.length === n;

        if (passedResult) {
            passed++;
        } else {
            failed++;
        }

        const result = {
            passed: passedResult,
            expected: n,
            actual: state.calls.length
        };

        if (config.autoReset) {
            state.calls.length = 0;
        }

        return result;
    };

    // --- STEP 13: DEFINE resetMock METHOD ---
    // Clear all call history without removing the mock itself.
    const resetMock = (mockFn) => {
        const state = getMockState(mockFn);

        if (!state) {
            return "Invalid Input";
        }

        state.calls.length = 0;

        return mockFn;
    };

    // --- STEP 14: DEFINE getCallHistory METHOD ---
    // Return a safe copy of all recorded calls.
    const getCallHistory = (mockFn) => {
        const state = getMockState(mockFn);

        if (!state) {
            return "Invalid Input";
        }

        return state.calls.map((call) => ({
            call: call.call,
            args: [...call.args],
            returned: call.returned
        }));
    };

    // --- STEP 15: DEFINE getReport METHOD ---
    // Return overall mock-engine statistics.
    const getReport = () => {
        return {
            totalMocks: mocks.size,
            totalCalls,
            assertions,
            passed,
            failed
        };
    };

    // --- STEP 16: RETURN MOCK ENGINE API ---
    return {
        createMock,
        mockReturnValue,
        mockReturnValueOnce,
        mockImplementation,
        mockImplementationOnce,
        mockResolvedValue,
        mockRejectedValue,
        assertCalledWith,
        assertCalledTimes,
        resetMock,
        getCallHistory,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const engine = createMockEngine({
    strict: false,
    autoReset: false
});

const mockFetch = engine.createMock(
    "fetch",
    { data: "user" }
);

console.log(
    mockFetch("https://api.com/user/1")
);

console.log(
    mockFetch("https://api.com/user/2")
);

console.log(
    engine.assertCalledTimes(mockFetch, 2)
);

console.log(
    engine.assertCalledWith(
        mockFetch,
        "https://api.com/user/1"
    )
);

engine.mockReturnValueOnce(
    mockFetch,
    { data: "admin" }
);

console.log(
    mockFetch("https://api.com/admin")
);

console.log(
    mockFetch("https://api.com/user")
);

console.log(
    engine.getCallHistory(mockFetch)
);

console.log(
    engine.getReport()
);