// PROBLEM–04: createPathEngine()

// Logic: Simulates Node.js path utilities for POSIX and Windows, including join, resolve, normalize, parse, format, relative, basename, dirname, extname, and absolute-path detection.

function createPathEngine(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        platform,
        cwd,
        separator
    } = config;

    if (
        !["posix", "win32"].includes(platform) ||
        typeof cwd !== "string" ||
        cwd.trim() === "" ||
        !["/", "\\"].includes(separator)
    ) {
        return "Invalid Input";
    }

    if (
        platform === "posix" &&
        separator !== "/"
    ) {
        return "Invalid Input";
    }

    if (
        platform === "win32" &&
        separator !== "\\"
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE STATE ---

    let operationsRun = 0;

    // --- STEP 3: CONVERT SEPARATORS ---

    function cleanSeparators(path) {
        return platform === "win32"
            ? path.replace(/\//g, "\\")
            : path.replace(/\\/g, "/");
    }

    // --- STEP 4: CHECK ABSOLUTE PATH ---

    function isAbsolute(path) {
        if (typeof path !== "string") {
            return false;
        }

        if (platform === "posix") {
            return path.startsWith("/");
        }

        return (
            /^[A-Za-z]:[\\/]/.test(path) ||
            path.startsWith("\\\\")
        );
    }

    // --- STEP 5: NORMALIZE PATH ---

    function normalize(path) {
        if (
            typeof path !== "string" ||
            path.trim() === ""
        ) {
            return "Invalid Input";
        }

        const normalizedInput = cleanSeparators(path);
        const absolute = isAbsolute(normalizedInput);

        const parts = normalizedInput.split(separator);
        const stack = [];

        for (const part of parts) {
            if (!part || part === ".") {
                continue;
            }

            if (part === "..") {
                if (
                    stack.length > 0 &&
                    stack[stack.length - 1] !== ".."
                ) {
                    stack.pop();
                } else if (!absolute) {
                    stack.push("..");
                }
            } else {
                stack.push(part);
            }
        }

        let result = stack.join(separator);

        if (absolute) {
            if (platform === "posix") {
                result = "/" + result;
            } else {
                const driveMatch = normalizedInput.match(
                    /^[A-Za-z]:/
                );

                if (driveMatch) {
                    result =
                        driveMatch[0] +
                        "\\" +
                        result
                            .replace(/^[A-Za-z]:\\?/, "");
                } else {
                    result = "\\" + result;
                }
            }
        }

        if (result === "") {
            result = absolute
                ? separator
                : ".";
        }

        operationsRun++;

        return result;
    }

    // --- STEP 6: JOIN PATH PARTS ---

    function join(...parts) {
        if (
            parts.length === 0 ||
            parts.some(part => typeof part !== "string")
        ) {
            return "Invalid Input";
        }

        const joined = parts
            .map(cleanSeparators)
            .join(separator);

        return normalize(joined);
    }

    // --- STEP 7: RESOLVE PATH FROM CWD ---

    function resolve(...parts) {
        if (
            parts.length === 0 ||
            parts.some(part => typeof part !== "string")
        ) {
            return "Invalid Input";
        }

        let resolved = "";

        for (const part of parts) {
            if (part === "") {
                continue;
            }

            if (isAbsolute(part)) {
                resolved = part;
            } else {
                resolved = resolved
                    ? `${resolved}${separator}${part}`
                    : part;
            }
        }

        if (!isAbsolute(resolved)) {
            resolved =
                `${cwd}${separator}${resolved}`;
        }

        return normalize(resolved);
    }

    // --- STEP 8: CALCULATE RELATIVE PATH ---

    function relative(from, to) {
        if (
            typeof from !== "string" ||
            typeof to !== "string" ||
            !isAbsolute(from) ||
            !isAbsolute(to)
        ) {
            return "Invalid Input";
        }

        const fromNormalized = normalize(from);
        const toNormalized = normalize(to);

        const fromParts = fromNormalized
            .split(separator)
            .filter(Boolean);

        const toParts = toNormalized
            .split(separator)
            .filter(Boolean);

        let common = 0;

        while (
            common < fromParts.length &&
            common < toParts.length &&
            fromParts[common] === toParts[common]
        ) {
            common++;
        }

        const result = [];

        for (
            let i = common;
            i < fromParts.length;
            i++
        ) {
            result.push("..");
        }

        result.push(
            ...toParts.slice(common)
        );

        operationsRun++;

        return result.join(separator) || ".";
    }

    // --- STEP 9: PARSE PATH ---

    function parse(path) {
        if (
            typeof path !== "string" ||
            path.trim() === ""
        ) {
            return "Invalid Input";
        }

        const normalized = normalize(path);

        const lastSeparator =
            normalized.lastIndexOf(separator);

        const root = isAbsolute(normalized)
            ? platform === "posix"
                ? "/"
                : /^[A-Za-z]:\\/.test(normalized)
                    ? normalized.slice(0, 3)
                    : "\\"
            : "";

        const dir =
            lastSeparator === -1
                ? ""
                : normalized.slice(
                    0,
                    lastSeparator
                );

        const base =
            lastSeparator === -1
                ? normalized
                : normalized.slice(
                    lastSeparator + 1
                );

        const lastDot = base.lastIndexOf(".");

        const ext =
            lastDot > 0
                ? base.slice(lastDot)
                : "";

        const name =
            lastDot > 0
                ? base.slice(0, lastDot)
                : base;

        operationsRun++;

        return {
            root,
            dir: dir || root,
            base,
            ext,
            name
        };
    }

    // --- STEP 10: FORMAT PATH OBJECT ---

    function format(pathObj) {
        if (
            typeof pathObj !== "object" ||
            pathObj === null ||
            Array.isArray(pathObj)
        ) {
            return "Invalid Input";
        }

        const {
            root = "",
            dir = "",
            base,
            name = "",
            ext = ""
        } = pathObj;

        let fileName = base;

        if (
            fileName === undefined
        ) {
            fileName = `${name}${ext}`;
        }

        if (
            typeof fileName !== "string" ||
            typeof root !== "string" ||
            typeof dir !== "string"
        ) {
            return "Invalid Input";
        }

        let result;

        if (dir) {
            result = `${dir}${separator}${fileName}`;
        } else {
            result = `${root}${fileName}`;
        }

        operationsRun++;

        return cleanSeparators(result);
    }

    // --- STEP 11: GET FILE EXTENSION ---

    function extname(path) {
        const parsed = parse(path);

        if (typeof parsed === "string") {
            return parsed;
        }

        return parsed.ext;
    }

    // --- STEP 12: GET BASENAME ---

    function basename(path, ext) {
        const parsed = parse(path);

        if (typeof parsed === "string") {
            return parsed;
        }

        let result = parsed.base;

        if (
            ext !== undefined &&
            (
                typeof ext !== "string" ||
                !result.endsWith(ext)
            )
        ) {
            if (typeof ext !== "string") {
                return "Invalid Input";
            }
        }

        if (typeof ext === "string" && ext !== "") {
            if (result.endsWith(ext)) {
                result = result.slice(
                    0,
                    -ext.length
                );
            }
        }

        operationsRun++;

        return result;
    }

    // --- STEP 13: GET DIRECTORY NAME ---

    function dirname(path) {
        const parsed = parse(path);

        if (typeof parsed === "string") {
            return parsed;
        }

        operationsRun++;

        return parsed.dir || ".";
    }

    // --- STEP 14: GENERATE PATH REPORT ---

    function getReport() {
        return {
            platform,
            cwd,
            separator,
            operationsRun
        };
    }

    // --- STEP 15: RETURN PATH ENGINE API ---

    return {
        join,
        resolve,
        relative,
        normalize,
        parse,
        format,
        extname,
        basename,
        dirname,
        isAbsolute,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const pathEngine = createPathEngine({
    platform: "posix",
    cwd: "/app/src",
    separator: "/"
});

console.log(
    pathEngine.join(
        "/app",
        "src",
        "utils",
        "helper.js"
    )
);

console.log(
    pathEngine.join(
        "/app/src",
        "../config",
        "index.js"
    )
);

console.log(
    pathEngine.resolve(
        "../utils",
        "helper.js"
    )
);

console.log(
    pathEngine.relative(
        "/app/src",
        "/app/dist/output.js"
    )
);

console.log(
    pathEngine.normalize(
        "/app//src/../src/./utils"
    )
);

console.log(
    pathEngine.parse(
        "/app/src/utils/helper.js"
    )
);

console.log(
    pathEngine.format({
        root: "/",
        dir: "/app/src",
        base: "index.js"
    })
);

console.log(
    pathEngine.extname(
        "/app/src/index.ts"
    )
);

console.log(
    pathEngine.basename(
        "/app/src/utils/helper.js",
        ".js"
    )
);

console.log(
    pathEngine.dirname(
        "/app/src/utils/helper.js"
    )
);

console.log(
    pathEngine.isAbsolute("/app/src")
);

console.log(
    pathEngine.isAbsolute("./relative")
);

console.log(pathEngine.getReport());