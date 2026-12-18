"use strict";

// OmniWork v0.3.0
// Image Processing Engine

const imageInput = document.getElementById("imageInput");
const imageInfo = document.getElementById("imageInfo");

const outputFormat = document.getElementById("outputFormat");
const formatInfo = document.getElementById("formatInfo");

const quality = document.getElementById("quality");
const qualityValue = document.getElementById("qualityValue");

const imageWidth = document.getElementById("imageWidth");
const imageHeight = document.getElementById("imageHeight");

const keepRatio = document.getElementById("keepRatio");
const resetDimensions = document.getElementById("resetDimensions");

const compressButton = document.getElementById("compressButton");
const imageStatus = document.getElementById("status");

const preview = document.getElementById("preview");
const downloadButton = document.getElementById("downloadButton");

// Application State

let selectedFile = null;
let originalImage = null;

let originalWidth = 0;
let originalHeight = 0;
let aspectRatio = 1;

let resultUrl = null;
let isProcessing = false;
let selectionId = 0;

// Supported Formats

const formats = {
    "image/jpeg": {
        name: "JPG",
        extension: "jpg",
        description: "Adjustable quality. Transparent areas become white."
    },

    "image/png": {
        name: "PNG",
        extension: "png",
        description: "Lossless encoding with transparency support."
    },

    "image/webp": {
        name: "WebP",
        extension: "webp",
        description: "Modern compression with transparency support."
    }
};

// File Size Formatter

function formatSize(bytes) {

    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(2)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Clear Previous Result

function clearResult() {

    preview.hidden = true;
    downloadButton.hidden = true;

    preview.removeAttribute("src");
    downloadButton.removeAttribute("href");

    if (resultUrl) {
        URL.revokeObjectURL(resultUrl);
        resultUrl = null;
    }
}

// Interface Controls

function setControls(enabled) {

    imageWidth.disabled = !enabled;
    imageHeight.disabled = !enabled;

    keepRatio.disabled = !enabled;
    resetDimensions.disabled = !enabled;

    compressButton.disabled = !enabled;
}

// Update Format Settings

function updateFormatSettings() {

    const format = formats[outputFormat.value];

    formatInfo.textContent = format.description;

    const isPNG = outputFormat.value === "image/png";

    quality.disabled = isPNG || isProcessing;

    qualityValue.textContent = isPNG
        ? "Lossless"
        : `${quality.value}%`;
}

// Load Image

function loadImage(file) {

    return new Promise((resolve, reject) => {

        const image = new Image();
        const url = URL.createObjectURL(file);

        image.onload = () => {
            URL.revokeObjectURL(url);
            resolve(image);
        };

        image.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Unable to read image."));
        };

        image.src = url;
    });
}

// Format Selection

outputFormat.addEventListener("change", () => {

    updateFormatSettings();

    clearResult();

    imageStatus.textContent = "";
});

// Quality Selection

quality.addEventListener("input", () => {

    updateFormatSettings();

    clearResult();

    imageStatus.textContent = "";
});

// Image Upload

imageInput.addEventListener("change", async () => {

    const currentSelection = ++selectionId;

    clearResult();
    setControls(false);

    selectedFile = null;
    originalImage = null;

    imageWidth.value = "";
    imageHeight.value = "";

    imageInfo.textContent = "";
    imageStatus.textContent = "";

    const file = imageInput.files[0];

    if (!file) {
        imageStatus.textContent = "No image selected.";
        return;
    }

    if (!formats[file.type]) {
        imageStatus.textContent = "Unsupported image format.";
        return;
    }

    if (file.size > 20 * 1024 * 1024) {
        imageStatus.textContent = "Maximum file size is 20 MB.";
        return;
    }

    try {

        imageStatus.textContent = "Loading image...";

        const image = await loadImage(file);

        if (currentSelection !== selectionId) {
            return;
        }

        if (
            image.width > 10000 ||
            image.height > 10000 ||
            image.width * image.height > 24000000
        ) {
            throw new Error("Image dimensions are too large.");
        }

        selectedFile = file;
        originalImage = image;

        originalWidth = image.width;
        originalHeight = image.height;

        aspectRatio = originalWidth / originalHeight;

        imageWidth.value = originalWidth;
        imageHeight.value = originalHeight;

        imageInfo.textContent =
            `Original: ${formats[file.type].name} | ` +
            `${originalWidth} × ${originalHeight} px | ` +
            formatSize(file.size);

        imageStatus.textContent = "Image ready.";

        setControls(true);

    } catch (error) {

        if (currentSelection !== selectionId) {
            return;
        }

        imageStatus.textContent = error.message;
    }
});

// Width Control

imageWidth.addEventListener("input", () => {

    clearResult();

    imageStatus.textContent = "";

    if (!originalImage || !keepRatio.checked) {
        return;
    }

    const width = Number(imageWidth.value);

    if (width > 0 && Number.isFinite(width)) {

        imageHeight.value = Math.max(
            1,
            Math.round(width / aspectRatio)
        );
    }
});

// Height Control

imageHeight.addEventListener("input", () => {

    clearResult();

    imageStatus.textContent = "";

    if (!originalImage || !keepRatio.checked) {
        return;
    }

    const height = Number(imageHeight.value);

    if (height > 0 && Number.isFinite(height)) {

        imageWidth.value = Math.max(
            1,
            Math.round(height * aspectRatio)
        );
    }
});

// Aspect Ratio

keepRatio.addEventListener("change", () => {

    if (keepRatio.checked && originalImage) {

        const width = Number(imageWidth.value);

        if (width > 0 && Number.isFinite(width)) {

            imageHeight.value = Math.max(
                1,
                Math.round(width / aspectRatio)
            );
        }
    }

    clearResult();

    imageStatus.textContent = "";
});

