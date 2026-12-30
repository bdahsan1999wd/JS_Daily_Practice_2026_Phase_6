// PROBLEM–03: createDatabaseIntegrationTester()

// Logic: Creates an in-memory database integration tester that simulates CRUD operations, transactions, relations, queries, and constraints.

function createDatabaseIntegrationTester(config) {
    
    // --- STEP 1: VALIDATE CONFIG OBJECT ---
    if (
        typeof config !== "object" ||
        config === null ||
        Array.isArray(config)
    ) {
        return "Invalid Input";
    }

    const {
        dbName,
        tables,
        transactionSupport
    } = config;

    if (
        typeof dbName !== "string" ||
        !dbName.trim() ||
        !Array.isArray(tables) ||
        tables.length === 0 ||
        typeof transactionSupport !== "boolean"
    ) {
        return "Invalid Input";
    }

    // --- STEP 2: VALIDATE TABLE DEFINITIONS ---
    if (
        !tables.every(table =>
            table &&
            typeof table.name === "string" &&
            table.name.trim() &&
            typeof table.schema === "object" &&
            table.schema !== null &&
            !Array.isArray(table.schema) &&
            Array.isArray(table.seedData)
        )
    ) {
        return "Invalid Input";
    }

    // --- STEP 3: CREATE IN-MEMORY DATABASE ---
    const database = {};

    for (const table of tables) {
        database[table.name] =
            table.seedData.map(record => ({
                ...record
            }));
    }

    const tableNames = tables.map(
        table => table.name
    );

    const history = [];

    // --- STEP 4: CREATE DEEP CLONE HELPER ---
    const clone = value => {
        try {
            return JSON.parse(JSON.stringify(value));
        } catch {
            return value;
        }
    };

    // --- STEP 5: CREATE DEEP EQUALITY HELPER ---
    const isEqual = (a, b) => {
        try {
            return JSON.stringify(a) === JSON.stringify(b);
        } catch {
            return Object.is(a, b);
        }
    };

    // --- STEP 6: FIND TABLE ---
    const getTable = tableName => {
        if (!tableNames.includes(tableName)) {
            return null;
        }

        return database[tableName];
    };

    // --- STEP 7: EXECUTE DATABASE OPERATION ---
    const executeOperation = (
        tableName,
        operation
    ) => {
        const table = getTable(tableName);

        if (!table || !operation) {
            throw new Error("Invalid database operation");
        }

        const {
            type,
            data
        } = operation;

        if (
            !["create", "read", "update", "delete"]
                .includes(type)
        ) {
            throw new Error("Invalid operation type");
        }

        // --- CREATE ---
        if (type === "create") {
            if (
                data &&
                data.id !== undefined &&
                table.some(record =>
                    record.id === data.id
                )
            ) {
                throw new Error("Duplicate id");
            }

            const newRecord = {
                ...data
            };

            table.push(newRecord);

            return clone(newRecord);
        }

        // --- READ ---
        if (type === "read") {
            const record = table.find(record =>
                Object.keys(data || {}).every(
                    key => record[key] === data[key]
                )
            );

            return record
                ? clone(record)
                : null;
        }

        // --- UPDATE ---
        if (type === "update") {
            const index = table.findIndex(
                record => record.id === data.id
            );

            if (index === -1) {
                throw new Error("Record not found");
            }

            table[index] = {
                ...table[index],
                ...data
            };

            return clone(table[index]);
        }

        // --- DELETE ---
        if (type === "delete") {
            const index = table.findIndex(
                record => record.id === data.id
            );

            if (index === -1) {
                return {
                    deleted: false
                };
            }

            table.splice(index, 1);

            return {
                deleted: true
            };
        }
    };

    // --- STEP 8: BUILD PUBLIC API ---
    return {
        testCRUD(
            testName,
            tableName,
            operations
        ) {
            // --- STEP 9: VALIDATE CRUD INPUT ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !tableNames.includes(tableName) ||
                !Array.isArray(operations) ||
                operations.length === 0
            ) {
                return "Invalid Input";
            }

            let failedAt = null;

            for (
                let index = 0;
                index < operations.length;
                index++
            ) {
                const operation = operations[index];

                try {
                    const actual =
                        executeOperation(
                            tableName,
                            operation
                        );

                    if (
                        Object.prototype.hasOwnProperty.call(
                            operation,
                            "expectedResult"
                        ) &&
                        !isEqual(
                            actual,
                            operation.expectedResult
                        )
                    ) {
                        failedAt = index + 1;
                        break;
                    }
                } catch {
                    failedAt = index + 1;
                    break;
                }
            }

            const result = {
                passed: failedAt === null,
                testName,
                operations: operations.length,
                failedAt,
                finalState: clone(
                    database[tableName]
                )
            };

            history.push({
                ...result,
                type: "crud"
            });

            return result;
        },

        testTransaction(
            testName,
            operations,
            shouldCommit
        ) {
            // --- STEP 10: VALIDATE TRANSACTION INPUT ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !Array.isArray(operations) ||
                operations.length === 0 ||
                typeof shouldCommit !== "boolean"
            ) {
                return "Invalid Input";
            }

            if (!transactionSupport) {
                return "Invalid Input";
            }

            const snapshot = clone(database);

            let operationFailed = false;

            for (const operation of operations) {
                try {
                    executeOperation(
                        Object.keys(database)[0],
                        operation
                    );
                } catch {
                    operationFailed = true;
                    break;
                }
            }

            let committed = false;
            let rolledBack = false;

            if (
                shouldCommit &&
                !operationFailed
            ) {
                committed = true;
            } else {
                Object.keys(database).forEach(
                    tableName => {
                        database[tableName] =
                            clone(
                                snapshot[tableName]
                            );
                    }
                );

                rolledBack = true;
            }

            const result = {
                passed:
                    shouldCommit
                        ? committed && !operationFailed
                        : rolledBack,
                testName,
                committed,
                rolledBack,
                finalState: clone(
                    database[
                        Object.keys(database)[0]
                    ]
                )
            };

            history.push({
                ...result,
                type: "transaction"
            });

            return result;
        },

        testRelations(
            testName,
            parentTable,
            childTable,
            relationFn
        ) {
            // --- STEP 11: VALIDATE RELATION INPUT ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !tableNames.includes(parentTable) ||
                !tableNames.includes(childTable) ||
                typeof relationFn !== "function"
            ) {
                return "Invalid Input";
            }

            const parents =
                database[parentTable];

            const children =
                database[childTable];

            const parentRecord =
                parents[0] || null;

            let childRecords = [];

            if (parentRecord) {
                childRecords = children.filter(
                    child =>
                        relationFn(
                            parentRecord,
                            child
                        )
                );
            }

            const relationValid =
                parentRecord !== null &&
                childRecords.length > 0;

            return {
                passed: relationValid,
                testName,
                parentRecord,
                childRecords,
                relationValid
            };
        },

        testQuery(
            testName,
            queryFn,
            expectedResults
        ) {
            // --- STEP 12: VALIDATE QUERY INPUT ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                typeof queryFn !== "function" ||
                !Array.isArray(expectedResults)
            ) {
                return "Invalid Input";
            }

            let actual;

            try {
                actual = queryFn(
                    clone(database)
                );
            } catch {
                actual = [];
            }

            const actualArray = Array.isArray(actual)
                ? actual
                : [actual];

            const passed = isEqual(
                actualArray,
                expectedResults
            );

            return {
                passed,
                testName,
                query: "Custom Query",
                expected: expectedResults,
                actual: actualArray,
                matchCount: actualArray.filter(
                    item =>
                        expectedResults.some(
                            expected =>
                                isEqual(
                                    item,
                                    expected
                                )
                        )
                ).length
            };
        },

        testConstraints(
            testName,
            tableName,
            violations
        ) {
            // --- STEP 13: VALIDATE CONSTRAINT INPUT ---
            if (
                typeof testName !== "string" ||
                !testName.trim() ||
                !tableNames.includes(tableName) ||
                !Array.isArray(violations) ||
                !violations.every(
                    violation =>
                        violation &&
                        [
                            "unique",
                            "notNull",
                            "foreign"
                        ].includes(
                            violation.type
                        )
                )
            ) {
                return "Invalid Input";
            }

            const table =
                database[tableName];

            const enforced = [];

            for (const violation of violations) {
                let violated = false;

                if (violation.type === "unique") {
                    const ids = table.map(
                        record => record.id
                    );

                    violated =
                        new Set(ids).size !== ids.length;
                }

                if (violation.type === "notNull") {
                    violated =
                        violation.data === null ||
                        violation.data === undefined;
                }

                if (violation.type === "foreign") {
                    violated = false;
                }

                enforced.push({
                    type: violation.type,
                    enforced: !violated
                });
            }

            const violated =
                enforced.some(
                    item => !item.enforced
                );

            return {
                passed: !violated,
                testName,
                violated,
                enforced
            };
        },

        getReport() {
            const totalTests = history.length;
            const passed = history.filter(
                item => item.passed
            ).length;

            const crudTests = history.filter(
                item => item.type === "crud"
            ).length;

            const transactionTests =
                history.filter(
                    item =>
                        item.type === "transaction"
                ).length;

            return {
                dbName,
                totalTests,
                tables: [...tableNames],
                crudTests,
                transactionTests,
                passRate:
                    totalTests === 0
                        ? "0.00%"
                        : `${(
                              (passed / totalTests) *
                              100
                          ).toFixed(2)}%`
            };
        }
    };
}

