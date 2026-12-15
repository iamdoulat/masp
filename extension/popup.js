/**
 * MASM Extension Popup Script
 * Uses safe DOM creation (no innerHTML interpolation) to prevent XSS.
 */

const FALLBACK_PRODUCTION_URL = 'https://masp.mddoulat.com/api';
const FALLBACK_LOCAL_URL = 'http://localhost:8001/api';
const FALLBACK_PRODUCTION_SERVER = 'https://masp.mddoulat.com';
const FALLBACK_LOCAL_SERVER = 'http://localhost:8001';

let API_BASE = FALLBACK_LOCAL_URL;
let SERVER_URL = FALLBACK_LOCAL_SERVER;

function isSafeHttpUrl(url) {
    if (!url || typeof url !== 'string') return false;
    try {
        const parsed = new URL(url, SERVER_URL);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (_) {
        return false;
    }
}

function sanitizeHexColor(color) {
    return typeof color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : '#6366f1';
}

function resolveIconUrl(icon) {
    if (!icon || typeof icon !== 'string') return null;
    if (icon.startsWith('/')) return SERVER_URL + icon;
    if (/^https?:\/\//i.test(icon)) return icon;
    return null;
}

async function initEnvironment() {
    const { masp_base_url, production_mode } = await chrome.storage.local.get(['masp_base_url', 'production_mode']);

    if (masp_base_url && isSafeHttpUrl(masp_base_url)) {
        API_BASE = masp_base_url;
        SERVER_URL = masp_base_url.replace(/\/api$/, '');
    } else if (production_mode === true) {
        API_BASE = FALLBACK_PRODUCTION_URL;
        SERVER_URL = FALLBACK_PRODUCTION_SERVER;
    } else {
        API_BASE = FALLBACK_LOCAL_URL;
        SERVER_URL = FALLBACK_LOCAL_SERVER;
    }

    const dashLink = document.getElementById('dashboard-link');
    if (dashLink) {
        dashLink.href = `${SERVER_URL}/dashboard`;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    await initEnvironment();
    checkAuth();

    document.getElementById('login-btn').addEventListener('click', handleLogin);
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    document.getElementById('login-password').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleLogin();
    });
});

function checkAuth() {
    chrome.storage.local.get(['masp_token', 'masp_user'], (result) => {
        if (result.masp_token && result.masp_user) {
            showDashboard(result.masp_user);
            loadServices(result.masp_token);
            loadSessions(result.masp_token);
        } else {
            showLogin();
        }
    });
}

function showLogin() {
    document.getElementById('login-view').style.display = 'block';
    document.getElementById('dashboard-view').style.display = 'none';
}

function showDashboard(user) {
    document.getElementById('login-view').style.display = 'none';
    document.getElementById('dashboard-view').style.display = 'block';
    document.getElementById('user-name').textContent = user.username || user.name || user.email || 'User';
}

async function handleLogin() {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');
    const btn = document.getElementById('login-btn');

    if (!email || !password) {
        errorEl.textContent = 'Please enter credentials';
        errorEl.style.display = 'block';
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Signing in...';
    errorEl.style.display = 'none';

    chrome.runtime.sendMessage(
        { action: 'login', email, password },
        (response) => {
            btn.disabled = false;
            btn.textContent = 'Sign In';

            if (!response || response.error) {
                errorEl.textContent = response?.error || 'Unable to reach extension background';
                errorEl.style.display = 'block';
                return;
            }

            showDashboard(response.user);
            chrome.storage.local.get(['masp_token'], (result) => {
                if (result.masp_token) {
                    loadServices(result.masp_token);
                    loadSessions(result.masp_token);
                }
            });
        }
    );
}

function handleLogout() {
    chrome.runtime.sendMessage({ action: 'logout' }, () => {
        showLogin();
    });
}

function renderEmpty(container, text) {
    container.replaceChildren();
    const empty = document.createElement('div');
    empty.className = 'empty-text';
    empty.textContent = text;
    container.appendChild(empty);
}

async function loadServices(token) {
    const container = document.getElementById('services-list');

    try {
        const response = await fetch(`${API_BASE}/services`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        });

        if (response.status === 401 || response.status === 403) {
            handleLogout();
            return;
        }

        const data = await response.json();

        if (data.services && Array.isArray(data.services) && data.services.length > 0) {
            container.replaceChildren();

            for (const s of data.services) {
                const item = document.createElement('div');
                item.className = 'service-item';
                item.addEventListener('click', () => connectService(Number(s.id), token));

                const iconContainer = document.createElement('div');
                iconContainer.className = 'icon-container';

                const fallback = document.createElement('span');
                fallback.className = 'icon-placeholder';
                fallback.style.backgroundColor = sanitizeHexColor(s.color);
                fallback.textContent = (s.name || 'S').charAt(0).toUpperCase();

                const iconUrl = resolveIconUrl(s.icon);
                if (iconUrl) {
                    const img = document.createElement('img');
                    img.className = 'service-icon';
                    img.src = iconUrl;
                    img.alt = '';
                    fallback.style.display = 'none';
                    img.addEventListener('error', () => {
                        img.style.display = 'none';
                        fallback.style.display = 'flex';
                    });
                    iconContainer.appendChild(img);
                }
                iconContainer.appendChild(fallback);

                const nameSpan = document.createElement('span');
                nameSpan.className = 'name';
                nameSpan.textContent = s.name || 'Service';

                const slotsSpan = document.createElement('span');
                slotsSpan.className = 'slots';
                slotsSpan.textContent = `${Number(s.available) || 0} / ${Number(s.total_slots) || 0} slots`;

                item.append(iconContainer, nameSpan, slotsSpan);
                container.appendChild(item);
            }
        } else {
            renderEmpty(container, 'No services available');
        }
    } catch (err) {
        renderEmpty(container, 'Failed to load services');
        console.error(err);
    }
}