// Reset Dimensions

resetDimensions.addEventListener("click", () => {

    if (!originalImage) {
        return;
    }

    imageWidth.value = originalWidth;
    imageHeight.value = originalHeight;

    clearResult();

    imageStatus.textContent = "Original dimensions restored.";
});



// Main Processing Engine
// OmniWork v0.9.4 - Unified Image Engine

async function processImage() {

    if (
        !selectedFile ||
        !originalImage ||
        isProcessing ||
        batchProcessing ||
        zipCreating ||
        workflowRunning
    ) {
        return;
    }

    clearResult();

    const file = selectedFile;

    const options = {
        format: outputFormat.value,
        quality: Number(quality.value),
        mode: "exact",
        width: Number(imageWidth.value),
        height: Number(imageHeight.value)
    };

    isProcessing = true;

    setControls(false);

    imageInput.disabled = true;
    outputFormat.disabled = true;
    batchInput.disabled = true;
    batchProcessButton.disabled = true;
    clearBatchButton.disabled = true;
    downloadZipButton.disabled = true;

    updateFormatSettings();
    updateWorkflowRunButton();

    compressButton.textContent = "Processing...";

    imageStatus.textContent = "Processing your image...";

    try {

        const result = await ImageEngine.process(
            file,
            options
        );

        const format = formats[result.format];

        // Generate preview

        resultUrl = URL.createObjectURL(
            result.blob
        );

        preview.src = resultUrl;

        await preview.decode();
        
        preview.hidden = false;

        // Generate download

        const originalName = file.name.replace(
            /\.[^.]+$/,
            ""
        );

        downloadButton.href = resultUrl;

        downloadButton.download =
            `omniwork-${result.width}x${result.height}-` +
            `${originalName}.${format.extension}`;

        downloadButton.hidden = false;

        // Processing statistics

        const difference = result.savedPercent;

        const sizeResult = difference >= 0

            ? `Saved: ${difference.toFixed(1)}%`

            : `Size increased: ${Math.abs(difference).toFixed(1)}%`;

        imageStatus.textContent =
            `Output: ${format.name} | ` +
            `${result.width} × ${result.height} px | ` +
            `${formatSize(result.outputSize)} | ` +
            `${sizeResult} | ` +
            `${result.duration} ms`;
            // NotificationEngine.success(
            //     "Image processed successfully."
            // );

    } catch (error) {

        const message =
            error.message || "Image processing failed.";

        imageStatus.textContent = message;

        NotificationEngine.error(message);
    } finally {

        isProcessing = false;

        imageInput.disabled = false;
        outputFormat.disabled = false;
        batchInput.disabled = false;

        batchProcessButton.disabled =
            batchFiles.length === 0;

        clearBatchButton.disabled =
            batchFiles.length === 0;

        updateFormatSettings();

        setControls(Boolean(originalImage));

        compressButton.textContent = "Process Image";

        updateZipInfo();

        updateWorkflowRunButton();
    }
}

compressButton.addEventListener(
    "click",
    processImage
);

window.addEventListener(
    "pagehide",
    clearResult
);

setControls(false);

updateFormatSettings();
// ========================================
// OmniWork v0.4.0
// Batch Processing Engine
// ========================================

const batchInput = document.getElementById("batchInput");

const batchInfo = document.getElementById("batchInfo");

const batchFileList = document.getElementById("batchFileList");

const batchProcessButton = document.getElementById(
    "batchProcessButton"
);

const batchProgress = document.getElementById("batchProgress");

const batchStatus = document.getElementById("batchStatus");

const batchResults = document.getElementById("batchResults");

const clearBatchButton = document.getElementById(
    "clearBatchButton"
);

// Batch Application State

let batchFiles = [];
let batchResultUrls = [];
let batchProcessing = false;

const MAX_BATCH_FILES = 20;

const MAX_BATCH_SIZE = 100 * 1024 * 1024;

// Clear Batch Results

function clearBatchResults() {

    batchResultUrls.forEach(url => {
        URL.revokeObjectURL(url);
    });

    batchResultUrls = [];

    batchResults.replaceChildren();

    batchProgress.value = 0;
    batchProgress.hidden = true;

    batchStatus.textContent = "";
}

// Display Selected Files

function renderBatchFiles() {

    batchFileList.replaceChildren();

    let totalSize = 0;

    batchFiles.forEach(file => {

        totalSize += file.size;

        const item = document.createElement("div");

        item.className = "batch-file";

        const name = document.createElement("span");

        name.className = "batch-file-name";

        name.textContent = file.name;

        const size = document.createElement("span");

        size.className = "batch-file-size";

        size.textContent = formatSize(file.size);

        item.append(name, size);

        batchFileList.appendChild(item);
    });

    batchInfo.textContent = batchFiles.length

        ? `${batchFiles.length} images selected | ` +
          formatSize(totalSize)

        : "No images selected.";

    batchProcessButton.disabled = batchFiles.length === 0;

    clearBatchButton.disabled = batchFiles.length === 0;
}

// Batch File Selection

batchInput.addEventListener("change", () => {

    if (batchProcessing) {
        return;
    }

    clearBatchResults();

    batchFiles = [];

    const files = Array.from(batchInput.files);

    if (files.length > MAX_BATCH_FILES) {

        batchInput.value = "";

        renderBatchFiles();

        batchStatus.textContent =
            "Maximum 20 images per batch.";

        return;
    }

    let totalSize = 0;

    let rejectedFiles = 0;

    for (const file of files) {

        if (
            !formats[file.type] ||
            file.size > 20 * 1024 * 1024
        ) {

            rejectedFiles++;

            continue;
        }

        totalSize += file.size;

        batchFiles.push(file);
    }

    if (totalSize > MAX_BATCH_SIZE) {

        batchFiles = [];

        batchInput.value = "";

        renderBatchFiles();

        batchStatus.textContent =
            "Maximum total batch size is 100 MB.";

        return;
    }

    renderBatchFiles();

    if (rejectedFiles > 0) {

        batchStatus.textContent =
            `${rejectedFiles} unsupported or oversized files skipped.`;
    }
});

