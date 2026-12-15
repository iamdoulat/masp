/**
 * MASP Chrome Extension - Background Service Worker
 * Handles cookie injection, API communication, and tab management
 */

// Configure API endpoints (Fallbacks)
const FALLBACK_PRODUCTION_URL = 'https://masp.mddoulat.com/api';
const FALLBACK_LOCAL_URL = 'http://localhost:8001/api';

function isTrustedBaseUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    try {
        const parsed = new URL(rawUrl);
        const host = parsed.hostname.toLowerCase();
        if (parsed.protocol === 'https:') return true;
        if (parsed.protocol === 'http:' && (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.test'))) {
            return true;
        }
        return false;
    } catch (_) {
        return false;
    }
}

function isCookieDomainAllowed(cookieDomain, serviceDomain, dashboardDomain) {
    if (!serviceDomain) return false;
    const svcClean = serviceDomain.replace(/^\./, '').toLowerCase();
    const svcBase = getBaseDomain(svcClean);
    const cClean = (cookieDomain || svcClean).replace(/^\./, '').toLowerCase();
    const cBase = getBaseDomain(cClean);

    if (dashboardDomain) {
        const dashClean = dashboardDomain.replace(/^\./, '').toLowerCase();
        if (cClean === dashClean || cClean.endsWith('.' + dashClean)) {
            return false;
        }
    }

    return cBase === svcBase || cClean === svcClean || cClean.endsWith('.' + svcBase);
}

async function getApiBase() {
    const { masp_base_url, production_mode } = await chrome.storage.local.get(['masp_base_url', 'production_mode']);
    
    // Prioritize discovered base URL from dashboard if valid
    if (masp_base_url && isTrustedBaseUrl(masp_base_url)) return masp_base_url;

    // Fallback to mode-based logic
    return (production_mode === true) ? FALLBACK_PRODUCTION_URL : FALLBACK_LOCAL_URL;
}

let pulseAlarmCreated = false;
const PULSE_ALARM_NAME = 'masp_pulse_alarm';
const PULSE_PERIOD_MINUTES = 1; // Pulse every 1 minute

function stopPulse() {
    chrome.alarms.clear(PULSE_ALARM_NAME);
    pulseAlarmCreated = false;
    console.log("[MASP] Pulsing stopped");
}