// --- EXAMPLE USAGE ---

const databaseTester =
    createDatabaseIntegrationTester({
        dbName: "TestDB",

        tables: [
            {
                name: "users",
                schema: {
                    id: "number",
                    name: "string",
                    email: "string"
                },
                seedData: [
                    {
                        id: 1,
                        name: "Rahim",
                        email: "r@mail.com"
                    }
                ]
            }
        ],

        transactionSupport: true
    });

console.log(
    databaseTester.testCRUD(
        "users full CRUD",
        "users",
        [
            {
                type: "create",
                data: {
                    id: 2,
                    name: "Karim",
                    email: "k@mail.com"
                },
                expectedResult: {
                    id: 2,
                    name: "Karim",
                    email: "k@mail.com"
                }
            },
            {
                type: "read",
                data: {
                    id: 2
                },
                expectedResult: {
                    id: 2,
                    name: "Karim",
                    email: "k@mail.com"
                }
            },
            {
                type: "update",
                data: {
                    id: 2,
                    name: "Karim Updated"
                },
                expectedResult: {
                    id: 2,
                    name: "Karim Updated",
                    email: "k@mail.com"
                }
            },
            {
                type: "delete",
                data: {
                    id: 2
                },
                expectedResult: {
                    deleted: true
                }
            }
        ]
    )
);

console.log(
    databaseTester.testTransaction(
        "rollback on failure",
        [
            {
                type: "create",
                data: {
                    id: 3,
                    name: "Jamal",
                    email: "j@mail.com"
                }
            },
            {
                type: "create",
                data: {
                    id: 1,
                    name: "Duplicate"
                }
            }
        ],
        false
    )
);

console.log(databaseTester.getReport());