// Create Batch Result Card

function addBatchResult(
    file,
    blob,
    width,
    height,
    format,
    index
) {

    const url = URL.createObjectURL(blob);

    batchResultUrls.push(url);

    const result = document.createElement("div");

    result.className = "batch-result";

    const title = document.createElement("h4");

    title.textContent = file.name;

    const details = document.createElement("p");

    const difference =
        (1 - blob.size / file.size) * 100;

    const sizeResult = difference >= 0

        ? `Saved: ${difference.toFixed(1)}%`

        : `Size increased: ${Math.abs(difference).toFixed(1)}%`;

    details.textContent =
        `${format.name} | ` +
        `${width} × ${height} px | ` +
        `${formatSize(blob.size)} | ` +
        sizeResult;

    const download = document.createElement("a");

    download.className = "batch-download";

    download.href = url;

    const originalName = file.name.replace(
        /\.[^.]+$/,
        ""
    );

    download.download =
        `omniwork-${index + 1}-` +
        `${originalName}.${format.extension}`;

    download.textContent = "Download Image";

    result.append(title, details, download);

    batchResults.appendChild(result);
}

// Display Processing Error

function addBatchError(file, message) {

    const result = document.createElement("div");

    result.className = "batch-result batch-error";

    const title = document.createElement("h4");

    title.textContent = file.name;

    const details = document.createElement("p");

    details.textContent = message;

    result.append(title, details);

    batchResults.appendChild(result);
}

// Process Individual Batch Image



// Main Batch Processing Function

async function processBatch() {

    if (
        batchProcessing ||
        isProcessing ||
        batchFiles.length === 0
    ) {
        return;
    }

    clearBatchResults();

    batchProcessing = true;

    batchInput.disabled = true;
    batchProcessButton.disabled = true;
    clearBatchButton.disabled = true;

    imageInput.disabled = true;
    outputFormat.disabled = true;
    quality.disabled = true;

    setControls(false);

    batchProgress.hidden = false;

    batchProcessButton.textContent =
        "Processing Images...";

    const mimeType = outputFormat.value;

    const imageQuality = Number(quality.value) / 100;

    const total = batchFiles.length;

    let successful = 0;
    let failed = 0;

    try {

        for (let i = 0; i < total; i++) {

            const file = batchFiles[i];

            batchStatus.textContent =
                `Processing ${i + 1} of ${total}: ${file.name}`;

            try {

                await processBatchImage(
                    file,
                    mimeType,
                    imageQuality,
                    i
                );

                successful++;

            } catch (error) {

                failed++;

                addBatchError(
                    file,
                    error.message || "Processing failed."
                );
            }

            batchProgress.value =
                ((i + 1) / total) * 100;
        }

        batchStatus.textContent =
            `Completed: ${successful} successful, ` +
            `${failed} failed.`;
            if (failed === 0) {

                NotificationEngine.success(
                    `${successful} images processed successfully.`
                );

            } else if (successful === 0) {

                NotificationEngine.error(
                    "Image processing failed."
                );

            } else {

                NotificationEngine.warning(
                    `${successful} completed, ${failed} failed.`
                );
            }


    } finally {

        batchProcessing = false;

        batchInput.disabled = false;

        batchProcessButton.disabled =
            batchFiles.length === 0;

        clearBatchButton.disabled =
            batchFiles.length === 0;

        imageInput.disabled = false;
        outputFormat.disabled = false;

        updateFormatSettings();

        setControls(Boolean(originalImage));

        batchProcessButton.textContent =
            "Process All Images";
    }
}

// Clear All Batch Files

clearBatchButton.addEventListener("click", () => {

    if (batchProcessing) {
        return;
    }

    clearBatchResults();

    batchFiles = [];

    batchInput.value = "";

    renderBatchFiles();
});

// Start Batch Processing

batchProcessButton.addEventListener(
    "click",
    processBatch
);

// Release Resources

window.addEventListener(
    "pagehide",
    clearBatchResults
);

// Initialize Batch Studio

renderBatchFiles();
// ========================================
// OmniWork v0.5.0
// ZIP Download Controller
// ========================================

const zipDownloadSection = document.getElementById(
    "zipDownloadSection"
);

const downloadZipButton = document.getElementById(
    "downloadZipButton"
);

const zipInfo = document.getElementById("zipInfo");

const zipStatus = document.getElementById("zipStatus");

// ZIP Application State

let zipFiles = [];

let zipCreating = false;

// Reset ZIP System

function resetZipSystem() {

    zipFiles = [];

    zipDownloadSection.hidden = true;

    downloadZipButton.disabled = true;

    zipInfo.textContent = "";

    zipStatus.textContent = "";

    zipStatus.className = "";
}

// Update ZIP Information

function updateZipInfo() {

    if (zipFiles.length === 0) {

        zipDownloadSection.hidden = true;

        downloadZipButton.disabled = true;

        return;
    }

    const totalSize = zipFiles.reduce(

        (total, file) => total + file.blob.size,

        0
    );

    zipInfo.textContent =
        `${zipFiles.length} processed images | ` +
        `${formatSize(totalSize)} ready for download.`;

    zipDownloadSection.hidden = false;

    downloadZipButton.disabled =
        batchProcessing || zipCreating;
}

// Create and Download Archive

