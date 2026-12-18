// ========================================
// OmniWork v0.9.2
// Independent Image Processing Engine
// ========================================

const ImageEngine = (() => {

    "use strict";

    const VERSION = "1.0.0";

    const LIMITS = Object.freeze({
        maxFileSize: 20 * 1024 * 1024,
        maxDimension: 10000,
        maxPixels: 24000000
    });

    const FORMATS = Object.freeze([
        "image/jpeg",
        "image/png",
        "image/webp"
    ]);

    // Validate Input File

    function validateFile(file) {

        if (!(file instanceof Blob)) {
            throw new Error("Invalid image file.");
        }

        if (!FORMATS.includes(file.type)) {
            throw new Error("Unsupported image format.");
        }

        if (file.size === 0) {
            throw new Error("Image file is empty.");
        }

        if (file.size > LIMITS.maxFileSize) {
            throw new Error("Maximum file size is 20 MB.");
        }
    }

    // Validate Dimensions

    function validateDimensions(width, height) {

        if (
            !Number.isInteger(width) ||
            !Number.isInteger(height) ||
            width < 1 ||
            height < 1 ||
            width > LIMITS.maxDimension ||
            height > LIMITS.maxDimension
        ) {
            throw new Error("Invalid image dimensions.");
        }

        if (width * height > LIMITS.maxPixels) {
            throw new Error(
                "Maximum resolution is 24 megapixels."
            );
        }
    }

    // Load Image

    async function loadImage(file) {

        validateFile(file);

        const url = URL.createObjectURL(file);

        try {

            const image = new Image();

            await new Promise((resolve, reject) => {

                image.onload = resolve;

                image.onerror = () => {
                    reject(new Error(
                        "Unable to decode image."
                    ));
                };

                image.src = url;
            });

            validateDimensions(
                image.naturalWidth,
                image.naturalHeight
            );

            return image;

        } finally {

            URL.revokeObjectURL(url);
        }
    }

    // Calculate Output Dimensions

    function calculateDimensions(
        originalWidth,
        originalHeight,
        config = {}
    ) {

        validateDimensions(
            originalWidth,
            originalHeight
        );

        const mode = config.mode || "original";

        if (mode === "original") {

            return {
                width: originalWidth,
                height: originalHeight
            };
        }

        if (!["fit", "exact"].includes(mode)) {
            throw new Error("Invalid resize mode.");
        }

        const width = config.width;
        const height = config.height;

        if (
            !Number.isInteger(width) ||
            !Number.isInteger(height) ||
            width < 1 ||
            height < 1 ||
            width > LIMITS.maxDimension ||
            height > LIMITS.maxDimension
        ) {
            throw new Error("Invalid resize dimensions.");
        }

        if (mode === "exact") {

            validateDimensions(width, height);

            return { width, height };
        }

        let scale = Math.min(
            width / originalWidth,
            height / originalHeight
        );

        if (config.preventUpscale) {
            scale = Math.min(scale, 1);
        }

        const result = {

            width: Math.max(
                1,
                Math.round(originalWidth * scale)
            ),

            height: Math.max(
                1,
                Math.round(originalHeight * scale)
            )
        };

        validateDimensions(
            result.width,
            result.height
        );

        return result;
    }

    // Encode Image

    function encodeImage(canvas, format, quality) {

        return new Promise((resolve, reject) => {

            canvas.toBlob(blob => {

                if (!blob || blob.type !== format) {

                    reject(new Error(
                        "Image encoding failed."
                    ));

                    return;
                }

                resolve(blob);

            }, format, quality);
        });
    }

    // Main Processing Function

    async function process(file, options = {}) {

        const format =
            options.format ?? "image/jpeg";

        const quality =
            options.quality ?? 80;

        if (!FORMATS.includes(format)) {
            throw new Error("Invalid output format.");
        }

        if (
            !Number.isFinite(quality) ||
            quality < 10 ||
            quality > 100
        ) {
            throw new Error("Invalid image quality.");
        }

        const start = performance.now();

        const image = await loadImage(file);

        const dimensions = calculateDimensions(
            image.naturalWidth,
            image.naturalHeight,
            options
        );

        const { width, height } = dimensions;

        const canvas = document.createElement("canvas");

        try {

            canvas.width = width;
            canvas.height = height;

            const context = canvas.getContext("2d");

            if (!context) {
                throw new Error("Canvas unavailable.");
            }

            if (format === "image/jpeg") {

                context.fillStyle = "#ffffff";

                context.fillRect(
                    0, 0, width, height
                );
            }

            context.imageSmoothingEnabled = true;
            context.imageSmoothingQuality = "high";

            context.drawImage(
                image,
                0,
                0,
                width,
                height
            );

            const blob = await encodeImage(
                canvas,
                format,
                quality / 100
            );

            return {

                blob,

                format,

                width,

                height,

                originalSize: file.size,

                outputSize: blob.size,

                savedPercent:
                    (1 - blob.size / file.size) * 100,

                duration: Math.round(
                    performance.now() - start
                )
            };

        } finally {

            canvas.width = 0;
            canvas.height = 0;
        }
    }

    // Engine Information

    function getEngineInfo() {

        return {

            name: "OmniWork Image Engine",

            version: VERSION,

            formats: [...FORMATS],

            limits: { ...LIMITS },

            processing: "Local browser"
        };
    }

    return Object.freeze({

        validateFile,

        validateDimensions,

        loadImage,

        calculateDimensions,

        process,

        getEngineInfo
    });

})();

console.log("OmniWork Image Engine ready.");