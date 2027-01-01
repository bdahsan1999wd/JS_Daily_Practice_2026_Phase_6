// PROBLEM–01: createModuleSystemSimulator()

// Logic: Simulates a simplified Node.js module system with CommonJS, ESM, module resolution, dependency graphs, and circular dependency detection.

function createModuleSystemSimulator(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (typeof config !== "object" || config === null || Array.isArray(config)) {
        return "Invalid Input";
    }

    const { type, rootDir, strictMode } = config;

    if (
        !["commonjs", "esm", "hybrid"].includes(type) ||
        typeof rootDir !== "string" ||
        rootDir.trim() === "" ||
        typeof strictMode !== "boolean"
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE MODULE REGISTRY ---

    const modules = new Map();
    const loadedModules = new Set();

    // --- STEP 3: CREATE MODULE ---

    function createModule(path, exports, dependencies) {
        if (
            typeof path !== "string" ||
            path.trim() === "" ||
            typeof exports !== "object" ||
            exports === null ||
            Array.isArray(exports) ||
            !Array.isArray(dependencies) ||
            dependencies.some(dep => typeof dep !== "string")
        ) {
            return "Invalid Input";
        }

        const moduleId = path;

        modules.set(path, {
            moduleId,
            path,
            exports,
            dependencies: [...dependencies],
            loaded: false
        });

        return {
            moduleId,
            path,
            exports,
            loaded: false
        };
    }

    // --- STEP 4: RESOLVE MODULE PATH ---

    function resolveModule(importPath, fromPath) {
        if (
            typeof importPath !== "string" ||
            importPath.trim() === "" ||
            typeof fromPath !== "string" ||
            fromPath.trim() === ""
        ) {
            return "Invalid Input";
        }

        // Handle Node.js built-in modules.
        const builtins = [
            "fs",
            "path",
            "http",
            "https",
            "os",
            "url",
            "util",
            "events",
            "crypto",
            "buffer"
        ];

        if (builtins.includes(importPath)) {
            return {
                resolved: importPath,
                type: "builtin"
            };
        }

        // Handle relative imports.
        if (importPath.startsWith("./") || importPath.startsWith("../")) {
            const baseParts = fromPath.split("/");
            baseParts.pop();

            const importParts = importPath.split("/");

            for (const part of importParts) {
                if (part === "." || part === "") {
                    continue;
                }

                if (part === "..") {
                    baseParts.pop();
                } else {
                    baseParts.push(part);
                }
            }

            let resolved = "/" + baseParts.filter(Boolean).join("/");

            if (!resolved.endsWith(".js")) {
                resolved += ".js";
            }

            return {
                resolved,
                type: "relative"
            };
        }

        // Handle node_modules packages.
        return {
            resolved: `${rootDir}/node_modules/${importPath}/index.js`,
            type: "nodeModule"
        };
    }

    // --- STEP 5: LOAD MODULE USING COMMONJS STYLE ---

    function require(path) {
        if (typeof path !== "string" || path.trim() === "") {
            return "Invalid Input";
        }

        const module = modules.get(path);

        if (!module) {
            return null;
        }

        // Return partial exports when a circular dependency is encountered.
        if (module.loaded) {
            return module.exports;
        }

        module.loaded = true;
        loadedModules.add(path);

        return module.exports;
    }

    // --- STEP 6: LOAD MODULE USING ESM STYLE ---

    function importModule(path, namedExports) {
        if (
            typeof path !== "string" ||
            path.trim() === "" ||
            !Array.isArray(namedExports) ||
            namedExports.some(name => typeof name !== "string")
        ) {
            return "Invalid Input";
        }

        const module = modules.get(path);

        if (!module) {
            return null;
        }

        module.loaded = true;
        loadedModules.add(path);

        const result = {};

        if (Object.prototype.hasOwnProperty.call(module.exports, "default")) {
            result.default = module.exports.default;
        }

        namedExports.forEach(name => {
            if (Object.prototype.hasOwnProperty.call(module.exports, name)) {
                result[name] = module.exports[name];
            }
        });

        return result;
    }

    // --- STEP 7: DETECT CIRCULAR DEPENDENCIES ---

    function detectCircular() {
        const cycles = [];
        const visited = new Set();
        const recursionStack = new Set();

        function visit(path, currentPath) {
            if (recursionStack.has(path)) {
                const startIndex = currentPath.indexOf(path);

                const cycle = [
                    ...currentPath.slice(startIndex),
                    path
                ];

                cycles.push(cycle);
                return;
            }

            if (visited.has(path)) {
                return;
            }

            const module = modules.get(path);

            if (!module) {
                return;
            }

            visited.add(path);
            recursionStack.add(path);

            module.dependencies.forEach(dep => {
                visit(dep, [...currentPath, path]);
            });

            recursionStack.delete(path);
        }

        modules.forEach((_, path) => {
            visit(path, []);
        });

        // Remove duplicate cycles.
        const uniqueCycles = [];
        const seen = new Set();

        cycles.forEach(cycle => {
            const key = cycle.join("->");

            if (!seen.has(key)) {
                seen.add(key);
                uniqueCycles.push(cycle);
            }
        });

        return {
            hasCircular: uniqueCycles.length > 0,
            cycles: uniqueCycles
        };
    }

    // --- STEP 8: BUILD MODULE DEPENDENCY GRAPH ---

    function getModuleGraph() {
        const nodes = [...modules.keys()];
        const edges = [];

        modules.forEach(module => {
            module.dependencies.forEach(dependency => {
                edges.push({
                    from: module.path,
                    to: dependency
                });
            });
        });

        return {
            nodes,
            edges
        };
    }

    // --- STEP 9: GENERATE MODULE REPORT ---

    function getReport() {
        let totalDependencies = 0;

        modules.forEach(module => {
            totalDependencies += module.dependencies.length;
        });

        const totalModules = modules.size;

        return {
            type,
            totalModules,
            loaded: loadedModules.size,
            circular: detectCircular().cycles.length,
            avgDependencies:
                totalModules === 0
                    ? 0
                    : totalDependencies / totalModules
        };
    }

    // --- STEP 10: RETURN MODULE SYSTEM API ---

    return {
        createModule,
        require,
        importModule,
        resolveModule,
        detectCircular,
        getModuleGraph,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const sim = createModuleSystemSimulator({
    type: "commonjs",
    rootDir: "/app",
    strictMode: true
});

console.log(
    sim.createModule(
        "/app/utils.js",
        {
            add: (a, b) => a + b,
            multiply: (a, b) => a * b
        },
        []
    )
);

console.log(
    sim.createModule(
        "/app/math.js",
        {
            square: n => n * n
        },
        ["/app/utils.js"]
    )
);

console.log(
    sim.createModule(
        "/app/index.js",
        {
            main: () => "entry"
        },
        ["/app/math.js", "/app/utils.js"]
    )
);

console.log(sim.require("/app/utils.js"));

console.log(
    sim.resolveModule("./utils", "/app/index.js")
);

console.log(
    sim.resolveModule("express", "/app/index.js")
);

console.log(
    sim.resolveModule("fs", "/app/index.js")
);

console.log(sim.detectCircular());
console.log(sim.getModuleGraph());
console.log(sim.getReport());