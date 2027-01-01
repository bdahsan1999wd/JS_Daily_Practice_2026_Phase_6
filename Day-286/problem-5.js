// PROBLEM–05: createModuleCompatibilityEngine()

// Logic: Analyzes CommonJS and ESM syntax, performs basic format conversion, checks Node.js feature support, validates cross-format imports, and builds dual packages.

function createModuleCompatibilityEngine(config) {
    
    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (typeof config !== "object" || config === null || Array.isArray(config)) {
        return "Invalid Input";
    }

    const {
        projectType,
        nodeVersion,
        strictESM
    } = config;

    if (
        !["commonjs", "esm", "dual"].includes(projectType) ||
        typeof nodeVersion !== "string" ||
        !/^\d+\.\d+\.\d+$/.test(nodeVersion) ||
        typeof strictESM !== "boolean"
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE ENGINE STATE ---

    let analyses = 0;
    let conversions = 0;
    let issueCount = 0;

    // --- STEP 3: DETECT MODULE FEATURES ---

    function detectFeatures(code) {
        const features = [];

        if (/\brequire\s*\(/.test(code)) {
            features.push("require");
        }

        if (/\bmodule\.exports\b/.test(code)) {
            features.push("module.exports");
        }

        if (/\bexports\.\w+/.test(code)) {
            features.push("exports");
        }

        if (/^\s*import\s+/m.test(code)) {
            features.push("import");
        }

        if (/^\s*export\s+default\b/m.test(code)) {
            features.push("export default");
        } else if (/^\s*export\s+/m.test(code)) {
            features.push("export");
        }

        if (/\b__dirname\b/.test(code)) {
            features.push("__dirname");
        }

        if (/\b__filename\b/.test(code)) {
            features.push("__filename");
        }

        return features;
    }

    // --- STEP 4: ANALYZE MODULE CODE ---

    function analyzeModule(code, declaredType) {
        if (
            typeof code !== "string" ||
            !["commonjs", "esm"].includes(declaredType)
        ) {
            return "Invalid Input";
        }

        const features = detectFeatures(code);

        const hasCJS =
            features.includes("require") ||
            features.includes("module.exports") ||
            features.includes("exports");

        const hasESM =
            features.includes("import") ||
            features.includes("export") ||
            features.includes("export default");

        const issues = [];

        let detectedType = "unknown";

        if (hasCJS && hasESM) {
            detectedType = "mixed";
        } else if (hasCJS) {
            detectedType = "commonjs";
        } else if (hasESM) {
            detectedType = "esm";
        } else {
            detectedType = declaredType;
        }

        if (
            declaredType === "esm" &&
            features.includes("require")
        ) {
            issues.push("Cannot use require() in ESM module");
        }

        if (
            declaredType === "esm" &&
            features.includes("module.exports")
        ) {
            issues.push("Cannot use module.exports in ESM module");
        }

        if (
            declaredType === "commonjs" &&
            hasESM
        ) {
            issues.push("Cannot use ESM syntax directly in CommonJS module");
        }

        if (
            strictESM &&
            declaredType === "esm" &&
            (
                features.includes("__dirname") ||
                features.includes("__filename")
            )
        ) {
            issues.push(
                "CommonJS globals are unavailable directly in strict ESM"
            );
        }

        analyses++;

        issueCount += issues.length;

        return {
            detectedType,
            features,
            issues,
            compatible: issues.length === 0
        };
    }

    // --- STEP 5: CONVERT COMMONJS TO ESM ---

    function convertCJStoESM(code) {
        if (typeof code !== "string") {
            return "Invalid Input";
        }

        let converted = code;
        const changes = [];
        const warnings = [];

        // Convert simple require declarations.
        converted = converted.replace(
            /const\s+(\w+)\s*=\s*require\(["']([^"']+)["']\);?/g,
            'import $1 from "$2";'
        );

        if (converted !== code) {
            changes.push("require → import");
        }

        // Convert module.exports assignment.
        const beforeDefault = converted;

        converted = converted.replace(
            /module\.exports\s*=\s*(.+?);?$/gm,
            "export default $1"
        );

        if (converted !== beforeDefault) {
            changes.push("module.exports → export default");
        }

        // Convert simple named exports.
        const beforeNamed = converted;

        converted = converted.replace(
            /exports\.(\w+)\s*=\s*(.+?);?$/gm,
            "export const $1 = $2"
        );

        if (converted !== beforeNamed) {
            changes.push("exports.fn → export const fn");
        }

        if (/\b__dirname\b|\b__filename\b/.test(converted)) {
            warnings.push(
                "__dirname and __filename require ESM-compatible replacements"
            );
        }

        conversions++;

        return {
            converted,
            changes,
            warnings
        };
    }

    // --- STEP 6: CONVERT ESM TO COMMONJS ---

    function convertESMtoCJS(code) {
        if (typeof code !== "string") {
            return "Invalid Input";
        }

        let converted = code;
        const changes = [];
        const warnings = [];

        converted = converted.replace(
            /import\s+(\w+)\s+from\s+["']([^"']+)["'];?/g,
            'const $1 = require("$2");'
        );

        if (converted !== code) {
            changes.push("import → require");
        }

        const beforeExport = converted;

        converted = converted.replace(
            /export\s+default\s+(.+?);?$/gm,
            "module.exports = $1"
        );

        if (converted !== beforeExport) {
            changes.push("export default → module.exports");
        }

        const beforeNamed = converted;

        converted = converted.replace(
            /export\s+const\s+(\w+)\s*=\s*(.+?);?$/gm,
            "exports.$1 = $2"
        );

        if (converted !== beforeNamed) {
            changes.push("export const → exports");
        }

        if (/\bimport\.meta\b/.test(converted)) {
            warnings.push(
                "import.meta requires a CommonJS-compatible replacement"
            );
        }

        conversions++;

        return {
            converted,
            changes,
            warnings
        };
    }

    // --- STEP 7: CHECK NODE.JS FEATURE SUPPORT ---

    function checkFeatureSupport(feature, requestedNodeVersion) {
        if (
            typeof feature !== "string" ||
            typeof requestedNodeVersion !== "string" ||
            !/^\d+\.\d+\.\d+$/.test(requestedNodeVersion)
        ) {
            return "Invalid Input";
        }

        const featureMap = {
            "top-level-await": {
                since: "14.8.0",
                deprecated: false,
                alternative: null
            },

            "__dirname": {
                since: "0.1.0",
                deprecated: false,
                alternative: "import.meta.dirname (ESM)"
            },

            "esm": {
                since: "12.17.0",
                deprecated: false,
                alternative: null
            },

            "require": {
                since: "0.1.0",
                deprecated: false,
                alternative: "import"
            }
        };

        const featureInfo = featureMap[feature];

        if (!featureInfo) {
            return {
                supported: false,
                since: null,
                deprecated: false,
                alternative: null
            };
        }

        const current = requestedNodeVersion.split(".").map(Number);
        const minimum = featureInfo.since.split(".").map(Number);

        let supported = false;

        if (current[0] > minimum[0]) {
            supported = true;
        } else if (
            current[0] === minimum[0] &&
            current[1] > minimum[1]
        ) {
            supported = true;
        } else if (
            current[0] === minimum[0] &&
            current[1] === minimum[1] &&
            current[2] >= minimum[2]
        ) {
            supported = true;
        }

        return {
            supported,
            since: featureInfo.since,
            deprecated: featureInfo.deprecated,
            alternative: featureInfo.alternative
        };
    }

    // --- STEP 8: CREATE DUAL PACKAGE CONFIGURATION ---

    function createDualPackage(cjsExports, esmExports) {
        if (
            typeof cjsExports !== "string" ||
            typeof esmExports !== "string" ||
            cjsExports.trim() === "" ||
            esmExports.trim() === ""
        ) {
            return "Invalid Input";
        }

        return {
            exports: {
                ".": {
                    require: cjsExports,
                    import: esmExports
                }
            },
            type: "module"
        };
    }

    // --- STEP 9: VALIDATE CROSS-FORMAT IMPORT ---

    function validateImport(importPath, fromType, toType) {
        if (
            typeof importPath !== "string" ||
            importPath.trim() === "" ||
            !["commonjs", "esm"].includes(fromType) ||
            !["commonjs", "esm"].includes(toType)
        ) {
            return "Invalid Input";
        }

        if (fromType === toType) {
            return {
                valid: true,
                issue: null,
                suggestion: null
            };
        }

        if (
            fromType === "esm" &&
            toType === "commonjs"
        ) {
            return {
                valid: true,
                issue: null,
                suggestion: "Use .cjs extension for CommonJS in ESM projects"
            };
        }

        return {
            valid: true,
            issue: null,
            suggestion: "Use dynamic import() when loading ESM from CommonJS"
        };
    }

    // --- STEP 10: GENERATE COMPATIBILITY REPORT ---

    function getReport() {
        return {
            projectType,
            nodeVersion,
            analyses,
            conversions,
            issues: issueCount
        };
    }

    // --- STEP 11: RETURN COMPATIBILITY ENGINE API ---

    return {
        analyzeModule,
        convertCJStoESM,
        convertESMtoCJS,
        checkFeatureSupport,
        createDualPackage,
        validateImport,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const compatibilityEngine = createModuleCompatibilityEngine({
    projectType: "dual",
    nodeVersion: "20.0.0",
    strictESM: true
});

console.log(
    compatibilityEngine.analyzeModule(
        'const express = require("express"); module.exports = { app };',
        "commonjs"
    )
);

console.log(
    compatibilityEngine.analyzeModule(
        'import express from "express"; export default { app };',
        "esm"
    )
);

console.log(
    compatibilityEngine.analyzeModule(
        'const fs = require("fs"); import path from "path";',
        "esm"
    )
);

console.log(
    compatibilityEngine.convertCJStoESM(
        'const lodash = require("lodash"); module.exports = { util };'
    )
);

console.log(
    compatibilityEngine.checkFeatureSupport(
        "top-level-await",
        "20.0.0"
    )
);

console.log(
    compatibilityEngine.checkFeatureSupport(
        "__dirname",
        "20.0.0"
    )
);

console.log(
    compatibilityEngine.createDualPackage(
        "./dist/cjs/index.js",
        "./dist/esm/index.js"
    )
);

console.log(
    compatibilityEngine.validateImport(
        "./utils.cjs",
        "esm",
        "commonjs"
    )
);

console.log(compatibilityEngine.getReport());