async function downloadZipArchive() {

    if (
        zipCreating ||
        batchProcessing ||
        zipFiles.length === 0
    ) {
        return;
    }

    zipCreating = true;

    downloadZipButton.disabled = true;

    batchInput.disabled = true;

    batchProcessButton.disabled = true;

    clearBatchButton.disabled = true;

    downloadZipButton.textContent =
        "Creating ZIP Archive...";

    zipStatus.className = "";

    zipStatus.textContent =
        "Preparing your files...";

    try {

        if (typeof ZipEngine === "undefined") {

            throw new Error(
                "ZIP Engine is not available."
            );
        }

        // Create ZIP Archive

        const archive = await ZipEngine.createZip(
            zipFiles
        );

        // Generate Download URL

        const url = URL.createObjectURL(archive);

        const link = document.createElement("a");

        const timestamp = new Date()
            .toISOString()
            .replace(/[:.]/g, "-");

        link.href = url;

        link.download =
            `omniwork-images-${timestamp}.zip`;

        document.body.appendChild(link);

        link.click();

        link.remove();

        // Release Download URL

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 60000);

        zipStatus.className = "zip-success";

        zipStatus.textContent =
            `ZIP archive ready | ` +
            formatSize(archive.size);

    } catch (error) {

        zipStatus.className = "zip-error";

        zipStatus.textContent =
            error.message || "ZIP creation failed.";

    } finally {

        zipCreating = false;

        batchInput.disabled = false;

        batchProcessButton.disabled =
            batchFiles.length === 0;

        clearBatchButton.disabled =
            batchFiles.length === 0;

        downloadZipButton.textContent =
            "Download All as ZIP";

        updateZipInfo();
    }
}

// Connect ZIP Engine to Batch Results

const originalAddBatchResult = addBatchResult;

addBatchResult = function (
    file,
    blob,
    width,
    height,
    format,
    index
) {

    originalAddBatchResult(
        file,
        blob,
        width,
        height,
        format,
        index
    );

    const originalName = file.name.replace(
        /\.[^.]+$/,
        ""
    );

    zipFiles.push({

        name:
            `omniwork-${index + 1}-` +
            `${originalName}.${format.extension}`,

        blob: blob

    });

    updateZipInfo();
};

// Connect ZIP Reset System

const originalClearBatchResults = clearBatchResults;

clearBatchResults = function () {

    originalClearBatchResults();

    resetZipSystem();
};

// Enable ZIP After Batch Processing

batchProcessButton.addEventListener(
    "click",
    async () => {

        while (batchProcessing) {

            await new Promise(resolve => {

                setTimeout(resolve, 100);

            });
        }

        updateZipInfo();
    }
);

// ZIP Download Event

downloadZipButton.addEventListener(
    "click",
    downloadZipArchive
);

// Initialize ZIP Controller

resetZipSystem();
// ========================================
// OmniWork v0.6.0
// Batch Resize Engine
// ========================================

const batchResizeMode = document.getElementById(
    "batchResizeMode"
);

const batchDimensionFields = document.getElementById(
    "batchDimensionFields"
);

const batchWidth = document.getElementById(
    "batchWidth"
);

const batchHeight = document.getElementById(
    "batchHeight"
);

const batchPreventUpscale = document.getElementById(
    "batchPreventUpscale"
);

const batchResizeInfo = document.getElementById(
    "batchResizeInfo"
);

// Update Resize Interface

function updateBatchResizeSettings() {

    const mode = batchResizeMode.value;

    batchDimensionFields.hidden =
        mode === "original";

    batchPreventUpscale.closest("label").hidden =
        mode !== "fit";

    if (mode === "original") {

        batchResizeInfo.textContent =
            "Original image dimensions will be preserved.";

    } else if (mode === "fit") {

        batchResizeInfo.textContent =
            "Images will fit within the specified dimensions while preserving aspect ratio.";

    } else if (mode === "exact") {

        batchResizeInfo.textContent =
            "Images will be resized to exact dimensions. Aspect ratio may change.";
    }
}

// Read Resize Configuration

function getBatchResizeConfig() {

    const mode = batchResizeMode.value;

    if (mode === "original") {

        return { mode };
    }

    const width = Number(batchWidth.value);

    const height = Number(batchHeight.value);

    if (
        !Number.isInteger(width) ||
        !Number.isInteger(height) ||
        width < 1 ||
        height < 1 ||
        width > 10000 ||
        height > 10000
    ) {

        throw new Error(
            "Enter valid dimensions between 1 and 10000 px."
        );
    }

    return {
        mode,
        width,
        height,
        preventUpscale: batchPreventUpscale.checked
    };
}




// Lock Resize Settings During Processing

function lockBatchResizeSettings(locked) {

    batchResizeMode.disabled = locked;

    batchWidth.disabled = locked;

    batchHeight.disabled = locked;

    batchPreventUpscale.disabled = locked;
}
// Upgrade Batch Image Processing
// OmniWork v0.9.3 - Image Engine Integration

async function processBatchImage(
    file,
    mimeType,
    imageQuality,
    index
) {

    const config = getBatchResizeConfig();

    const result = await ImageEngine.process(
        file,
        {
            ...config,
            format: mimeType,
            quality: imageQuality * 100
        }
    );

    addBatchResult(
        file,
        result.blob,
        result.width,
        result.height,
        formats[mimeType],
        index
    );
};

batchProcessButton.addEventListener(
    "click",
    event => {

        if (batchProcessing || zipCreating) {

            event.stopImmediatePropagation();

            return;
        }

        try {

            getBatchResizeConfig();

        } catch (error) {

            event.stopImmediatePropagation();

            batchStatus.textContent =
                error.message;

            return;
        }

        lockBatchResizeSettings(true);

        // Unlock after batch processing finishes

        const monitor = setInterval(() => {

            if (!batchProcessing) {

                clearInterval(monitor);

                lockBatchResizeSettings(false);
            }

        }, 100);

    },

    true
);