// Listen for messages from popup or web dashboard
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'updateConfig' && message.baseUrl) {
        if (!isTrustedBaseUrl(message.baseUrl)) {
            sendResponse({ success: false, error: 'Untrusted base URL rejected' });
            return true;
        }
        const apiUrl = `${message.baseUrl.replace(/\/+$/, '')}/api`;
        chrome.storage.local.set({ masp_base_url: apiUrl }, () => {
            console.log("[MASM Background] Base URL updated to:", apiUrl);
            sendResponse({ success: true });
        });
        return true;
    }

    if (message.action === 'getSession') {
        handleGetSession(message.serviceId, message.token)
            .then(sendResponse)
            .catch(err => sendResponse({ error: err.message }));
        return true; // Keep channel open for async
    }

    if (message.action === 'injectCookies') {
        handleInjectCookies(message.cookies, message.domain, message.url, message.sessionId)
            .then(res => {
                // Track session with tabId if it's missing (usually from dashboard bridge)
                if (message.sessionId && res.tabId) {
                    trackSession({
                        id: message.sessionId,
                        serviceId: message.serviceId,
                        domain: message.domain,
                        serviceName: message.serviceName || 'Service',
                        tabId: res.tabId
                    });
                }
                sendResponse(res);
            })
            .catch(err => sendResponse({ error: err.message }));
        return true;
    }

    if (message.action === 'checkAuth') {
        chrome.storage.local.get(['masp_token'], (result) => {
            sendResponse({ authenticated: !!result.masp_token });
        });
        return true;
    }

    if (message.action === 'login') {
        handleLogin(message.email, message.password)
            .then(sendResponse)
            .catch(err => sendResponse({ error: err.message }));
        return true;
    }

    if (message.action === 'logout') {
        (async () => {
            try {
                const { masp_token } = await chrome.storage.local.get(['masp_token']);
                if (masp_token) {
                    const apiBase = await getApiBase();
                    await fetch(`${apiBase}/auth/logout`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${masp_token}`,
                            'Accept': 'application/json'
                        }
                    }).catch(() => {});
                }
            } finally {
                stopPulse();
                stopCleanupMonitor();
                await handleDisconnectAll();
                chrome.storage.local.remove(['masp_token', 'masp_user', 'active_sessions', 'masp_service_domains', 'masp_service_domains_ts'], () => {
                    sendResponse({ success: true });
                });
            }
        })();
        return true;
    }

    if (message.action === 'disconnect') {
        handleDisconnect(message.domain, message.sessionId);
        sendResponse({ success: true });
        return true;
    }

    if (message.action === 'disconnectAll') {
        handleDisconnectAll();
        sendResponse({ success: true });
        return true;
    }
});

let cleanupInterval = null;
let tabToDomain = {}; // Local cache for quick lookup

async function startCleanupMonitor() {
    if (cleanupInterval) return;
    console.log("[MASP] Starting persistent 5s cookie cleanup monitor...");
    
    // Initialize tab mapping on startup from storage
    const { masp_tab_map = {} } = await chrome.storage.local.get('masp_tab_map');
    tabToDomain = masp_tab_map;

    // Proactively scan existing tabs to populate mapping
    try {
        const tabs = await chrome.tabs.query({});
        for (const tab of tabs) {
            if (tab.id && tab.url) {
                try {
                    const urlObj = new URL(tab.url);
                    if (urlObj.hostname) tabToDomain[tab.id] = urlObj.hostname;
                } catch(e) {}
            }
        }
        await chrome.storage.local.set({ masp_tab_map: tabToDomain });
    } catch (e) {}

    performCookieCleanup(); // Run once immediately
    cleanupInterval = setInterval(performCookieCleanup, 5000);
}

// Start monitor immediately on load to catch leftovers
startCleanupMonitor();

function stopCleanupMonitor() {
    if (cleanupInterval) {
        clearInterval(cleanupInterval);
        cleanupInterval = null;
        console.log("[MASP] Cookie cleanup monitor stopped.");
    }
}

/**
 * Main 5-second cleanup sweep
 * Part 1: Fetch and cache Quick Connect service domains (every 5 min)
 * Part 2: Marker-based cleanup for stale sessions
 * Part 3: Proactive sweep — wipe cookies for ALL service domains without active sessions
 */
async function performCookieCleanup() {
    try {
        const storageData = await chrome.storage.local.get([
            'active_sessions', 'masp_base_url', 'masp_token',
            'masp_service_domains', 'masp_service_domains_ts'
        ]);
        const active_sessions = storageData.active_sessions || [];
        const masp_base_url = storageData.masp_base_url;
        const masp_token = storageData.masp_token;
        let serviceDomains = storageData.masp_service_domains || [];

        // Determine dashboard domain to exclude from wipe
        let dashboardDomain = "";
        if (masp_base_url) {
            try { dashboardDomain = new URL(masp_base_url).hostname; } catch (e) {}
        }

        // --- PART 1: Fetch and cache service domains (refresh every 5 minutes) ---
        const now = Date.now();
        const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
        const lastFetch = storageData.masp_service_domains_ts || 0;

        if (masp_token && (serviceDomains.length === 0 || (now - lastFetch) > CACHE_TTL)) {
            try {
                const apiBase = masp_base_url || await getApiBase();
                const resp = await fetch(`${apiBase}/services`, {
                    headers: { 'Authorization': `Bearer ${masp_token}`, 'Accept': 'application/json' }
                });
                if (resp.ok) {
                    const data = await resp.json();
                    if (data.services && Array.isArray(data.services)) {
                        serviceDomains = data.services.map(s => s.domain).filter(Boolean);
                        await chrome.storage.local.set({
                            masp_service_domains: serviceDomains,
                            masp_service_domains_ts: now
                        });
                        console.log(`[MASP] Cached ${serviceDomains.length} service domains:`, serviceDomains);
                    }
                }
            } catch (_) {
                // Network error — use cached list
            }
        }

        // --- PART 2: Marker-based cleanup (stale markers) ---
        try {
            const markerCookies = await chrome.cookies.getAll({ name: "__masp_session_id" });
            for (const marker of markerCookies) {
                const rawVal = marker.value;
                if (!rawVal) continue;
                const sessionId = parseInt(rawVal);
                if (isNaN(sessionId)) continue;
                const domain = marker.domain;

                // SECURITY: Never wipe the dashboard
                if (dashboardDomain && (domain.includes(dashboardDomain) || dashboardDomain.includes(domain.replace(/^\./, '')))) {
                    continue;
                }

                const isActive = active_sessions.some(s => s.id === sessionId);
                if (!isActive) {
                    console.log(`[MASP] Inactive marker session ${sessionId} on ${domain}. Cleaning...`);
                    await wipeDomainCookies(domain);
                }
            }
        } catch (_) {}

        // --- PART 3: Proactive service domain sweep ---
        // For every Quick Connect service, if user has NO active session for it, wipe its cookies
        if (serviceDomains.length > 0) {
            // Build set of BASE domains with active sessions (protected)
            const activeBases = new Set();
            for (const s of active_sessions) {
                if (s.domain) {
                    activeBases.add(getBaseDomain(s.domain.replace(/^\./, '').toLowerCase()));
                }
            }

            for (const svcDomain of serviceDomains) {
                const cleanDomain = svcDomain.replace(/^\./, '').toLowerCase();
                const baseDomain = getBaseDomain(cleanDomain);

                // Skip dashboard domain
                if (dashboardDomain && cleanDomain.includes(dashboardDomain)) continue;

                // Skip domains with active sessions — their cookies must be preserved
                if (activeBases.has(baseDomain)) continue;

                // SECURITY: Don't wipe if any tab for this base domain is still open
                const alive = await getAliveTabsForBaseDomain(baseDomain);
                if (alive.length > 0) continue;

                // Check if this domain actually has any cookies in the browser
                try {
                    const domainCookies = await chrome.cookies.getAll({ domain: cleanDomain });
                    if (domainCookies.length > 0) {
                        console.log(`[MASP] No active session or open tab for ${cleanDomain}. Wiping ${domainCookies.length} cookies...`);
                        await wipeDomainCookies(cleanDomain);
                    }
                } catch (_) {}
            }
        }
    } catch (err) {
        // Silent fail to avoid crashing service worker
    }
}

async function wipeDomainCookies(domain) {
    if (!domain) return;
    try {
        const domainClean = domain.replace(/^\./, '').toLowerCase();
        
        // --- THE GUARDIAN PROTECTION ---
        // Fetch active session domains and dashboard to ensure we NEVER wipe them
        const { active_sessions = [] } = await chrome.storage.local.get('active_sessions');
        const protectedBases = active_sessions.map(s => s.domain ? getBaseDomain(s.domain.replace(/^\./, '').toLowerCase()) : null).filter(Boolean);
        const dashDomain = await getDashboardDomain();
        if (dashDomain) protectedBases.push(getBaseDomain(dashDomain));

        const variations = [domainClean, '.' + domainClean];
        if (!domainClean.startsWith('www.')) {
            variations.push('www.' + domainClean, '.www.' + domainClean);
        }

        // Broaden cleanup to base domain ONLY if it's a MASP service domain
        const { masp_service_domains = [] } = await chrome.storage.local.get('masp_service_domains');
        const isMaspService = masp_service_domains.some(sd => domainClean.includes(sd.replace(/^\./, '')));

        if (isMaspService) {
            const base = getBaseDomain(domainClean);
            if (base !== domainClean && !protectedBases.includes(base)) {
                variations.push(base, '.' + base);
                if (!base.startsWith('www.')) {
                    variations.push('www.' + base, '.www.' + base);
                }
            }
        }

        const seen = new Set();
        let removedCount = 0;

        for (const d of variations) {
            try {
                const cookies = await chrome.cookies.getAll({ domain: d });
                for (const cookie of cookies) {
                    const cDomain = cookie.domain.replace(/^\./, '').toLowerCase();
                    const cBase = getBaseDomain(cDomain);

                    // --- THE GUARDIAN CHECK ---
                    // Skip any cookie belonging to an active session base domain
                    const isProtected = protectedBases.some(pb => {
                        return cBase === pb || cDomain === pb || cDomain.endsWith('.' + pb);
                    });

                    if (isProtected) {
                        // console.log(`[MASP] Guarding protected cookie ${cookie.name} on ${cookie.domain}`);
                        continue;
                    }

                    const key = `${cookie.name}|${cookie.domain}|${cookie.path}`;
                    if (seen.has(key)) continue;
                    seen.add(key);

                    const url = `http${cookie.secure ? 's' : ''}://${cDomain}${cookie.path}`;
                    await new Promise((resolve) => {
                        chrome.cookies.remove({ url, name: cookie.name }, resolve);
                    });
                    removedCount++;
                }
            } catch (_) {}
        }

        if (removedCount > 0) console.log(`[MASP] Wiped ${removedCount} cookies for ${domainClean}`);
    } catch (err) {}
}

async function handleDisconnect(domain, sessionId) {
    console.log(`[MASP] Disconnecting domain: ${domain}`);
    await wipeDomainCookies(domain);
    
    const { active_sessions = [] } = await chrome.storage.local.get('active_sessions');
    const updated = active_sessions.filter(s => s.id !== sessionId && s.domain !== domain);
    await chrome.storage.local.set({ active_sessions: updated });
    
    if (updated.length === 0) {
        stopPulse();
        // NOTE: Do NOT stop cleanup monitor — it must keep running to sweep leftover cookies
    }
}

async function handleDisconnectAll() {
    console.log("[MASP] Disconnecting all sessions...");
    const { active_sessions = [], masp_token } = await chrome.storage.local.get(['active_sessions', 'masp_token']);
    
    // Notify backend to release all sessions first
    if (masp_token && active_sessions && active_sessions.length > 0) {
        const apiBase = await getApiBase();
        for (const session of active_sessions) {
            try {
                fetch(`${apiBase}/sessions/${session.id}/release`, {
                    method: 'POST',
                    headers: { 
                        'Authorization': `Bearer ${masp_token}`,
                        'Accept': 'application/json'
                    },
                    keepalive: true
                }).catch(() => {});
            } catch (e) {}
        }
    }

    for (const session of active_sessions || []) {
        await wipeDomainCookies(session.domain);
    }
    
    // Also check for any leftover marker cookies we might have missed
    try {
        const markerCookies = await chrome.cookies.getAll({ name: "__masp_session_id" });
        for (const marker of markerCookies) {
            await wipeDomainCookies(marker.domain);
        }
    } catch (e) {}

    await chrome.storage.local.set({ active_sessions: [] });
    stopPulse();
    // NOTE: Do NOT stop cleanup monitor — it must keep running to sweep leftover cookies
}

// Helper to track sessions in storage
async function trackSession(sessionData) {
    const { active_sessions = [] } = await chrome.storage.local.get('active_sessions');
    
    // Check if session already tracked, update tabId if it is
    const existingIndex = active_sessions.findIndex(s => s.id === sessionData.id);
    if (existingIndex !== -1) {
        if (sessionData.tabId) {
            active_sessions[existingIndex].tabId = sessionData.tabId;
            console.log(`[MASP] Updated tabId for session ${sessionData.id} to ${sessionData.tabId}`);
        }
    } else {
        active_sessions.push(sessionData);
        console.log(`[MASP] Now tracking session ${sessionData.id} (Tab: ${sessionData.tabId || 'Pending'})`);
    }

    await chrome.storage.local.set({ active_sessions });
    await startPulse();
    startCleanupMonitor();
}

async function updateTabMapping(tabId, url) {
    if (!url || url.startsWith('chrome://') || url.startsWith('about:')) return;
    try {
        const urlObj = new URL(url);
        const domain = urlObj.hostname;
        if (domain && domain !== tabToDomain[tabId]) {
            tabToDomain[tabId] = domain;
            await chrome.storage.local.set({ masp_tab_map: tabToDomain });
        }
    } catch (e) {}
}

function getBaseDomain(domain) {
    if (!domain || domain === 'localhost' || domain === '127.0.0.1') return domain;
    const parts = domain.split('.');
    if (parts.length > 2) {
        // Simple base domain extraction (e.g. mail.google.com -> google.com)
        // Works for most targets. Doesn't strictly handle .co.uk but fine for our scope.
        return parts.slice(-2).join('.');
    }
    return domain;
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.url) updateTabMapping(tabId, changeInfo.url);
});

