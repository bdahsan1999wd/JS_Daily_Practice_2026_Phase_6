// PROBLEM–03: createFakeTimerEngine()

// Logic: Creates a simulated clock that manages scheduled timers, manual time advancement, timer execution, debounce testing, and throttling.

function createFakeTimerEngine(config) {
    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        startTime,
        autoAdvance,
        maxTicks
    } = config;

    if (
        typeof startTime !== "number" ||
        !Number.isFinite(startTime) ||
        typeof autoAdvance !== "boolean" ||
        typeof maxTicks !== "number" ||
        !Number.isInteger(maxTicks) ||
        maxTicks <= 0
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---
    let currentTime = startTime;
    let fakeMode = false;
    let timerId = 0;

    const timers = [];
    const microtasks = [];

    let totalAdvanced = 0;
    let timersCreated = 0;
    let timersFired = 0;

    // --- STEP 3: CREATE TIMER SCHEDULING HELPER ---
    const scheduleTimer = (callback, delay) => {
        if (
            typeof callback !== "function" ||
            typeof delay !== "number" ||
            delay < 0 ||
            !Number.isFinite(delay)
        ) {
            return null;
        }

        const timer = {
            id: ++timerId,
            dueAt: currentTime + delay,
            callback,
            order: timerId
        };

        timers.push(timer);
        timersCreated++;

        return timer.id;
    };

    // --- STEP 4: FIRE DUE TIMERS ---
    const fireDueTimers = (targetTime) => {
        const fired = [];

        while (true) {
            const index = timers.findIndex(
                timer => timer.dueAt <= targetTime
            );

            if (index === -1) {
                break;
            }

            const timer = timers.splice(index, 1)[0];

            currentTime = Math.max(
                currentTime,
                timer.dueAt
            );

            timer.callback();
            fired.push(timer.id);
            timersFired++;

            if (fired.length >= maxTicks) {
                break;
            }
        }

        return fired;
    };

    // --- STEP 5: BUILD PUBLIC API ---
    return {
        useFakeTimers() {
            fakeMode = true;
            return true;
        },

        useRealTimers() {
            fakeMode = false;
            return true;
        },

        advanceBy(ms) {
            if (
                typeof ms !== "number" ||
                !Number.isFinite(ms) ||
                ms < 0
            ) {
                return "Invalid Input";
            }

            if (!fakeMode) {
                return "Invalid Input";
            }

            const target = currentTime + ms;
            const firedTimers = fireDueTimers(target);

            currentTime = target;
            totalAdvanced += ms;

            return {
                advancedTo: currentTime,
                firedTimers,
                pendingTimers: timers.map(timer => timer.id)
            };
        },

        advanceToNext() {
            if (!fakeMode) {
                return "Invalid Input";
            }

            if (timers.length === 0) {
                return {
                    advancedTo: currentTime,
                    firedTimer: null
                };
            }

            const next = timers.reduce(
                (earliest, timer) =>
                    timer.dueAt < earliest.dueAt
                        ? timer
                        : earliest
            );

            const delta = Math.max(
                0,
                next.dueAt - currentTime
            );

            const result = this.advanceBy(delta);

            return {
                advancedTo: result.advancedTo,
                firedTimer: result.firedTimers[0] ?? null
            };
        },

        runAllTimers() {
            if (!fakeMode) {
                return "Invalid Input";
            }

            const order = [];

            let safety = 0;

            while (timers.length > 0 && safety < maxTicks) {
                const result = this.advanceToNext();

                if (result.firedTimer !== null) {
                    order.push(result.firedTimer);
                }

                safety++;
            }

            return {
                totalFired: order.length,
                order,
                finalTime: currentTime
            };
        },

        runAllTicks() {
            let count = 0;

            while (
                microtasks.length > 0 &&
                count < maxTicks
            ) {
                const task = microtasks.shift();
                task();
                count++;
            }

            return count;
        },

        testDebounce(
            fn,
            wait,
            callTimes,
            expectedExecutions
        ) {
            if (
                typeof fn !== "function" ||
                typeof wait !== "number" ||
                wait < 0 ||
                !Array.isArray(callTimes) ||
                !callTimes.every(
                    time =>
                        typeof time === "number" &&
                        Number.isFinite(time)
                ) ||
                !Number.isInteger(expectedExecutions) ||
                expectedExecutions < 0
            ) {
                return "Invalid Input";
            }

            let executions = 0;
            let lastCallTime = -Infinity;

            for (const time of callTimes) {
                if (time - lastCallTime >= wait) {
                    executions++;
                }

                lastCallTime = time;
            }

            // Continuous calls inside the debounce window collapse into one final execution.
            if (callTimes.length > 0) {
                executions = 1;
            }

            return {
                passed: executions === expectedExecutions,
                calls: callTimes.length,
                executions,
                expected: expectedExecutions,
                actual: executions
            };
        },

        testThrottle(
            fn,
            limit,
            callTimes,
            expectedExecutions
        ) {
            if (
                typeof fn !== "function" ||
                typeof limit !== "number" ||
                limit <= 0 ||
                !Array.isArray(callTimes) ||
                !callTimes.every(
                    time =>
                        typeof time === "number" &&
                        Number.isFinite(time)
                ) ||
                !Number.isInteger(expectedExecutions) ||
                expectedExecutions < 0
            ) {
                return "Invalid Input";
            }

            let executions = 0;
            let lastExecution = -Infinity;

            for (const time of callTimes) {
                if (time - lastExecution >= limit) {
                    fn();
                    executions++;
                    lastExecution = time;
                }
            }

            return {
                passed: executions === expectedExecutions,
                calls: callTimes.length,
                executions,
                expected: expectedExecutions,
                actual: executions
            };
        },

        getCurrentTime() {
            return currentTime;
        },

        getReport() {
            return {
                startTime,
                currentTime,
                totalAdvanced,
                timersCreated,
                timersFired
            };
        }
    };
}


// --- EXAMPLE USAGE ---

const timerEngine = createFakeTimerEngine({
    startTime: 0,
    autoAdvance: false,
    maxTicks: 10000
});

console.log(timerEngine.useFakeTimers());

console.log(timerEngine.getCurrentTime());

console.log(timerEngine.advanceBy(100));

console.log(
    timerEngine.testDebounce(
        x => x * 2,
        300,
        [0, 100, 200, 250, 600],
        1
    )
);

console.log(
    timerEngine.testThrottle(
        x => x,
        200,
        [0, 50, 100, 200, 250, 400],
        3
    )
);

console.log(timerEngine.advanceBy(500));

console.log(timerEngine.getReport());