// Reset Results When Settings Change

function handleBatchResizeChange() {

    if (batchProcessing || zipCreating) {

        return;
    }

    clearBatchResults();

    updateBatchResizeSettings();
}

batchResizeMode.addEventListener(
    "change",
    handleBatchResizeChange
);

batchWidth.addEventListener(
    "input",
    handleBatchResizeChange
);

batchHeight.addEventListener(
    "input",
    handleBatchResizeChange
);

batchPreventUpscale.addEventListener(
    "change",
    handleBatchResizeChange
);

// Initialize Batch Resize Engine

updateBatchResizeSettings();
// ========================================
// OmniWork v0.7.0
// Smart Preset Engine
// ========================================

const presetCards = document.querySelectorAll(
    ".preset-card"
);

const activePreset = document.getElementById(
    "activePreset"
);

const presetInfo = document.getElementById(
    "presetInfo"
);

const resetPresetButton = document.getElementById(
    "resetPresetButton"
);

// Preset Database

const smartPresets = {

    ecommerce: {
        name: "E-commerce",
        format: "image/jpeg",
        quality: 85,
        mode: "fit",
        width: 1200,
        height: 1200,
        preventUpscale: true
    },

    social: {
        name: "Social Media",
        format: "image/jpeg",
        quality: 90,
        mode: "fit",
        width: 1080,
        height: 1080,
        preventUpscale: true
    },

    website: {
        name: "Website",
        format: "image/webp",
        quality: 80,
        mode: "fit",
        width: 1920,
        height: 1080,
        preventUpscale: true
    },

    documents: {
        name: "Documents",
        format: "image/jpeg",
        quality: 90,
        mode: "fit",
        width: 1600,
        height: 1600,
        preventUpscale: true
    },

    compression: {
        name: "Maximum Compression",
        format: "image/webp",
        quality: 50,
        mode: "fit",
        width: 800,
        height: 800,
        preventUpscale: true
    },

    original: {
        name: "Original Quality",
        format: "image/png",
        quality: 100,
        mode: "original",
        preventUpscale: true
    }
};

// Preset State

let currentPreset = null;

function presetSystemBusy() {

    return (
        isProcessing ||
        batchProcessing ||
        zipCreating
    );
}

// Update Active Card

function updatePresetCards() {

    presetCards.forEach(card => {

        const selected =
            card.dataset.preset === currentPreset;

        card.classList.toggle(
            "active",
            selected
        );

        card.setAttribute(
            "aria-pressed",
            String(selected)
        );
    });
}

// Switch to Custom Settings

function resetActivePreset() {

    currentPreset = null;

    activePreset.textContent =
        "Active preset: Custom";

    presetInfo.textContent =
        "Configure your processing settings manually.";

    updatePresetCards();
}

// Apply Smart Preset

function applySmartPreset(presetId) {

    if (presetSystemBusy()) {

        return;
    }

    const preset = smartPresets[presetId];

    if (!preset) {

        return;
    }

    // Clear Previous Results

    clearResult();

    clearBatchResults();

    // Apply Output Format

    outputFormat.value = preset.format;

    // Apply Image Quality

    quality.value = preset.quality;

    // Apply Resize Mode

    batchResizeMode.value = preset.mode;

    batchPreventUpscale.checked =
        preset.preventUpscale;

    // Apply Dimensions

    if (preset.mode !== "original") {

        batchWidth.value = preset.width;

        batchHeight.value = preset.height;
    }

    // Update Interface

    updateFormatSettings();

    updateBatchResizeSettings();

    currentPreset = presetId;

    updatePresetCards();

    activePreset.textContent =
        `Active preset: ${preset.name}`;

    const dimensions =
        preset.mode === "original"
            ? "Original dimensions"
            : `${preset.width} × ${preset.height} px max`;

    const formatName =
        formats[preset.format].name;

    const qualityText =
        preset.format === "image/png"
            ? "Lossless encoding"
            : `Quality: ${preset.quality}%`;

    presetInfo.textContent =
        `${dimensions} | ` +
        `${formatName} | ` +
        `${qualityText}`;

    batchStatus.textContent =
        `${preset.name} preset applied.`;
}

// Connect Preset Cards

presetCards.forEach(card => {

    card.addEventListener("click", () => {

        applySmartPreset(
            card.dataset.preset
        );
    });
});

// Reset to Custom Mode

resetPresetButton.addEventListener(
    "click",
    () => {

        if (presetSystemBusy()) {

            return;
        }

        resetActivePreset();
    }
);

// Detect Manual Configuration Changes

const presetControls = [

    outputFormat,
    quality,
    batchResizeMode,
    batchWidth,
    batchHeight,
    batchPreventUpscale
];

presetControls.forEach(control => {

    control.addEventListener("input", () => {

        if (
            currentPreset !== null &&
            !presetSystemBusy()
        ) {

            resetActivePreset();
        }
    });

    control.addEventListener("change", () => {

        if (
            currentPreset !== null &&
            !presetSystemBusy()
        ) {

            resetActivePreset();
        }
    });
});

// Initialize Smart Preset Engine

resetActivePreset();
// ========================================
// OmniWork v0.8.0
// OmniFlow Workflow Controller
// ========================================

const workflowName = document.getElementById(
    "workflowName"
);

const workflowResizeInfo = document.getElementById(
    "workflowResizeInfo"
);

const workflowQualityInfo = document.getElementById(
    "workflowQualityInfo"
);

const workflowFormatInfo = document.getElementById(
    "workflowFormatInfo"
);

