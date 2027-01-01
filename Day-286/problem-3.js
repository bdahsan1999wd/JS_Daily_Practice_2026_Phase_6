// PROBLEM–03: createBufferEngine()

// Logic: Simulates Node.js Buffer operations using number arrays, including encoding, decoding, slicing, comparison, concatenation, Base64, hexadecimal conversion, and operation tracking.

function createBufferEngine(config) {

    // --- STEP 1: VALIDATE CONFIG OBJECT ---

    if (typeof config !== "object" || config === null || Array.isArray(config)) {
        return "Invalid Input";
    }

    const { defaultEncoding, maxBufferSize } = config;

    if (
        !["utf8", "base64", "hex", "ascii"].includes(defaultEncoding) ||
        typeof maxBufferSize !== "number" ||
        !Number.isInteger(maxBufferSize) ||
        maxBufferSize <= 0
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: INITIALIZE PRIVATE ENGINE STATE ---

    let operationsRun = 0;
    let totalBytesProcessed = 0;

    // --- STEP 3: VALIDATE BYTE ARRAY ---

    function isValidBuffer(buffer) {
        return (
            Array.isArray(buffer) &&
            buffer.every(
                byte =>
                    Number.isInteger(byte) &&
                    byte >= 0 &&
                    byte <= 255
            )
        );
    }

    // --- STEP 4: RECORD OPERATION ---

    function recordOperation(bytes = 0) {
        operationsRun++;
        totalBytesProcessed += bytes;
    }

    // --- STEP 5: CREATE BUFFER ---

    function createBuffer(size, fill) {
        if (
            typeof size !== "number" ||
            !Number.isInteger(size) ||
            size < 0 ||
            size > maxBufferSize ||
            typeof fill !== "number" ||
            !Number.isInteger(fill) ||
            fill < 0 ||
            fill > 255
        ) {
            return "Invalid Input";
        }

        const buffer = Array(size).fill(fill);

        recordOperation(size);

        return {
            buffer,
            size,
            fill
        };
    }

    // --- STEP 6: CONVERT STRING TO BUFFER ---

    function fromString(str, encoding = defaultEncoding) {
        if (
            typeof str !== "string" ||
            !["utf8", "base64", "hex", "ascii"].includes(encoding)
        ) {
            return "Invalid Input";
        }

        let bytes;

        if (encoding === "utf8") {
            bytes = Array.from(
                new TextEncoder().encode(str)
            );
        } else if (encoding === "ascii") {
            bytes = Array.from(str).map(char => char.charCodeAt(0) & 0x7f);
        } else if (encoding === "hex") {
            if (!/^[0-9a-fA-F]*$/.test(str) || str.length % 2 !== 0) {
                return "Invalid Input";
            }

            bytes = [];

            for (let i = 0; i < str.length; i += 2) {
                bytes.push(parseInt(str.slice(i, i + 2), 16));
            }
        } else {
            try {
                const binary = atob(str);
                bytes = Array.from(binary).map(char =>
                    char.charCodeAt(0)
                );
            } catch {
                return "Invalid Input";
            }
        }

        if (bytes.length > maxBufferSize) {
            return "Invalid Input";
        }

        recordOperation(bytes.length);

        return {
            buffer: bytes,
            encoding,
            byteLength: bytes.length
        };
    }

    // --- STEP 7: CONVERT BUFFER TO STRING ---

    function toString(buffer, encoding = defaultEncoding) {
        if (
            !isValidBuffer(buffer) ||
            buffer.length > maxBufferSize ||
            !["utf8", "base64", "hex", "ascii"].includes(encoding)
        ) {
            return "Invalid Input";
        }

        let string;

        if (encoding === "utf8") {
            string = new TextDecoder().decode(
                new Uint8Array(buffer)
            );
        } else if (encoding === "ascii") {
            string = String.fromCharCode(...buffer.map(byte => byte & 0x7f));
        } else if (encoding === "hex") {
            string = buffer
                .map(byte => byte.toString(16).padStart(2, "0"))
                .join("");
        } else {
            const binary = String.fromCharCode(...buffer);
            string = btoa(binary);
        }

        recordOperation(buffer.length);

        return {
            string,
            encoding
        };
    }

    // --- STEP 8: CONCATENATE BUFFERS ---

    function concat(buffers) {
        if (
            !Array.isArray(buffers) ||
            buffers.some(buffer => !isValidBuffer(buffer))
        ) {
            return "Invalid Input";
        }

        const buffer = buffers.flat();

        if (buffer.length > maxBufferSize) {
            return "Invalid Input";
        }

        recordOperation(buffer.length);

        return {
            buffer,
            totalSize: buffer.length
        };
    }

    // --- STEP 9: SLICE BUFFER ---

    function slice(buffer, start, end) {
        if (
            !isValidBuffer(buffer) ||
            typeof start !== "number" ||
            typeof end !== "number" ||
            !Number.isInteger(start) ||
            !Number.isInteger(end) ||
            start < 0 ||
            end < start ||
            end > buffer.length
        ) {
            return "Invalid Input";
        }

        const result = buffer.slice(start, end);

        recordOperation(result.length);

        return {
            buffer: result,
            start,
            end,
            size: result.length
        };
    }

    // --- STEP 10: COMPARE TWO BUFFERS ---

    function compare(buf1, buf2) {
        if (!isValidBuffer(buf1) || !isValidBuffer(buf2)) {
            return "Invalid Input";
        }

        const minLength = Math.min(buf1.length, buf2.length);

        for (let i = 0; i < minLength; i++) {
            if (buf1[i] < buf2[i]) {
                recordOperation(buf1.length + buf2.length);
                return -1;
            }

            if (buf1[i] > buf2[i]) {
                recordOperation(buf1.length + buf2.length);
                return 1;
            }
        }

        recordOperation(buf1.length + buf2.length);

        if (buf1.length < buf2.length) {
            return -1;
        }

        if (buf1.length > buf2.length) {
            return 1;
        }

        return 0;
    }

    // --- STEP 11: ENCODE STRING TO BASE64 ---

    function toBase64(str) {
        if (typeof str !== "string") {
            return "Invalid Input";
        }

        const bytes = new TextEncoder().encode(str);

        if (bytes.length > maxBufferSize) {
            return "Invalid Input";
        }

        recordOperation(bytes.length);

        return btoa(
            String.fromCharCode(...bytes)
        );
    }

    // --- STEP 12: DECODE BASE64 TO STRING ---

    function fromBase64(b64) {
        if (typeof b64 !== "string") {
            return "Invalid Input";
        }

        try {
            const binary = atob(b64);
            const bytes = Array.from(binary).map(char =>
                char.charCodeAt(0)
            );

            if (bytes.length > maxBufferSize) {
                return "Invalid Input";
            }

            recordOperation(bytes.length);

            return new TextDecoder().decode(
                new Uint8Array(bytes)
            );
        } catch {
            return "Invalid Input";
        }
    }

    // --- STEP 13: CONVERT BUFFER TO HEX ---

    function toHex(buffer) {
        if (!isValidBuffer(buffer) || buffer.length > maxBufferSize) {
            return "Invalid Input";
        }

        recordOperation(buffer.length);

        return buffer
            .map(byte => byte.toString(16).padStart(2, "0"))
            .join("");
    }

    // --- STEP 14: GENERATE REPORT ---

    function getReport() {
        return {
            defaultEncoding,
            maxSize: maxBufferSize,
            operationsRun,
            totalBytesProcessed
        };
    }

    // --- STEP 15: RETURN BUFFER ENGINE API ---

    return {
        createBuffer,
        fromString,
        toString,
        concat,
        slice,
        compare,
        toBase64,
        fromBase64,
        toHex,
        getReport
    };
}


// --- EXAMPLE USAGE ---

const engine = createBufferEngine({
    defaultEncoding: "utf8",
    maxBufferSize: 1024
});

console.log(engine.createBuffer(4, 0));

console.log(
    engine.fromString("Hello", "utf8")
);

console.log(
    engine.toString(
        [72, 101, 108, 108, 111],
        "utf8"
    )
);

console.log(
    engine.concat([
        [72, 101],
        [108, 108, 111]
    ])
);

console.log(
    engine.slice(
        [72, 101, 108, 108, 111],
        1,
        3
    )
);

console.log(
    engine.compare(
        [1, 2, 3],
        [1, 2, 3]
    )
);

console.log(
    engine.compare(
        [1, 2, 4],
        [1, 2, 3]
    )
);

console.log(engine.toBase64("Hello"));
console.log(engine.fromBase64("SGVsbG8="));

console.log(
    engine.toHex(
        [72, 101, 108, 108, 111]
    )
);

console.log(engine.getReport());