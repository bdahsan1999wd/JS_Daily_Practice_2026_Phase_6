// PROBLEM–02: createProcessManager()

// Logic: Simulates the Node.js process object, environment variables, process arguments, exit handlers, signals, memory, CPU, and uptime.

function createProcessManager(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (typeof config !== "object" || config === null || Array.isArray(config)) {
        return "Invalid Input";
    }

    const { appName, env, envVars } = config;

    if (
        typeof appName !== "string" ||
        appName.trim() === "" ||
        !["development", "production", "test"].includes(env) ||
        typeof envVars !== "object" ||
        envVars === null ||
        Array.isArray(envVars)
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE PROCESS STATE ---

    const environment = { ...envVars };
    const exitHandlers = [];

    const args = ["node", `${appName}.js`];

    let exited = false;
    let exitCode = null;
    let exitReason = null;

    const startTime = Date.now();

    const memoryStats = {
        heapUsed: 45.2,
        heapTotal: 64.0,
        external: 1.8,
        rss: 72.4
    };

    const cpuStats = {
        user: 12500,
        system: 4200
    };

    // --- STEP 3: GET ENVIRONMENT VARIABLE ---

    function getEnv(key) {
        if (typeof key !== "string" || key.trim() === "") {
            return null;
        }

        return Object.prototype.hasOwnProperty.call(environment, key)
            ? environment[key]
            : null;
    }

    // --- STEP 4: SET ENVIRONMENT VARIABLE ---

    function setEnv(key, value) {
        if (
            typeof key !== "string" ||
            key.trim() === "" ||
            typeof value !== "string"
        ) {
            return "Invalid Input";
        }

        environment[key] = value;

        return value;
    }

    // --- STEP 5: VALIDATE REQUIRED ENVIRONMENT VARIABLES ---

    function requireEnv(keys) {
        if (
            !Array.isArray(keys) ||
            keys.some(key => typeof key !== "string")
        ) {
            return "Invalid Input";
        }

        const missing = [];
        const present = [];

        keys.forEach(key => {
            if (
                Object.prototype.hasOwnProperty.call(environment, key) &&
                environment[key] !== ""
            ) {
                present.push(key);
            } else {
                missing.push(key);
            }
        });

        return {
            valid: missing.length === 0,
            missing,
            present
        };
    }

    // --- STEP 6: GET SIMULATED PROCESS ARGUMENTS ---

    function getArgs() {
        return [...args];
    }

    // --- STEP 7: REGISTER EXIT HANDLER ---

    function onExit(fn) {
        if (typeof fn !== "function") {
            return "Invalid Input";
        }

        exitHandlers.push(fn);

        return {
            registered: true,
            totalHandlers: exitHandlers.length
        };
    }

    // --- STEP 8: SIMULATE PROCESS EXIT ---

    function exit(code, reason) {
        if (
            typeof code !== "number" ||
            !Number.isInteger(code) ||
            code < 0 ||
            typeof reason !== "string"
        ) {
            return "Invalid Input";
        }

        let cleanupRan = false;

        exitHandlers.forEach(handler => {
            try {
                handler();
                cleanupRan = true;
            } catch {
                // Ignore cleanup errors during simulated shutdown.
            }
        });

        exited = true;
        exitCode = code;
        exitReason = reason;

        return {
            exited: true,
            code,
            reason,
            cleanupRan
        };
    }

    // --- STEP 9: SIMULATE OPERATING SYSTEM SIGNAL ---

    function signal(signalName) {
        if (
            !["SIGTERM", "SIGINT", "SIGKILL"].includes(signalName)
        ) {
            return "Invalid Input";
        }

        if (signalName === "SIGKILL") {
            return {
                signal: signalName,
                handled: false,
                graceful: false
            };
        }

        exit(0, signalName);

        return {
            signal: signalName,
            handled: true,
            graceful: true
        };
    }

    // --- STEP 10: GET MEMORY USAGE ---

    function getMemoryUsage() {
        return { ...memoryStats };
    }

    // --- STEP 11: GET CPU USAGE ---

    function getCPUUsage() {
        return { ...cpuStats };
    }

    // --- STEP 12: GET SIMULATED UPTIME ---

    function uptime() {
        return Math.floor((Date.now() - startTime) / 1000);
    }

    // --- STEP 13: GENERATE PROCESS REPORT ---

    function getReport() {
        return {
            appName,
            env,
            envVars: Object.keys(environment).length,
            uptime: uptime(),
            memoryMB: memoryStats.heapUsed,
            exitHandlers: exitHandlers.length
        };
    }

    // --- STEP 14: RETURN PROCESS MANAGER API ---

    return {
        getEnv,
        setEnv,
        requireEnv,
        getArgs,
        exit,
        onExit,
        signal,
        getMemoryUsage,
        getCPUUsage,
        uptime,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const pm = createProcessManager({
    appName: "ShopAPI",
    env: "production",
    envVars: {
        PORT: "3000",
        DB_URL: "mongodb://localhost:27017",
        JWT_SECRET: "mysecret"
    }
});

console.log(pm.getEnv("PORT"));
console.log(pm.getEnv("REDIS_URL"));

console.log(
    pm.requireEnv([
        "PORT",
        "DB_URL",
        "JWT_SECRET",
        "API_KEY"
    ])
);

console.log(pm.setEnv("API_KEY", "abc123"));

console.log(
    pm.requireEnv([
        "PORT",
        "DB_URL",
        "JWT_SECRET",
        "API_KEY"
    ])
);

console.log(
    pm.onExit(() => "DB disconnected")
);

console.log(pm.signal("SIGTERM"));
console.log(pm.signal("SIGKILL"));

console.log(pm.getMemoryUsage());
console.log(pm.getCPUUsage());
console.log(pm.getReport());