const saveWorkflowButton = document.getElementById(
    "saveWorkflowButton"
);

const runWorkflowButton = document.getElementById(
    "runWorkflowButton"
);

const workflowStatus = document.getElementById(
    "workflowStatus"
);

const workflowCount = document.getElementById(
    "workflowCount"
);

const workflowList = document.getElementById(
    "workflowList"
);

// Workflow Status

function showWorkflowStatus(message, type = "") {

    workflowStatus.textContent = message;

    workflowStatus.className = type
        ? `workflow-${type}`
        : "";
}

// Read Current Settings

function getCurrentWorkflowSettings() {

    return WorkflowEngine.validateSettings({

        format: outputFormat.value,

        quality: Number(quality.value),

        mode: batchResizeMode.value,

        width: Number(batchWidth.value),

        height: Number(batchHeight.value),

        preventUpscale:
            batchPreventUpscale.checked
    });
}

// Update Workflow Preview

function updateWorkflowPreview() {

    const mode = batchResizeMode.value;

    if (mode === "original") {

        workflowResizeInfo.textContent =
            "Original dimensions";

    } else {

        const dimensions =
            `${batchWidth.value} × ` +
            `${batchHeight.value} px`;

        workflowResizeInfo.textContent =
            mode === "fit"
                ? `Fit within ${dimensions}`
                : `Exact ${dimensions}`;
    }

    workflowQualityInfo.textContent =
        outputFormat.value === "image/png"
            ? "Lossless encoding"
            : `${quality.value}% quality`;

    workflowFormatInfo.textContent =
        formats[outputFormat.value].name;
}

// Render Saved Workflows

function renderSavedWorkflows() {

    const workflows =
        WorkflowEngine.loadWorkflows();

    workflowList.replaceChildren();

    workflowCount.textContent =
        `${workflows.length} saved workflows`;

    if (workflows.length === 0) {

        const empty = document.createElement("p");

        empty.className = "workflow-empty";

        empty.textContent =
            "No saved workflows yet.";

        workflowList.appendChild(empty);

        return;
    }

    workflows.forEach(workflow => {

        const card = document.createElement("div");

        card.className = "saved-workflow-card";

        const title = document.createElement("h5");

        title.textContent = workflow.name;

        const details = document.createElement("p");

        const settings = workflow.settings;

        const dimensions =
            settings.mode === "original"
                ? "Original dimensions"
                : `${settings.width} × ` +
                  `${settings.height} px`;

        const qualityText =
            settings.format === "image/png"
                ? "Lossless"
                : `${settings.quality}% quality`;

        details.textContent =
            `${formats[settings.format].name} | ` +
            `${dimensions} | ` +
            `${qualityText} | ZIP`;

        card.append(title, details);

        workflowList.appendChild(card);
    });
}

// Save Workflow

function saveCurrentWorkflow() {

    if (
        isProcessing ||
        batchProcessing ||
        zipCreating
    ) {

        showWorkflowStatus(
            "Please wait until processing finishes.",
            "error"
        );

        return;
    }

    try {

        const settings =
            getCurrentWorkflowSettings();

        const workflow =
            WorkflowEngine.createWorkflow(

                workflowName.value,

                settings
            );

        renderSavedWorkflows();

        showWorkflowStatus(
            `Workflow "${workflow.name}" saved successfully.`,
            "success"
        );

        workflowName.value = "";

    } catch (error) {

        showWorkflowStatus(
            error.message,
            "error"
        );
    }
}

// Connect Save Button

saveWorkflowButton.addEventListener(
    "click",
    saveCurrentWorkflow
);

// Synchronize Workflow Preview

[
    outputFormat,
    quality,
    batchResizeMode,
    batchWidth,
    batchHeight,
    batchPreventUpscale

].forEach(control => {

    control.addEventListener(
        "input",
        updateWorkflowPreview
    );

    control.addEventListener(
        "change",
        updateWorkflowPreview
    );
});

// Synchronize Smart Presets

presetCards.forEach(card => {

    card.addEventListener(
        "click",
        updateWorkflowPreview
    );
});

// Initialize Workflow Controller

try {

    updateWorkflowPreview();

    renderSavedWorkflows();

    showWorkflowStatus(
        "OmniFlow Engine is ready."
    );

} catch (error) {

    showWorkflowStatus(
        error.message,
        "error"
    );
}
// ========================================
// OmniWork v0.8.0
// Workflow Management System
// ========================================

let selectedWorkflowId = null;

// Check Application State

function workflowSystemBusy() {

    return (
        isProcessing ||
        batchProcessing ||
        zipCreating
    );
}

// Load Saved Workflow

function loadSavedWorkflow(id) {

    if (workflowSystemBusy()) {

        showWorkflowStatus(
            "Please wait until processing finishes.",
            "error"
        );

        return;
    }

    try {

        const workflow =
            WorkflowEngine.getWorkflow(id);

        if (!workflow) {

            throw new Error(
                "Workflow not found."
            );
        }

        const settings = workflow.settings;

        // Clear Previous Results

        clearResult();

        clearBatchResults();

        // Apply Format and Quality

        outputFormat.value = settings.format;

        quality.value = settings.quality;

        // Apply Resize Settings

        batchResizeMode.value = settings.mode;

        batchPreventUpscale.checked =
            settings.preventUpscale;

        if (settings.mode !== "original") {

            batchWidth.value = settings.width;

            batchHeight.value = settings.height;
        }

        // Update Application Interface

        resetActivePreset();

        updateFormatSettings();

        updateBatchResizeSettings();

        updateWorkflowPreview();

        // Select Current Workflow

        selectedWorkflowId = workflow.id;

        workflowName.value = workflow.name;

        renderSavedWorkflows();

        showWorkflowStatus(
            `Workflow "${workflow.name}" loaded successfully.`,
            "success"
        );

    } catch (error) {

        showWorkflowStatus(
            error.message,
            "error"
        );
    }
}

