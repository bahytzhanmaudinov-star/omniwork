// OmniWork v0.9.6
// Image Engine Automated Tests

const ImageTests = (() => {

    "use strict";

    async function createTestImage() {

        const canvas = document.createElement("canvas");

        canvas.width = 800;
        canvas.height = 600;

        const context = canvas.getContext("2d");

        context.fillStyle = "#2563eb";
        context.fillRect(0, 0, 800, 600);

        return new Promise((resolve, reject) => {

            canvas.toBlob(blob => {

                canvas.width = 0;
                canvas.height = 0;

                if (!blob) {
                    reject(new Error("Test image creation failed."));
                    return;
                }

                resolve(blob);

            }, "image/png");
        });
    }

    function assert(condition, message) {

        if (!condition) {
            throw new Error(message);
        }
    }

    async function runAll() {

        const results = [];

        const file = await createTestImage();

        async function test(name, action) {

            try {

                await action();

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

        for (const format of [
            "image/jpeg",
            "image/png",
            "image/webp"
        ]) {

            await test(`Encode ${format}`, async () => {

                const result = await ImageEngine.process(file, {
                    format,
                    quality: 80
                });

                assert(
                    result.blob.type === format,
                    "Incorrect format"
                );

                assert(
                    result.blob.size > 0,
                    "Empty output"
                );

                const decoded = await ImageEngine.loadImage(
                    result.blob
                );

                assert(
                    decoded.naturalWidth === 800 &&
                    decoded.naturalHeight === 600,
                    "Incorrect output dimensions"
                );
            });
        }

        await test("Exact Resize", async () => {

            const result = await ImageEngine.process(file, {
                mode: "exact",
                width: 400,
                height: 300
            });

            assert(
                result.width === 400 &&
                result.height === 300,
                "Incorrect dimensions"
            );
        });

        await test("Fit Resize", async () => {

            const result = await ImageEngine.process(file, {
                mode: "fit",
                width: 400,
                height: 400
            });

            assert(
                result.width === 400 &&
                result.height === 300,
                "Incorrect aspect ratio"
            );
        });

        await test("Prevent Upscale", async () => {

            const result = await ImageEngine.process(file, {
                mode: "fit",
                width: 1600,
                height: 1200,
                preventUpscale: true
            });

            assert(
                result.width === 800 &&
                result.height === 600,
                "Unexpected upscale"
            );
        });

        await test("Reject Invalid Format", async () => {

            let rejected = false;

            try {

                await ImageEngine.process(file, {
                    format: "invalid"
                });

            } catch {

                rejected = true;
            }

            assert(rejected, "Invalid format accepted");
        });

        await test("Reject Invalid Quality", async () => {

            let rejected = false;

            try {

                await ImageEngine.process(file, {
                    quality: 150
                });

            } catch {

                rejected = true;
            }

            assert(rejected, "Invalid quality accepted");
        });
// Additional Safety Tests

        async function expectError(action, message) {

            try {
                await action();
            } catch {
                return;
            }

            throw new Error(message);
        }

        await test("Reject Empty File", async () => {

            const empty = new Blob([], {
                type: "image/png"
            });

            await expectError(
                () => ImageEngine.process(empty),
                "Empty file accepted"
            );
        });

        await test("Reject Corrupted Image", async () => {

            const corrupted = new Blob(
                ["Invalid image content"],
                { type: "image/png" }
            );

            await expectError(
                () => ImageEngine.process(corrupted),
                "Corrupted image accepted"
            );
        });

        await test("Reject Unsupported File", async () => {

            const text = new Blob(
                ["OmniWork"],
                { type: "text/plain" }
            );

            await expectError(
                () => ImageEngine.process(text),
                "Unsupported file accepted"
            );
        });

        await test("Reject Invalid Dimensions", async () => {

            await expectError(
                () => ImageEngine.process(file, {
                    mode: "exact",
                    width: 0,
                    height: 500
                }),
                "Invalid dimensions accepted"
            );
        });

        await test("Reject Excessive Resolution", async () => {

            await expectError(
                () => ImageEngine.process(file, {
                    mode: "exact",
                    width: 10000,
                    height: 10000
                }),
                "Excessive resolution accepted"
            );
        });

        await test("Reject Invalid Resize Mode", async () => {

            await expectError(
                () => ImageEngine.process(file, {
                    mode: "invalid"
                }),
                "Invalid resize mode accepted"
            );
        });
        const passed = results.filter(
            result => result.status === "PASS"
        ).length;

        const report = {
            total: results.length,
            passed,
            failed: results.length - passed
        };

        console.table(results);
        console.log("Image Engine Test Report:", report);

        return report;
    }

    return Object.freeze({
        runAll
    });

})();

console.log("OmniWork Image Tests ready.");