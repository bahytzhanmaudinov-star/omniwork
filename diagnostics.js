// ========================================
// OmniWork v0.9.0
// System Diagnostics Engine
// ========================================

const DiagnosticsEngine = (() => {

    "use strict";

    const VERSION = "1.0.0";

    // Execute Individual Test

    async function executeTest(name, test) {

        const start = performance.now();

        try {

            await test();

            return {

                name,

                status: "PASS",

                duration:
                    Math.round(
                        performance.now() - start
                    ),

                message: "OK"
            };

        } catch (error) {

            return {

                name,

                status: "FAIL",

                duration:
                    Math.round(
                        performance.now() - start
                    ),

                message: error.message
            };
        }
    }

    // Assertion Helper

    function assert(condition, message) {

        if (!condition) {

            throw new Error(message);
        }
    }

    // Browser Storage Test

    function testStorage() {

        const key =
            "omniwork_diagnostics_" +
            Date.now() +
            Math.random().toString(36).slice(2);

        try {

            localStorage.setItem(key, "OK");

            assert(

                localStorage.getItem(key) === "OK",

                "Storage read/write failed."
            );

        } finally {

            localStorage.removeItem(key);
        }
    }

    // Canvas Test

    function testCanvas() {

        const canvas =
            document.createElement("canvas");

        canvas.width = 10;

        canvas.height = 10;

        const context = canvas.getContext("2d");

        assert(
            context,
            "Canvas is unavailable."
        );

        context.fillStyle = "#ffffff";

        context.fillRect(0, 0, 10, 10);

        const pixel = context.getImageData(
            0, 0, 1, 1
        ).data;

        assert(

            pixel[0] === 255 &&
            pixel[3] === 255,

            "Canvas rendering failed."
        );
    }

    // Image Encoding Test

    async function testImageEncoding(format) {

        const canvas =
            document.createElement("canvas");

        canvas.width = 10;

        canvas.height = 10;

        const blob = await new Promise(resolve => {

            canvas.toBlob(
                resolve,
                format,
                0.8
            );
        });

        assert(

            blob &&
            blob.size > 0 &&
            blob.type === format,

            `Encoding failed: ${format}`
        );
    }

    // ZIP Engine Test

    async function testZipEngine() {

        assert(

            typeof ZipEngine !== "undefined",

            "ZIP Engine not loaded."
        );

        const archive = await ZipEngine.createZip([

            {
                name: "diagnostics.txt",

                blob: new Blob(["OmniWork Test"])
            }

        ]);

        assert(

            archive.size > 22,

            "Invalid ZIP archive."
        );

        const bytes = new Uint8Array(
            await archive.arrayBuffer()
        );

        assert(

            bytes[0] === 0x50 &&
            bytes[1] === 0x4B &&
            bytes[2] === 0x03 &&
            bytes[3] === 0x04,

            "Invalid ZIP header."
        );
    }

    // Workflow Engine Test

    function testWorkflowEngine() {

        assert(

            typeof WorkflowEngine !== "undefined",

            "Workflow Engine not loaded."
        );

        const info =
            WorkflowEngine.getEngineInfo();

        assert(

            info.version === "1.0.0",

            "Unexpected workflow engine version."
        );

        const settings =
            WorkflowEngine.validateSettings({

                format: "image/webp",

                quality: 80,

                mode: "fit",

                width: 1200,

                height: 1200,

                preventUpscale: true
            });

        assert(

            settings.width === 1200 &&
            settings.height === 1200 &&
            settings.quality === 80,

            "Workflow validation failed."
        );
    }

    // Invalid Settings Protection

    function testInvalidSettings() {

        let rejected = false;

        try {

            WorkflowEngine.validateSettings({

                format: "invalid",

                quality: -10,

                mode: "exact",

                width: -100,

                height: 0
            });

        } catch (error) {

            rejected = true;
        }

        assert(

            rejected,

            "Invalid settings were accepted."
        );
    }

    // Interface Test

    function testInterface() {

        const requiredElements = [

            "imageInput",

            "outputFormat",

            "quality",

            "compressButton",

            "batchInput",

            "batchProcessButton",

            "downloadZipButton",

            "batchResizeMode",

            "workflowName",

            "saveWorkflowButton",

            "runWorkflowButton",

            "workflowList",

            "updateWorkflowButton"
        ];

        requiredElements.forEach(id => {

            assert(

                document.getElementById(id),

                `Missing interface element: ${id}`
            );
        });
    }

    // Run All Diagnostics

    async function runAll() {

        const tests = [

            ["Browser Storage", testStorage],

            ["Canvas Rendering", testCanvas],

            [
                "JPG Encoding",
                () => testImageEncoding("image/jpeg")
            ],

            [
                "PNG Encoding",
                () => testImageEncoding("image/png")
            ],

            [
                "WebP Encoding",
                () => testImageEncoding("image/webp")
            ],

            ["ZIP Engine", testZipEngine],

            ["Workflow Engine", testWorkflowEngine],

            [
                "Invalid Settings Protection",
                testInvalidSettings
            ],

            ["User Interface", testInterface]
        ];

        const results = [];

        for (const [name, test] of tests) {

            results.push(
                await executeTest(name, test)
            );
        }

        const passed = results.filter(

            result => result.status === "PASS"

        ).length;

        const failed = results.length - passed;

        console.table(results);

        const report = {

            version: VERSION,

            total: results.length,

            passed,

            failed,

            status:
                failed === 0
                    ? "ALL TESTS PASSED"
                    : "TESTS FAILED",

            results
        };

        console.log(
            "OmniWork Diagnostics:",
            report
        );

        return report;
    }

    return Object.freeze({

        runAll
    });

})();
// ========================================
// OmniWork v0.9.1
// Workflow Integration Testing
// ========================================