async function getDashboardDomain() {
    const { masp_base_url } = await chrome.storage.local.get('masp_base_url');
    if (!masp_base_url) return "";
    try { return new URL(masp_base_url).hostname; } catch(e) { return ""; }
}

async function getAliveTabsForBaseDomain(baseDomain) {
    try {
        const tabs = await chrome.tabs.query({});
        return tabs.filter(t => {
            if (!t.url) return false;
            try {
                const tHostname = new URL(t.url).hostname.toLowerCase();
                return tHostname === baseDomain || tHostname.endsWith('.' + baseDomain);
            } catch(e) { return false; }
        });
    } catch(e) { return []; }
}

/**
 * Handle tab close - release session immediately
 */
chrome.tabs.onRemoved.addListener(async (tabId) => {
    // Ensure tabToDomain is current
    const { masp_tab_map = {} } = await chrome.storage.local.get('masp_tab_map');
    tabToDomain = masp_tab_map;

    const domain = tabToDomain[tabId];
    if (!domain) return;

    delete tabToDomain[tabId];
    await chrome.storage.local.set({ masp_tab_map: tabToDomain });

    const { active_sessions = [], masp_token } = await chrome.storage.local.get(['active_sessions', 'masp_token']);
    const dashboardDomain = await getDashboardDomain();
    const base = getBaseDomain(domain);

    // --- STEP 1: EXPLICIT ROLE CHECK ---
    // Check if this tab was explicitly a Service Tab
    const serviceSession = active_sessions.find(s => s.tabId === tabId || (s.domain && s.domain.includes(base)));
    
    // --- STEP 2: PROTECT DASHBOARD ---
    if (dashboardDomain && (domain.includes(dashboardDomain) || dashboardDomain.includes(domain.replace(/^\./, '')))) {
        return;
    }

    // --- STEP 3: HANDLE SERVICE TAB CLOSE ---
    if (serviceSession) {
        // Check for survivors
        const alive = await getAliveTabsForBaseDomain(base);
        if (alive.length > 0) {
            console.log(`[MASP] Service tab closed, but ${alive.length} tabs still open for ${base}.`);
            // Update tracking to point to a survivor
            const updated = active_sessions.map(s => s.id === serviceSession.id ? { ...s, tabId: alive[0].id } : s);
            await chrome.storage.local.set({ active_sessions: updated });
            return;
        }

        // NO survivors - release this specific service
        console.log(`[MASP] Last service tab for ${serviceSession.serviceName} closed. Releasing session...`);
        try {
            const apiBase = await getApiBase();
            fetch(`${apiBase}/sessions/${serviceSession.id}/release`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${masp_token}`, 'Accept': 'application/json' },
                keepalive: true
            }).catch(() => {});
            
            await wipeDomainCookies(domain);
            const updated = active_sessions.filter(s => s.id !== serviceSession.id);
            await chrome.storage.local.set({ active_sessions: updated });
            if (updated.length === 0) stopPulse();
        } catch (e) {}
        return;
    }

    // --- STEP 4: HANDLE UNRELATED TAB CLOSE ---
    // Double check that it's NOT a service domain before wiping
    const isServiceDomain = active_sessions.some(s => {
        if (!s.domain) return false;
        const sBase = getBaseDomain(s.domain.replace(/^\./, '').toLowerCase());
        return base === sBase || sBase.endsWith('.' + base) || base.endsWith('.' + sBase);
    });

    if (isServiceDomain) {
        console.log(`[MASP] Skipping cleanup for unrelated tab ${domain} - belongs to an active service domain.`);
        return;
    }

    // Check if any other tabs are open for THIS domain specifically
    // Use manual filter to avoid Chrome's query inconsistencies
    const tabs = await chrome.tabs.query({});
    const survivors = tabs.filter(t => t.url && new URL(t.url).hostname.toLowerCase() === domain.toLowerCase());
    
    if (survivors.length === 0) {
        console.log(`[MASP] Last tab for unrelated domain ${domain} closed. Cleaning up...`);
        await wipeDomainCookies(domain);
    }
});

/**
 * Handle browser close - best effort to release sessions
 */
chrome.windows.onRemoved.addListener(async () => {
    try {
        const windows = await chrome.windows.getAll();
        if (windows.length === 0) {
            console.log("[MASP] Last window closed. Triggering backend release...");
            const { masp_token, active_sessions } = await chrome.storage.local.get(['masp_token', 'active_sessions']);
            if (masp_token && active_sessions && active_sessions.length > 0) {
                const apiBase = await getApiBase();
                for (const session of active_sessions) {
                    fetch(`${apiBase}/sessions/${session.id}/release`, {
                        method: 'POST',
                        headers: { 
                            'Authorization': `Bearer ${masp_token}`,
                            'Accept': 'application/json'
                        },
                        keepalive: true
                    }).catch(() => {});
                }
            }
            handleDisconnectAll();
        }
    } catch (e) {
        console.error("[MASP] Window removed handler failed:", e);
    }
});

// Setup alarm listener (supports both pulse and MV3 periodic cookie cleanup)
const CLEANUP_ALARM_NAME = 'masp_cleanup_alarm';
chrome.alarms.create(CLEANUP_ALARM_NAME, { periodInMinutes: 1 });

chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === PULSE_ALARM_NAME) {
        startCleanupMonitor();
        executePulse();
    } else if (alarm.name === CLEANUP_ALARM_NAME) {
        performCookieCleanup();
    }
});

// Check for active sessions on startup to resume pulsing or CLEANUP if required
chrome.runtime.onStartup.addListener(async () => {
    console.log("[MASP] Browser startup detected. Cleaning stale sessions...");
    await handleDisconnectAll();
    startCleanupMonitor();
});

chrome.runtime.onInstalled.addListener(async (details) => {
    console.log(`[MASP] Extension ${details.reason}. Initializing...`);
    if (details.reason === 'install' || details.reason === 'update') {
        await handleDisconnectAll();
    }
    startCleanupMonitor();
});

// On normal service worker wake-up, just resume pulsing (non-destructive)
startPulse();

// Listen for external messages from web dashboard
chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
    if (!sender?.origin || !isTrustedBaseUrl(sender.origin)) {
        sendResponse({ error: 'Untrusted sender origin' });
        return false;
    }
    if (message.action === 'connectService') {
        chrome.storage.local.get(['masp_token'], async (result) => {
            if (!result.masp_token) {
                sendResponse({ error: 'Not authenticated in extension' });
                return;
            }

            try {
                const sessionResponse = await handleGetSession(message.serviceId, result.masp_token);
                if (sessionResponse.cookies) {
                    const targetUrl = sessionResponse.login_url || `https://${sessionResponse.domain.replace(/^\./, '')}`;
                    const injectRes = await handleInjectCookies(sessionResponse.cookies, sessionResponse.domain, targetUrl, sessionResponse.id);
                    
                    // CRITICAL: Update the tracked session with the newly created tabId
                    if (injectRes.tabId) {
                        await trackSession({
                            id: sessionResponse.id,
                            serviceId: message.serviceId,
                            domain: sessionResponse.domain,
                            serviceName: sessionResponse.service,
                            tabId: injectRes.tabId
                        });
                    }
                }
                sendResponse({ success: true, session: sessionResponse });
            } catch (err) {
                console.error("[MASP] connectService failed:", err);
                sendResponse({ error: err.message });
            }
        });
        return true;
    }
});

