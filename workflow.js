// ========================================
// OmniWork v0.8.0
// OmniFlow Workflow Engine v1.0
// ========================================
console.log("Omniflow file loaded");
const WorkflowEngine = (() => {

    "use strict";

    const VERSION = "1.0.0";

    const STORAGE_KEY = "omniwork_workflows_v1";

    const MAX_WORKFLOWS = 50;

    const ALLOWED_FORMATS = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    const ALLOWED_MODES = [
        "original",
        "fit",
        "exact"
    ];

    // Generate Unique Workflow ID

    function generateId() {

        if (
            typeof crypto !== "undefined" &&
            typeof crypto.randomUUID === "function"
        ) {

            return crypto.randomUUID();
        }

        return (
            Date.now().toString(36) +
            "-" +
            Math.random().toString(36).slice(2)
        );
    }

    // Validate Workflow Name

    function validateName(name) {

        const value = String(name ?? "").trim();

        if (value.length === 0) {

            throw new Error(
                "Enter a workflow name."
            );
        }

        if (value.length > 60) {

            throw new Error(
                "Workflow name is too long."
            );
        }

        return value;
    }

    // Validate Workflow Settings

    function validateSettings(settings) {

        if (
            !settings ||
            typeof settings !== "object"
        ) {

            throw new Error(
                "Invalid workflow settings."
            );
        }

        const format = settings.format;

        const mode = settings.mode;

        const quality = Number(settings.quality);

        if (!ALLOWED_FORMATS.includes(format)) {

            throw new Error(
                "Unsupported output format."
            );
        }

        if (!ALLOWED_MODES.includes(mode)) {

            throw new Error(
                "Unsupported resize mode."
            );
        }

        if (
            !Number.isInteger(quality) ||
            quality < 1 ||
            quality > 100
        ) {

            throw new Error(
                "Quality must be between 1 and 100."
            );
        }

        let width = null;

        let height = null;

        if (mode !== "original") {

            width = Number(settings.width);

            height = Number(settings.height);

            if (
                !Number.isInteger(width) ||
                !Number.isInteger(height) ||
                width < 1 ||
                height < 1 ||
                width > 10000 ||
                height > 10000
            ) {

                throw new Error(
                    "Invalid workflow dimensions."
                );
            }

            if (
                mode === "exact" &&
                width * height > 24000000
            ) {

                throw new Error(
                    "Maximum resolution is 24 megapixels."
                );
            }
        }

        return {

            format,

            quality,

            mode,

            width,

            height,

            preventUpscale:
                settings.preventUpscale === true,

            exportType: "zip"
        };
    }

    // Load Saved Workflows

    function loadWorkflows() {

        let raw;

        try {

            raw = localStorage.getItem(
                STORAGE_KEY
            );

        } catch (error) {

            throw new Error(
                "Browser storage is unavailable."
            );
        }

        if (raw === null) {

            return [];
        }

        let data;

        try {

            data = JSON.parse(raw);

        } catch (error) {

            throw new Error(
                "Saved workflow data is corrupted."
            );
        }

        if (
            !Array.isArray(data) ||
            data.length > MAX_WORKFLOWS
        ) {

            throw new Error(
                "Invalid workflow storage."
            );
        }

        const ids = new Set();

        return data.map(workflow => {

            if (
                !workflow ||
                typeof workflow.id !== "string" ||
                !workflow.id ||
                ids.has(workflow.id)
            ) {

                throw new Error(
                    "Invalid saved workflow."
                );
            }

            ids.add(workflow.id);

            return {

                id: workflow.id,

                name: validateName(workflow.name),

                version: VERSION,

                createdAt: workflow.createdAt,

                updatedAt: workflow.updatedAt,

                settings: validateSettings(
                    workflow.settings
                )
            };
        });
    }

    // Write Workflows to Browser Storage

    function writeWorkflows(workflows) {

        try {

            localStorage.setItem(

                STORAGE_KEY,

                JSON.stringify(workflows)
            );

        } catch (error) {

            throw new Error(
                "Unable to save workflows. Browser storage may be full or unavailable."
            );
        }
    }

    // Create and Save Workflow

    function createWorkflow(name, settings) {

        const workflows = loadWorkflows();

        if (workflows.length >= MAX_WORKFLOWS) {

            throw new Error(
                "Maximum 50 saved workflows reached."
            );
        }

        const timestamp = new Date().toISOString();

        const workflow = {

            id: generateId(),

            name: validateName(name),

            version: VERSION,

            createdAt: timestamp,

            updatedAt: timestamp,

            settings: validateSettings(settings)
        };

        workflows.push(workflow);

        writeWorkflows(workflows);

        return workflow;
    }

    // Find Workflow by ID

    function getWorkflow(id) {

        const workflows = loadWorkflows();

        return workflows.find(

            workflow => workflow.id === id

        ) || null;
    }

    // Update Existing Workflow

    function updateWorkflow(id, name, settings) {

        const workflows = loadWorkflows();

        const index = workflows.findIndex(

            workflow => workflow.id === id
        );

        if (index === -1) {

            throw new Error(
                "Workflow not found."
            );
        }

        workflows[index] = {

            ...workflows[index],

            name: validateName(name),

            settings: validateSettings(settings),

            updatedAt: new Date().toISOString()
        };

        writeWorkflows(workflows);

        return workflows[index];
    }

    // Delete Workflow

    function deleteWorkflow(id) {

        const workflows = loadWorkflows();

        const updated = workflows.filter(

            workflow => workflow.id !== id
        );

        if (updated.length === workflows.length) {

            return false;
        }

        writeWorkflows(updated);

        return true;
    }

    // Engine Information

    function getEngineInfo() {

        return {

            name: "OmniFlow Workflow Engine",

            version: VERSION,

            storage: "LocalStorage",

            maxWorkflows: MAX_WORKFLOWS,

            savedWorkflows:
                loadWorkflows().length
        };
    }

    // Public Engine API

    return Object.freeze({

        createWorkflow,

        loadWorkflows,

        getWorkflow,

        updateWorkflow,

        deleteWorkflow,

        validateSettings,

        getEngineInfo
    });

})();