async function loadSessions(token) {
    const container = document.getElementById('sessions-list');
    const countEl = document.getElementById('session-count');

    try {
        const response = await fetch(`${API_BASE}/sessions/active`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        });

        if (response.status === 401 || response.status === 403) {
            handleLogout();
            return;
        }

        const data = await response.json();
        const sessions = Array.isArray(data.sessions) ? data.sessions : [];
        countEl.textContent = `${sessions.length} active`;

        if (sessions.length > 0) {
            container.replaceChildren();

            for (const s of sessions) {
                const svc = s.service;
                const row = document.createElement('div');
                row.className = 'session-item';

                const dot = document.createElement('span');
                dot.className = 'dot';

                const iconWrap = document.createElement('div');
                iconWrap.className = 'session-icon';

                const fallback = document.createElement('span');
                fallback.textContent = svc?.name?.charAt(0)?.toUpperCase() || '•';

                const iconUrl = resolveIconUrl(svc?.icon);
                if (iconUrl) {
                    const img = document.createElement('img');
                    img.src = iconUrl;
                    img.alt = '';
                    fallback.style.display = 'none';
                    img.addEventListener('error', () => {
                        img.style.display = 'none';
                        fallback.style.display = 'inline';
                    });
                    iconWrap.appendChild(img);
                }
                iconWrap.appendChild(fallback);

                const nameEl = document.createElement('span');
                nameEl.textContent = svc?.name || 'Unknown';

                row.append(dot, iconWrap, nameEl);
                container.appendChild(row);
            }
        } else {
            renderEmpty(container, 'No active sessions');
        }
    } catch (err) {
        renderEmpty(container, 'Failed to load sessions');
        console.error(err);
    }
}

function connectService(serviceId, token) {
    const overlay = document.getElementById('status-overlay');
    const statusText = document.getElementById('status-text');

    overlay.style.display = 'flex';
    statusText.textContent = 'Connecting...';

    chrome.runtime.sendMessage(
        { action: 'getSession', serviceId, token },
        (response) => {
            if (!response || response.error) {
                statusText.textContent = `❌ ${response?.error || 'Connection failed'}`;
                setTimeout(() => { overlay.style.display = 'none'; }, 2000);
                return;
            }

            statusText.textContent = 'Injecting cookies...';

            const cleanDomain = (response.domain || '').replace(/^\./, '');
            const targetUrl = response.login_url || `https://${cleanDomain}`;

            chrome.runtime.sendMessage(
                {
                    action: 'injectCookies',
                    cookies: response.cookies,
                    domain: response.domain,
                    url: targetUrl,
                    sessionId: response.id,
                    serviceId: serviceId,
                    serviceName: (typeof response.service === 'object' ? response.service?.name : response.service) || 'Service'
                },
                (injectResponse) => {
                    if (!injectResponse || injectResponse.error) {
                        statusText.textContent = `❌ ${injectResponse?.error || 'Injection failed'}`;
                    } else {
                        statusText.textContent = `✅ Connected! (${injectResponse.injected} cookies)`;
                    }
                    setTimeout(() => {
                        overlay.style.display = 'none';
                        loadSessions(token);
                    }, 1500);
                }
            );
        }
    );
}