// Delete Saved Workflow

function removeSavedWorkflow(id) {

    if (workflowSystemBusy()) {

        showWorkflowStatus(
            "Please wait until processing finishes.",
            "error"
        );

        return;
    }

    try {

        const workflow =
            WorkflowEngine.getWorkflow(id);

        if (!workflow) {

            throw new Error(
                "Workflow not found."
            );
        }

        const confirmed = window.confirm(
            `Delete workflow "${workflow.name}"?`
        );

        if (!confirmed) {

            return;
        }

        const deleted =
            WorkflowEngine.deleteWorkflow(id);

        if (!deleted) {

            throw new Error(
                "Unable to delete workflow."
            );
        }

        if (selectedWorkflowId === id) {

            selectedWorkflowId = null;

            workflowName.value = "";
        }

        renderSavedWorkflows();

        showWorkflowStatus(
            `Workflow "${workflow.name}" deleted.`,
            "success"
        );

    } catch (error) {

        showWorkflowStatus(
            error.message,
            "error"
        );
    }
}

// Upgrade Workflow List

renderSavedWorkflows = function () {

    const workflows =
        WorkflowEngine.loadWorkflows();

    workflowList.replaceChildren();

    workflowCount.textContent =
        `${workflows.length} saved ` +
        `${workflows.length === 1
            ? "workflow"
            : "workflows"}`;

    if (workflows.length === 0) {

        const empty = document.createElement("p");

        empty.className = "workflow-empty";

        empty.textContent =
            "No saved workflows yet.";

        workflowList.appendChild(empty);

        return;
    }

    workflows.forEach(workflow => {

        const settings = workflow.settings;

        const card = document.createElement("div");

        card.className = "saved-workflow-card";

        if (selectedWorkflowId === workflow.id) {

            card.style.borderColor =
                "var(--primary)";
        }

        // Workflow Title

        const title = document.createElement("h5");

        title.textContent = workflow.name;

        // Workflow Details

        const details = document.createElement("p");

        const dimensions =
            settings.mode === "original"
                ? "Original dimensions"
                : `${settings.mode === "fit"
                    ? "Fit"
                    : "Exact"} ` +
                  `${settings.width} × ` +
                  `${settings.height} px`;

        const qualityText =
            settings.format === "image/png"
                ? "Lossless"
                : `${settings.quality}% quality`;

        details.textContent =
            `${formats[settings.format].name} | ` +
            `${dimensions} | ` +
            `${qualityText} | ZIP`;

        // Action Buttons

        const actions = document.createElement("div");

        actions.className =
            "saved-workflow-actions";

        // Load Button

        const loadButton =
            document.createElement("button");

        loadButton.type = "button";

        loadButton.textContent = "Load";

        loadButton.addEventListener(
            "click",
            () => loadSavedWorkflow(workflow.id)
        );

        // Delete Button

        const deleteButton =
            document.createElement("button");

        deleteButton.type = "button";

        deleteButton.textContent = "Delete";

        deleteButton.className =
            "delete-workflow";

        deleteButton.addEventListener(
            "click",
            () => removeSavedWorkflow(workflow.id)
        );

        actions.append(
            loadButton,
            deleteButton
        );

        card.append(
            title,
            details,
            actions
        );

        workflowList.appendChild(card);
    });
};

// Initialize Workflow Management

try {

    renderSavedWorkflows();

} catch (error) {

    showWorkflowStatus(
        error.message,
        "error"
    );
}
// ========================================
// OmniWork v0.8.0
// OmniFlow Automation Controller
// ========================================

let workflowRunning = false;

// Update Run Button State

function updateWorkflowRunButton() {

    runWorkflowButton.disabled =

        workflowRunning ||

        isProcessing ||

        batchProcessing ||

        zipCreating ||

        batchFiles.length === 0;
}

// Lock Workflow Controls

function lockWorkflowControls(locked) {

    workflowName.disabled = locked;

    saveWorkflowButton.disabled = locked;

    presetCards.forEach(card => {

        card.disabled = locked;
    });

    resetPresetButton.disabled = locked;

    workflowList.querySelectorAll(
        "button"
    ).forEach(button => {

        button.disabled = locked;
    });
}

// Run Automated Workflow