/**
 * Login to MASP API
 */
async function handleLogin(email, password) {
    const apiBase = await getApiBase();
    
    // Get or Generate Device ID
    const storageData = await chrome.storage.local.get(['masp_device_id']);
    let deviceId = storageData.masp_device_id;
    if (!deviceId) {
        deviceId = crypto.randomUUID();
        await chrome.storage.local.set({ masp_device_id: deviceId });
    }

    const response = await fetch(`${apiBase}/auth/login`, {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({ email, password, device_id: deviceId })
    });

    let data;
    const text = await response.text();
    
    try {
        data = JSON.parse(text);
    } catch (e) {
        console.error("[MASP] Login response not JSON:", text);
        throw new Error(response.status === 404 ? 'Login endpoint not found (404)' : 'Server returned non-JSON response');
    }

    if (!response.ok) throw new Error(data.message || data.error || `Login failed (${response.status})`);

    // Store token and user in extension storage
    await chrome.storage.local.set({
        masp_token: data.token,
        masp_user: data.user
    });

    return { success: true, user: data.user };
}

/**
 * Get session from API
 */
async function handleGetSession(serviceId, token) {
    const apiBase = await getApiBase();
    const response = await fetch(`${apiBase}/sessions/get-session`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
        },
        body: JSON.stringify({ service_id: serviceId })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to get session');

    // Store active session details (tabId will be added after injection)
    await trackSession({ 
        id: data.session.id, 
        serviceId, 
        domain: data.session.domain,
        serviceName: data.session.service
    });

    return data.session;
}

