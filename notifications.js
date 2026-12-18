const NotificationEngine = (() => {

    "use strict";

    const TYPES = [
        "success",
        "error",
        "warning",
        "info"
    ];

    function getContainer() {

        let container = document.getElementById(
            "notificationContainer"
        );

        if (!container) {

            container = document.createElement("div");

            container.id = "notificationContainer";

            container.setAttribute("aria-live", "polite");

            document.body.appendChild(container);
        }

        return container;
    }

    function show(message, type = "info") {

        if (!TYPES.includes(type)) {
            type = "info";
        }

        const container = getContainer();

        const notification = document.createElement("div");

        notification.className =
            `omni-notification ${type}`;

        const content = document.createElement("span");

        content.textContent = String(message);

        const close = document.createElement("button");

        close.type = "button";
        close.textContent = "×";

        close.setAttribute(
            "aria-label",
            "Close notification"
        );

        const timer = setTimeout(() => {
            notification.remove();
        }, 5000);

        close.addEventListener("click", () => {
            clearTimeout(timer);
            notification.remove();
        });

        notification.append(content, close);

        container.appendChild(notification);
    }

    return Object.freeze({

        show,

        success: message => show(message, "success"),

        error: message => show(message, "error"),

        warning: message => show(message, "warning"),

        info: message => show(message, "info")

    });

})();

console.log("OmniWork Notification Engine ready.");