async function runAutomatedWorkflow() {

    if (
        workflowRunning ||
        workflowSystemBusy()
    ) {

        return;
    }

    if (batchFiles.length === 0) {

        showWorkflowStatus(
            "Select images before running a workflow.",
            "error"
        );

        return;
    }

    // Validate Current Settings

    try {

        getCurrentWorkflowSettings();

    } catch (error) {

        showWorkflowStatus(
            error.message,
            "error"
        );

        return;
    }

    workflowRunning = true;

    lockWorkflowControls(true);

    lockBatchResizeSettings(true);

    runWorkflowButton.disabled = true;

    runWorkflowButton.textContent =
        "Running Workflow...";

    const totalFiles = batchFiles.length;

    try {

        // Stage 1: Image Processing

        showWorkflowStatus(
            "Stage 1/2: Processing images..."
        );

        await processBatch();

        const successful = zipFiles.length;

        const failed = totalFiles - successful;

        if (successful === 0) {

            throw new Error(
                "No images were processed successfully."
            );
        }

        // Stage 2: ZIP Export

        showWorkflowStatus(
            "Stage 2/2: Preparing ZIP archive..."
        );

        batchInput.disabled = true;

        batchProcessButton.disabled = true;

        clearBatchButton.disabled = true;

        downloadZipButton.disabled = true;

        const archive = await ZipEngine.createZip(
            zipFiles
        );

        const url = URL.createObjectURL(archive);

        const link = document.createElement("a");

        const timestamp = new Date()
            .toISOString()
            .replace(/[:.]/g, "-");

        link.href = url;

        link.download =
            `omniwork-workflow-${timestamp}.zip`;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 60000);

        // Report Final Result

        const summary =
            `${successful} successful, ` +
            `${failed} failed. ` +
            `ZIP: ${formatSize(archive.size)}.`;

        if (failed > 0) {

            showWorkflowStatus(
                `Workflow partially completed. ${summary}`,
                "error"
            );

        } else {

            showWorkflowStatus(
                `Workflow completed. ${summary} ` +
                "Download requested.",
                "success"
            );
        }

    } catch (error) {

        showWorkflowStatus(
            error.message ||
            "Workflow execution failed.",
            "error"
        );

    } finally {

        workflowRunning = false;

        lockWorkflowControls(false);

        lockBatchResizeSettings(false);

        batchInput.disabled = false;

        batchProcessButton.disabled =
            batchFiles.length === 0;

        clearBatchButton.disabled =
            batchFiles.length === 0;

        runWorkflowButton.textContent =
            "Run Workflow";

        updateZipInfo();

        updateWorkflowRunButton();
    }
}

// Connect Run Workflow Button

runWorkflowButton.addEventListener(
    "click",
    runAutomatedWorkflow
);

// Synchronize Application State

batchInput.addEventListener(
    "change",
    updateWorkflowRunButton
);

clearBatchButton.addEventListener(
    "click",
    updateWorkflowRunButton
);

// Prevent Conflicting Operations

compressButton.addEventListener(
    "click",
    event => {

        if (workflowRunning) {

            event.stopImmediatePropagation();
        }

    },
    true
);

batchProcessButton.addEventListener(
    "click",
    event => {

        if (workflowRunning) {

            event.stopImmediatePropagation();
        }

    },
    true
);

downloadZipButton.addEventListener(
    "click",
    event => {

        if (workflowRunning) {

            event.stopImmediatePropagation();
        }

    },
    true
);

// Synchronize Processing State

const workflowStateObserver =
    new MutationObserver(() => {

        updateWorkflowRunButton();
    });

[
    compressButton,
    batchProcessButton,
    downloadZipButton

].forEach(button => {

    workflowStateObserver.observe(button, {

        attributes: true,

        attributeFilter: ["disabled"]
    });
});

// Initialize Automation Controller

updateWorkflowRunButton();

console.log(
    "OmniFlow Automation Engine ready."
);
// ========================================
// OmniWork v0.8.0
// OmniFlow Workflow Editor
// ========================================

const workflowEditor = document.getElementById(
    "workflowEditor"
);

const editingWorkflowInfo = document.getElementById(
    "editingWorkflowInfo"
);

const updateWorkflowButton = document.getElementById(
    "updateWorkflowButton"
);

const cancelWorkflowEditButton =
    document.getElementById(
        "cancelWorkflowEditButton"
    );

// Update Editor Interface

function refreshWorkflowEditor() {

    workflowEditor.hidden =
        selectedWorkflowId === null;

    editingWorkflowInfo.textContent =
        selectedWorkflowId === null
            ? ""
            : `Editing: ${workflowName.value}`;

    updateWorkflowButton.disabled =
        workflowRunning || workflowSystemBusy();

    cancelWorkflowEditButton.disabled =
        workflowRunning || workflowSystemBusy();
}

// Update Existing Workflow

function updateCurrentWorkflow() {

    if (
        workflowRunning ||
        workflowSystemBusy()
    ) {

        return;
    }

    if (selectedWorkflowId === null) {

        showWorkflowStatus(
            "Load a workflow before editing.",
            "error"
        );

        return;
    }

    try {

        const settings =
            getCurrentWorkflowSettings();

        const workflow =
            WorkflowEngine.updateWorkflow(

                selectedWorkflowId,

                workflowName.value,

                settings
            );

        workflowName.value = workflow.name;

        renderSavedWorkflows();

        refreshWorkflowEditor();

        showWorkflowStatus(
            `Workflow "${workflow.name}" updated successfully.`,
            "success"
        );

    } catch (error) {

        showWorkflowStatus(
            error.message,
            "error"
        );
    }
}

// Exit Editing Mode

function cancelWorkflowEditing() {

    if (
        workflowRunning ||
        workflowSystemBusy()
    ) {

        return;
    }

    selectedWorkflowId = null;

    workflowName.value = "";

    refreshWorkflowEditor();

    renderSavedWorkflows();

    showWorkflowStatus(
        "Editing cancelled. Saved workflow unchanged."
    );
}

// Connect Editor Buttons

updateWorkflowButton.addEventListener(
    "click",
    updateCurrentWorkflow
);

cancelWorkflowEditButton.addEventListener(
    "click",
    cancelWorkflowEditing
);

// Synchronize Editor with Saved Workflows

const renderWorkflowsBeforeEditor =
    renderSavedWorkflows;

renderSavedWorkflows = function () {

    renderWorkflowsBeforeEditor();

    refreshWorkflowEditor();
};

// Synchronize Workflow Name

workflowName.addEventListener(
    "input",
    refreshWorkflowEditor
);

// Lock Editor During Automation

const lockControlsBeforeEditor =
    lockWorkflowControls;

lockWorkflowControls = function (locked) {

    lockControlsBeforeEditor(locked);

    updateWorkflowButton.disabled = locked;

    cancelWorkflowEditButton.disabled = locked;
};

// Initialize Workflow Editor

refreshWorkflowEditor();

console.log(
    "OmniFlow Workflow Editor ready."
);