async function startPulse() {
    if (pulseAlarmCreated) return;
    
    const { active_sessions = [] } = await chrome.storage.local.get('active_sessions');
    if (active_sessions.length === 0) return;

    chrome.alarms.create(PULSE_ALARM_NAME, {
        periodInMinutes: PULSE_PERIOD_MINUTES
    });
    pulseAlarmCreated = true;
    console.log(`[MASP] Pulsing started (every ${PULSE_PERIOD_MINUTES} min)`);
    
    startCleanupMonitor();
    
    // Execute first pulse immediately
    executePulse();
}

async function executePulse() {
    const { masp_token, active_sessions = [] } = await chrome.storage.local.get(['masp_token', 'active_sessions']);
    if (!masp_token || active_sessions.length === 0) {
        stopPulse();
        return;
    }

    console.log(`[MASP] Executing pulse for ${active_sessions.length} sessions`);

    for (const session of active_sessions) {
        try {
            // 1. Verify if the tab still exists (only if we have a valid tabId)
            if (session.tabId && typeof session.tabId === 'number') {
                try {
                    const tab = await chrome.tabs.get(session.tabId);
                    // Double-check: verify the tab's URL is related to the session domain
                    if (tab && tab.url && session.domain) {
                        const sessionDomain = session.domain.replace(/^\./, '').toLowerCase();
                        try {
                            const tabDomain = new URL(tab.url).hostname.toLowerCase();
                            if (!tabDomain.includes(sessionDomain) && !sessionDomain.includes(tabDomain)) {
                                console.warn(`[MASP] Tab ${session.tabId} URL (${tabDomain}) doesn't match session domain (${sessionDomain}). Skipping tab check.`);
                                // Don't release — the tab might have navigated away but session is still valid
                                // Just clear the tabId so we don't check next time
                                const latest = await chrome.storage.local.get('active_sessions');
                                const sessions = latest.active_sessions || [];
                                const idx = sessions.findIndex(s => s.id === session.id);
                                if (idx !== -1) {
                                    sessions[idx].tabId = null;
                                    await chrome.storage.local.set({ active_sessions: sessions });
                                }
                            }
                        } catch (_) {}
                    }
                } catch (e) {
                    // Tab genuinely doesn't exist anymore
                    try {
                        const baseDomain = getBaseDomain(session.domain.replace(/^\./, '').toLowerCase());
                        const alive = await getAliveTabsForBaseDomain(baseDomain);

                        if (alive.length > 0) {
                            console.log(`[MASP] Pulse found tab ${session.tabId} missing, but ${alive.length} tabs still open for ${baseDomain}. Re-binding.`);
                            
                            // Re-bind session tracking to a surviving tab
                            const latest = await chrome.storage.local.get('active_sessions');
                            const updated = (latest.active_sessions || []).map(s => {
                                if (s.id === session.id) return { ...s, tabId: alive[0].id };
                                return s;
                            });
                            await chrome.storage.local.set({ active_sessions: updated });
                            continue;
                        }
                    } catch(e) {}

                    console.warn(`[MASP] Tab ${session.tabId} for session ${session.id} no longer exists. Releasing...`);
                    const apiBase = await getApiBase();
                    await fetch(`${apiBase}/sessions/${session.id}/release`, {
                        method: 'POST',
                        headers: { 
                            'Authorization': `Bearer ${masp_token}`,
                            'Accept': 'application/json'
                        }
                    });
                    if (session.domain) await wipeDomainCookies(session.domain);
                    const latest = await chrome.storage.local.get('active_sessions');
                    const updated = (latest.active_sessions || []).filter(s => s.id !== session.id);
                    await chrome.storage.local.set({ active_sessions: updated });
                    continue;
                }
            }

            // 2. Pulse to keep session alive
            const apiBase = await getApiBase();
            const res = await fetch(`${apiBase}/sessions/${session.id}/pulse`, {
                method: 'POST',
                headers: { 
                    'Authorization': `Bearer ${masp_token}`,
                    'Accept': 'application/json'
                }
            });

            if (res.status === 401 || res.status === 403 || res.status === 404) {
                if (res.status === 401 || res.status === 403) {
                    stopPulse();
                    chrome.storage.local.remove(['masp_token', 'masp_user', 'active_sessions']);
                    return;
                } else {
                    const latest = await chrome.storage.local.get('active_sessions');
                    const updated = (latest.active_sessions || []).filter(s => s.id !== session.id);
                    await chrome.storage.local.set({ active_sessions: updated });
                    continue;
                }
            }

            // 3. Removed: Sync cookies back to server
            // We no longer sync cookies back. The admin-inputted cookies
            // in the database remain untouched and reusable for all users.

        } catch (e) {
            console.error('Pulse failed for session', session.id, e);
        }
    }
}