const IntegrationTests = (() => {

    "use strict";

    async function runAll() {

        const results = [];

        let testId = null;

        const testName =
            "OmniWork Test " + Date.now();

        function assert(condition, message) {

            if (!condition) {
                throw new Error(message);
            }
        }

        function test(name, action) {

            try {

                action();

                results.push({
                    name,
                    status: "PASS",
                    message: "OK"
                });

            } catch (error) {

                results.push({
                    name,
                    status: "FAIL",
                    message: error.message
                });
            }
        }

        const settings = {

            format: "image/webp",

            quality: 80,

            mode: "fit",

            width: 1200,

            height: 1200,

            preventUpscale: true
        };

        try {

            // Test 1: Create Workflow

            test("Create Workflow", () => {

                const workflow =
                    WorkflowEngine.createWorkflow(
                        testName,
                        settings
                    );

                testId = workflow.id;

                assert(
                    testId,
                    "Workflow ID missing."
                );
            });

            // Test 2: Read Workflow

            test("Read Workflow", () => {

                const workflow =
                    WorkflowEngine.getWorkflow(
                        testId
                    );

                assert(
                    workflow &&
                    workflow.name === testName,
                    "Workflow not found."
                );
            });

            // Test 3: Verify Storage

            test("Storage Persistence", () => {

                const workflows =
                    WorkflowEngine.loadWorkflows();

                assert(
                    workflows.some(
                        item => item.id === testId
                    ),
                    "Workflow was not saved."
                );
            });

            // Test 4: Update Workflow

            test("Update Workflow", () => {

                WorkflowEngine.updateWorkflow(

                    testId,

                    testName,

                    {
                        ...settings,
                        quality: 95,
                        width: 1500,
                        height: 1500
                    }
                );

                const updated =
                    WorkflowEngine.getWorkflow(
                        testId
                    );

                assert(

                    updated &&
                    updated.settings.quality === 95 &&
                    updated.settings.width === 1500 &&
                    updated.settings.height === 1500,

                    "Workflow update failed."
                );
            });

            // Test 5: Invalid Settings

            test("Reject Invalid Settings", () => {

                let rejected = false;

                try {

                    WorkflowEngine.validateSettings({

                        ...settings,

                        quality: 150
                    });

                } catch (error) {

                    rejected = true;
                }

                assert(
                    rejected,
                    "Invalid quality accepted."
                );
            });

            // Test 6: Delete Workflow

            test("Delete Workflow", () => {

                assert(

                    testId &&
                    WorkflowEngine.deleteWorkflow(
                        testId
                    ),

                    "Workflow deletion failed."
                );
            });

            // Test 7: Verify Deletion

            test("Verify Deletion", () => {

                assert(

                    testId &&
                    WorkflowEngine.getWorkflow(
                        testId
                    ) === null,

                    "Deleted workflow still exists."
                );
            });

        } finally {

            // Remove only the test workflow

            if (testId) {

                try {

                    if (
                        WorkflowEngine.getWorkflow(
                            testId
                        )
                    ) {

                        WorkflowEngine.deleteWorkflow(
                            testId
                        );
                    }

                } catch (error) {

                    console.error(
                        "Test cleanup failed:",
                        error
                    );

                    results.push({
                        name: "Test Cleanup",
                        status: "FAIL",
                        message: error.message
                    });
                }
            }
        }

        const passed = results.filter(

            item => item.status === "PASS"

        ).length;

        const failed = results.length - passed;

        console.table(results);

        const report = {

            total: results.length,

            passed,

            failed,

            status: failed === 0
                ? "ALL INTEGRATION TESTS PASSED"
                : "INTEGRATION TESTS FAILED"
        };

        console.log(
            "OmniWork Integration Report:",
            report
        );

        return report;
    }

    return Object.freeze({
        runAll
    });

})();
window.IntegrationTests = IntegrationTests;

console.log("Integration Tests v0.9.1 loaded");