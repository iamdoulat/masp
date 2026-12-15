/**
 * MASM Extension Content Script
 * Runs on the web dashboard to bridge communication to the background worker.
 */

// Safety helper to prevent "Extension context invalidated" errors
function safeSendMessage(message, callback) {
    try {
        if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.id) {
            return;
        }
        chrome.runtime.sendMessage(message, (response) => {
            try {
                if (typeof chrome === 'undefined' || !chrome.runtime) return;
                if (chrome.runtime.lastError) return;
                if (callback) callback(response);
            } catch (_) {
                // Silently swallow context invalidation
            }
        });
    } catch (_) {
        // Silently handle context invalidation
    }
}

window.addEventListener("message", (event) => {
    // Only accept messages from the exact current window and origin
    if (event.source !== window || event.origin !== window.location.origin || !event.data) {
        return;
    }

    const msgType = event.data.type;

    if (msgType === "MASP_CONNECT" || msgType === "MASM_CONNECT") {
        const payload = event.data.payload || {};
        const { cookies, domain, url, sessionId, serviceId, serviceName } = payload;

        safeSendMessage({
            action: "injectCookies",
            cookies,
            domain,
            url,
            sessionId,
            serviceId,
            serviceName
        }, (response) => {
            window.postMessage({ type: "MASP_CONNECT_RESULT", response }, window.location.origin);
        });
    }

    if (msgType === "MASP_DISCONNECT" || msgType === "MASM_DISCONNECT") {
        const payload = event.data.payload || {};
        safeSendMessage({
            action: "disconnect",
            domain: payload.domain,
            sessionId: payload.sessionId
        });
    }

    if (msgType === "MASP_DISCONNECT_ALL" || msgType === "MASM_DISCONNECT_ALL") {
        safeSendMessage({ action: "disconnectAll" });
    }

    if (msgType === "MASP_CHECK_AUTH" || msgType === "MASM_CHECK_AUTH") {
        safeSendMessage({ action: "checkAuth" }, (response) => {
            window.postMessage({ type: "MASP_AUTH_RESULT", response }, window.location.origin);
        });
    }
});

// Signal extension presence for both MASM and legacy MASP checks
if (window.document.documentElement) {
    window.document.documentElement.setAttribute('data-masp-extension-installed', 'true');
    window.document.documentElement.setAttribute('data-masm-extension-installed', 'true');
}

// Auto-discover base URL only when meta tag matches the current page origin
function discoverBaseUrl() {
    const metaTag = document.querySelector('meta[name="masm-url"], meta[name="masp-url"]');
    if (!metaTag || !metaTag.content) return;

    try {
        const parsed = new URL(metaTag.content, window.location.origin);
        if (parsed.origin !== window.location.origin) {
            return;
        }
        const baseUrl = parsed.origin + parsed.pathname.replace(/\/+$/, '');
        safeSendMessage({ action: "updateConfig", baseUrl });
    } catch (_) {
        // Ignore malformed URL
    }
}

discoverBaseUrl();
window.postMessage({ type: "MASP_EXTENSION_READY" }, window.location.origin);