/**
 * Inject cookies into browser and open service tab
 */
async function handleInjectCookies(cookiesInput, domain, url, sessionId) {
    let cookies = cookiesInput;
    
    // Handle JSON string if provided
    if (typeof cookies === 'string') {
        try {
            cookies = JSON.parse(cookies);
            // Robust check: if still a string, it was double-encoded
            if (typeof cookies === 'string') {
                cookies = JSON.parse(cookies);
            }
        } catch (e) {
            console.error('JSON Parse error:', e);
            throw new Error('Invalid cookie data format');
        }
    }

    if (!cookies || !Array.isArray(cookies)) {
        // One more try: check if it's an object with a cookies property
        if (cookies && typeof cookies === 'object' && Array.isArray(cookies.cookies)) {
            cookies = cookies.cookies;
        } else {
            console.error('Invalid cookies array:', cookies);
            throw new Error('No cookies to inject');
        }
    }

    let injectedCount = 0;
    const errors = [];

    if (!domain || typeof domain !== 'string') {
        throw new Error('Missing target service domain');
    }

    const dashboardDomain = await getDashboardDomain();

    // Validate and normalize target URL strictly to http/https
    const rawTarget = url || `https://${domain.replace(/^\./, '')}`;
    const candidateTarget = /^https?:\/\//i.test(rawTarget) ? rawTarget : `https://${rawTarget.replace(/^\/+/, '')}`;
    let parsedTargetUrl;
    try {
        parsedTargetUrl = new URL(candidateTarget);
        if (parsedTargetUrl.protocol !== 'http:' && parsedTargetUrl.protocol !== 'https:') {
            throw new Error('Unsupported protocol');
        }
    } catch (_) {
        throw new Error('Invalid target service URL');
    }

    const defaultBaseUrl = parsedTargetUrl.toString();

    for (const cookie of cookies) {
        try {
            if (!cookie || !cookie.name) continue;

            // Enforce strict cookie domain scoping: never inject cookies onto unrelated domains or the MASM dashboard
            if (!isCookieDomainAllowed(cookie.domain, domain, dashboardDomain)) {
                errors.push(`${cookie.name}: Skipped mismatched domain (${cookie.domain})`);
                continue;
            }

            // Chrome API requires a URL. We construct it from the cookie domain or use default
            let cookieUrl = defaultBaseUrl;
            
            if (cookie.domain) {
                const domainClean = cookie.domain.startsWith('.') ? cookie.domain.substring(1) : cookie.domain;
                cookieUrl = `https://${domainClean}${cookie.path || '/'}`;
            }

            // SameSite mapping: Chrome requires "no_restriction" for "None"
            let sameSite = cookie.sameSite || 'lax';
            if (typeof sameSite === 'string') {
                const ssLower = sameSite.toLowerCase();
                if (ssLower === 'no_restriction' || ssLower === 'none') {
                    sameSite = 'no_restriction';
                } else if (['lax', 'strict', 'unspecified'].includes(ssLower)) {
                    sameSite = ssLower;
                } else {
                    sameSite = 'lax';
                }
            }

            const cookieDetails = {
                url: cookieUrl,
                name: cookie.name,
                value: cookie.value,
                path: cookie.path || '/',
                secure: cookie.secure ?? (sameSite === 'no_restriction'), // Secure must be true if SameSite=None
                httpOnly: cookie.httpOnly ?? false,
                sameSite: sameSite,
            };

            // Only set domain if it's broad (starts with .) 
            if (cookie.domain && cookie.domain.startsWith('.')) {
                cookieDetails.domain = cookie.domain;
            }

            // Chrome expects expirationDate in seconds (Unix timestamp) as an Integer
            let rawExpiry = cookie.expirationDate ?? cookie.expiry ?? cookie.expires;
            if (rawExpiry) {
                let expNum = Number(rawExpiry);
                if (!isNaN(expNum) && expNum > 0) {
                    // If it's a huge number, it's likely in milliseconds. Convert to seconds.
                    if (expNum > 100000000000) {
                        expNum = expNum / 1000;
                    }
                    cookieDetails.expirationDate = Math.floor(expNum);
                }
            }

            await new Promise((resolve, reject) => {
                chrome.cookies.set(cookieDetails, (result) => {
                    if (chrome.runtime.lastError) {
                        const errMsg = chrome.runtime.lastError.message;
                        console.error(`[MASP] Error setting ${cookie.name} on ${cookieUrl}:`, errMsg);
                        
                        // Retry without domain if the domain restriction failed
                        if (cookieDetails.domain && errMsg.includes("domain")) {
                            console.log(`[MASP] Retrying ${cookie.name} without domain specification...`);
                            delete cookieDetails.domain;
                            chrome.cookies.set(cookieDetails, (retryResult) => {
                                if (chrome.runtime.lastError) {
                                    reject(chrome.runtime.lastError);
                                } else {
                                    resolve(retryResult);
                                }
                            });
                        } else {
                            reject(chrome.runtime.lastError);
                        }
                    } else {
                        resolve(result);
                    }
                });
            });
            injectedCount++;
        } catch (err) {
            errors.push(`${cookie.name}: ${err.message}`);
        }
    }

    // Inject Marker Cookie for tracking
    try {
        const cleanDomain = domain.replace(/^\./, '');
        const markerUrl = `https://${cleanDomain}/`;
        const markerCookieDetails = {
            url: markerUrl,
            name: "__masp_session_id",
            value: String(sessionId || ""),
            path: "/",
            secure: true,
            sameSite: "no_restriction"
        };
        
        // Only set domain if it's not localhost
        if (cleanDomain !== 'localhost' && cleanDomain !== '127.0.0.1') {
            markerCookieDetails.domain = domain.startsWith('.') ? domain : `.${domain}`;
        }

        await chrome.cookies.set(markerCookieDetails);
        console.log(`[MASP] Marker cookie set for ${domain} (${sessionId})`);
    } catch (e) {
        console.warn("[MASP] Failed to set marker cookie:", e);
    }

    console.log(`[MASP] Injection Summary: ${injectedCount}/${cookies.length} succeeded for ${domain}`);

    // Open service in new tab (strictly http/https)
    let createdTabId = null;
    if (parsedTargetUrl) {
        try {
            const targetUrl = parsedTargetUrl.toString();
            console.log(`[MASM] Opening service URL: ${targetUrl}`);
            const tab = await chrome.tabs.create({ url: targetUrl, active: true });
            
            if (chrome.runtime.lastError) {
                console.error("[MASP] Error creating tab:", chrome.runtime.lastError.message);
                errors.push(`Tab Creation: ${chrome.runtime.lastError.message}`);
            } else {
                createdTabId = tab.id;
                // Proactively map this tab so cleanup knows about it immediately
                await updateTabMapping(createdTabId, targetUrl);
            }
        } catch (e) {
            console.error("[MASP] Failed to open service tab:", e);
            errors.push(`Tab Exception: ${e.message}`);
        }
    }

    return { 
        success: true, 
        injected: injectedCount, 
        total: cookies.length,
        tabId: createdTabId,
        errors: errors.length > 0 ? errors : null 
    };
}
