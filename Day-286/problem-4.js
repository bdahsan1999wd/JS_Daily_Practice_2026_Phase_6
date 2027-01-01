// PROBLEM–04: createPackageManager()

// Logic: Simulates a lightweight npm package manager with package.json, scripts, dependency installation, semver checks, auditing, and engine validation.

function createPackageManager(packageJson) {
    
    // --- STEP 1: VALIDATE PACKAGE.JSON OBJECT ---

    if (
        typeof packageJson !== "object" ||
        packageJson === null ||
        Array.isArray(packageJson)
    ) {
        return "Invalid Input";
    }

    const {
        name,
        version,
        scripts,
        dependencies,
        devDependencies,
        engines
    } = packageJson;

    const semverPattern = /^\d+\.\d+\.\d+$/;

    if (
        typeof name !== "string" ||
        name.trim() === "" ||
        typeof version !== "string" ||
        !semverPattern.test(version) ||
        typeof scripts !== "object" ||
        scripts === null ||
        Array.isArray(scripts) ||
        typeof dependencies !== "object" ||
        dependencies === null ||
        Array.isArray(dependencies) ||
        typeof devDependencies !== "object" ||
        devDependencies === null ||
        Array.isArray(devDependencies) ||
        typeof engines !== "object" ||
        engines === null ||
        Array.isArray(engines)
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: CREATE PRIVATE PACKAGE STATE ---

    const scriptMap = { ...scripts };
    const productionDeps = { ...dependencies };
    const developmentDeps = { ...devDependencies };
    const engineConfig = { ...engines };

    // --- STEP 3: PARSE SEMVER VERSION ---

    function parseVersion(versionString) {
        const match = versionString.match(/(\d+)\.(\d+)\.(\d+)/);

        if (!match) {
            return null;
        }

        return {
            major: Number(match[1]),
            minor: Number(match[2]),
            patch: Number(match[3])
        };
    }

    // --- STEP 4: CHECK SIMPLE SEMVER COMPATIBILITY ---

    function satisfiesVersion(installed, required) {
        const installedVersion = parseVersion(installed);
        const requiredVersion = parseVersion(required);

        if (!installedVersion || !requiredVersion) {
            return false;
        }

        if (required.startsWith("^")) {
            return (
                installedVersion.major === requiredVersion.major &&
                (
                    installedVersion.minor > requiredVersion.minor ||
                    (
                        installedVersion.minor === requiredVersion.minor &&
                        installedVersion.patch >= requiredVersion.patch
                    )
                )
            );
        }

        if (required.startsWith("~")) {
            return (
                installedVersion.major === requiredVersion.major &&
                installedVersion.minor === requiredVersion.minor &&
                installedVersion.patch >= requiredVersion.patch
            );
        }

        if (required.startsWith(">=")) {
            return (
                installedVersion.major > requiredVersion.major ||
                (
                    installedVersion.major === requiredVersion.major &&
                    installedVersion.minor > requiredVersion.minor
                ) ||
                (
                    installedVersion.major === requiredVersion.major &&
                    installedVersion.minor === requiredVersion.minor &&
                    installedVersion.patch >= requiredVersion.patch
                )
            );
        }

        return (
            installedVersion.major === requiredVersion.major &&
            installedVersion.minor === requiredVersion.minor &&
            installedVersion.patch === requiredVersion.patch
        );
    }

    // --- STEP 5: RUN NPM SCRIPT ---

    function runScript(scriptName, args = []) {
        if (
            typeof scriptName !== "string" ||
            scriptName.trim() === "" ||
            !Array.isArray(args) ||
            args.some(arg => typeof arg !== "string")
        ) {
            return "Invalid Input";
        }

        if (!Object.prototype.hasOwnProperty.call(scriptMap, scriptName)) {
            return {
                script: scriptName,
                command: null,
                args,
                exitCode: 1,
                output: `npm ERR! Missing script: "${scriptName}"`
            };
        }

        const command = scriptMap[scriptName];
        const output = [command, ...args].join(" ");

        return {
            script: scriptName,
            command,
            args,
            exitCode: 0,
            output
        };
    }

    // --- STEP 6: INSTALL PACKAGE ---

    function install(packageName, packageVersion, isDev = false) {
        if (
            typeof packageName !== "string" ||
            packageName.trim() === "" ||
            typeof packageVersion !== "string" ||
            packageVersion.trim() === "" ||
            typeof isDev !== "boolean"
        ) {
            return "Invalid Input";
        }

        if (isDev) {
            developmentDeps[packageName] = packageVersion;
        } else {
            productionDeps[packageName] = packageVersion;
        }

        return {
            installed: true,
            packageName,
            version: packageVersion,
            type: isDev ? "devDependency" : "dependency"
        };
    }

    // --- STEP 7: UNINSTALL PACKAGE ---

    function uninstall(packageName) {
        if (
            typeof packageName !== "string" ||
            packageName.trim() === ""
        ) {
            return "Invalid Input";
        }

        if (
            Object.prototype.hasOwnProperty.call(
                productionDeps,
                packageName
            )
        ) {
            delete productionDeps[packageName];

            return {
                uninstalled: true,
                packageName,
                wasIn: "dependency"
            };
        }

        if (
            Object.prototype.hasOwnProperty.call(
                developmentDeps,
                packageName
            )
        ) {
            delete developmentDeps[packageName];

            return {
                uninstalled: true,
                packageName,
                wasIn: "devDependency"
            };
        }

        return {
            uninstalled: false,
            packageName,
            wasIn: null
        };
    }

    // --- STEP 8: CHECK PACKAGE VERSION ---

    function checkVersion(packageName, requiredRange) {
        if (
            typeof packageName !== "string" ||
            packageName.trim() === "" ||
            typeof requiredRange !== "string" ||
            requiredRange.trim() === ""
        ) {
            return "Invalid Input";
        }

        const installed =
            productionDeps[packageName] ??
            developmentDeps[packageName] ??
            null;

        const satisfies = installed
            ? satisfiesVersion(installed, requiredRange)
            : false;

        return {
            compatible: satisfies,
            installed,
            required: requiredRange,
            satisfies
        };
    }

    // --- STEP 9: SIMULATE NPM AUDIT ---

    function audit() {
        return {
            vulnerabilities: 0,
            critical: 0,
            high: 0,
            moderate: 0,
            low: 0
        };
    }

    // --- STEP 10: LIST DEPENDENCIES ---

    function listDeps(type) {
        if (!["prod", "dev", "all"].includes(type)) {
            return "Invalid Input";
        }

        if (type === "prod") {
            return { ...productionDeps };
        }

        if (type === "dev") {
            return { ...developmentDeps };
        }

        return {
            ...productionDeps,
            ...developmentDeps
        };
    }

    // --- STEP 11: VALIDATE NODE ENGINE ---

    function validateEngines() {
        const required = engineConfig.node ?? ">=0.0.0";

        // Simulated current Node.js version from the problem statement.
        const current = "20.0.0";

        const compatible = satisfiesVersion(
            current,
            required
        );

        return {
            valid: compatible,
            required,
            current,
            compatible
        };
    }

    // --- STEP 12: GENERATE PACKAGE REPORT ---

    function getReport() {
        return {
            name,
            version,
            scripts: Object.keys(scriptMap).length,
            prodDeps: Object.keys(productionDeps).length,
            devDeps: Object.keys(developmentDeps).length,
            engines: { ...engineConfig }
        };
    }

    // --- STEP 13: RETURN PACKAGE MANAGER API ---

    return {
        runScript,
        install,
        uninstall,
        checkVersion,
        audit,
        listDeps,
        validateEngines,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const packageManager = createPackageManager({
    name: "shop-api",
    version: "2.1.0",

    scripts: {
        start: "node index.js",
        dev: "nodemon index.js",
        test: "jest --coverage",
        build: "tsc"
    },

    dependencies: {
        express: "^4.18.0",
        mongoose: "^7.0.0"
    },

    devDependencies: {
        jest: "^29.0.0",
        typescript: "^5.0.0",
        nodemon: "^3.0.0"
    },

    engines: {
        node: ">=18.0.0"
    }
});

console.log(
    packageManager.runScript(
        "test",
        ["--watch"]
    )
);

console.log(
    packageManager.install(
        "lodash",
        "^4.17.21",
        false
    )
);

console.log(
    packageManager.uninstall("mongoose")
);

console.log(
    packageManager.checkVersion(
        "express",
        "^4.0.0"
    )
);

console.log(
    packageManager.listDeps("dev")
);

console.log(
    packageManager.validateEngines()
);

console.log(packageManager.audit());
console.log(packageManager.getReport());