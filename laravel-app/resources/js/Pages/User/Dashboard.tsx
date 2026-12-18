import UserLayout from '@/Layouts/UserLayout';
import { Head, Link, router } from '@inertiajs/react';
import axios from 'axios';
import { ReactNode, useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import Modal from '@/Components/Modal';

interface Session {
    id: number;
    service: { name: string; icon: string; domain: string; color: string } | null;
    created_at: string;
    expires_at: string;
}

interface Subscription {
    status: string;
    plan: { name: string; max_services: number; max_sessions: number } | null;
    current_period_end: string;
}

interface Service {
    id: number;
    name: string;
    icon: string;
    domain: string;
    color: string;
    category: string;
    is_unlocked: boolean;
    total_slots: number;
    active_sessions: number;
    available: number;
}

interface DashboardStats {
    services: { used: number; allowed: number };
    sessions: { used: number; allowed: number };
}

export default function Dashboard({
    sessions,
    subscription,
    availableServices,
    stats,
    extensionVersion = '1.1.0',
}: {
    sessions: Session[];
    subscription: Subscription | null;
    availableServices: Service[];
    stats: DashboardStats;
    extensionVersion?: string;
}) {
    const [localSessions, setLocalSessions] = useState<Session[]>(sessions);
    const [localServices, setLocalServices] = useState<Service[]>(availableServices);
    const [localStats, setLocalStats] = useState<DashboardStats>(stats);
    const [revokingSession, setRevokingSession] = useState<Session | null>(null);
    const [isExtensionInstalled, setIsExtensionInstalled] = useState(false);
    const [isExtensionReady, setIsExtensionReady] = useState(false);
    const [connectingId, setConnectingId] = useState<number | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');

    useEffect(() => {
        setLocalSessions(sessions);
        setLocalServices(availableServices);
        setLocalStats(stats);
    }, [sessions, availableServices, stats]);

    const checkExtension = () => {
        const installed =
            document.documentElement.getAttribute('data-masp-extension-installed') === 'true' ||
            document.documentElement.getAttribute('data-masm-extension-installed') === 'true';
        setIsExtensionInstalled(installed);
        if (installed) {
            window.postMessage({ type: 'MASP_CHECK_AUTH' }, window.location.origin);
        } else {
            setIsExtensionReady(false);
        }
    };

    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || !event.data) return;

            if (event.data.type === 'MASP_AUTH_RESULT') {
                setIsExtensionReady(!!event.data.response?.authenticated);
            }

            if (event.data.type === 'MASP_EXTENSION_READY') {
                checkExtension();
            }

            if (event.data.type === 'MASP_CONNECT_RESULT') {
                const res = event.data.response;
                if (res?.error) {
                    toast.error(`Extension error: ${res.error}`);
                } else if (res?.success) {
                    toast.success(`Session active! (${res.injected ?? 0} cookies synced)`);
                }
            }
        };

        window.addEventListener('message', handleMessage);
        checkExtension();
        const interval = setInterval(checkExtension, 2500);

        return () => {
            window.removeEventListener('message', handleMessage);
            clearInterval(interval);
        };
    }, []);

    const categories = useMemo(() => {
        const cats = new Set<string>(['All']);
        localServices.forEach((s) => {
            if (s.category) cats.add(s.category);
        });
        return Array.from(cats);
    }, [localServices]);

    const filteredServices = useMemo(() => {
        return localServices.filter((svc) => {
            const matchesCategory = selectedCategory === 'All' || svc.category === selectedCategory;
            const q = searchQuery.trim().toLowerCase();
            const matchesSearch =
                !q ||
                svc.name.toLowerCase().includes(q) ||
                (svc.domain || '').toLowerCase().includes(q) ||
                (svc.category || '').toLowerCase().includes(q);
            return matchesCategory && matchesSearch;
        });
    }, [localServices, selectedCategory, searchQuery]);

    const connectService = async (svc: Service) => {
        if (!svc.is_unlocked || connectingId !== null) return;

        if (!isExtensionReady) {
            toast.error('MASM Extension not detected or not signed in.');
            return;
        }

        setConnectingId(svc.id);
        const toastId = toast.loading(`Connecting to ${svc.name}...`);

        try {
            const res = await axios.post('/api/sessions/get-session', { service_id: svc.id });
            const data = res.data;

            const newSession: Session = {
                id: data.session.id,
                service: {
                    name: svc.name,
                    icon: svc.icon,
                    domain: svc.domain,
                    color: svc.color,
                },
                created_at: new Date().toISOString(),
                expires_at: data.session.expires_at,
            };

            setLocalSessions((prev) => [newSession, ...prev]);
            setLocalServices((prev) =>
                prev.map((s) =>
                    s.id === svc.id
                        ? { ...s, available: Math.max(0, s.available - 1), active_sessions: s.active_sessions + 1 }
                        : s
                )
            );
            setLocalStats((prev) => ({
                services: { ...prev.services, used: prev.services.used + 1 },
                sessions: { ...prev.sessions, used: prev.sessions.used + 1 },
            }));

            let targetUrl = data.session.login_url;
            if (!targetUrl || targetUrl === '') {
                targetUrl = /^https?:\/\//i.test(data.session.domain)
                    ? data.session.domain
                    : `https://${data.session.domain}`;
            } else if (!/^https?:\/\//i.test(targetUrl)) {
                targetUrl = `https://${targetUrl.replace(/^\/+/, '')}`;
            }

            window.postMessage(
                {
                    type: 'MASP_CONNECT',
                    payload: {
                        cookies: data.session.cookies,
                        domain: data.session.domain,
                        url: targetUrl,
                        sessionId: data.session.id,
                        serviceId: svc.id,
                        serviceName: svc.name,
                    },
                },
                window.location.origin
            );

            toast.success('Encrypted session sent to extension!', { id: toastId });

            setTimeout(() => {
                router.reload({ only: ['sessions', 'availableServices', 'stats'] });
            }, 1000);
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to establish session', { id: toastId });
        } finally {
            setConnectingId(null);
        }
    };

    const confirmRevoke = () => {
        if (!revokingSession) return;

        const sessionId = revokingSession.id;
        const domain = revokingSession.service?.domain;

        setLocalSessions((prev) => prev.filter((s) => s.id !== sessionId));
        setLocalStats((prev) => ({
            ...prev,
            sessions: { ...prev.sessions, used: Math.max(0, prev.sessions.used - 1) },
        }));

        setRevokingSession(null);

        if (domain) {
            window.postMessage(
                {
                    type: 'MASP_DISCONNECT',
                    payload: { domain, sessionId },
                },
                window.location.origin
            );
        }

        router.delete(`/sessions/${sessionId}`, {
            onSuccess: () => toast.success('Session ended successfully'),
            onError: () => {
                toast.error('Failed to end session');
                router.reload();
            },
            preserveScroll: true,
        });
    };

    const handleRevokeAll = () => {
        if (localSessions.length === 0) return;

        if (confirm('Are you sure you want to end all active sessions? This will disconnect you from all services.')) {
            window.postMessage({ type: 'MASP_DISCONNECT_ALL' }, window.location.origin);

            router.post(
                route('user.sessions.revokeAll'),
                {},
                {
                    onSuccess: () => toast.success('All sessions ended'),
                    preserveScroll: true,
                }
            );
        }
    };

    return (
        <>
            <Head title="Dashboard" />
            <div className="space-y-6 pb-12">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                            Workspace Dashboard
                        </h1>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                            Launch encrypted service sessions and monitor your plan quotas.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <span
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                                isExtensionReady
                                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300'
                            }`}
                        >
                            <span
                                className={`w-2 h-2 rounded-full ${
                                    isExtensionReady ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                                }`}
                            />
                            {isExtensionReady
                                ? `Extension Synced (v${extensionVersion})`
                                : isExtensionInstalled
                                    ? 'Sign In to Extension'
                                    : 'Extension Required'}
                        </span>

                        {subscription && (
                            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                                {subscription.plan?.name} Plan
                            </span>
                        )}
                    </div>
                </div>

                {/* Extension Setup Callout when not ready */}
                {!isExtensionReady && (
                    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-indigo-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <p className="text-sm font-bold text-slate-900 dark:text-white">
                                {isExtensionInstalled
                                    ? 'Chrome Extension Installed — Sign In Required'
                                    : 'Install MASM Chrome Extension to Connect'}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                                {isExtensionInstalled
                                    ? 'Open the MASM extension icon in your Chrome toolbar and sign in with your account to enable 1-click encrypted sessions.'
                                    : '1-click encrypted cookie injection requires the MASM browser extension (v' + extensionVersion + ').'}
                            </p>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                            <button
                                type="button"
                                onClick={checkExtension}
                                className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white/80 dark:bg-white/5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/10 transition-colors"
                            >
                                Re-check
                            </button>
                            <Link
                                href="/extension"
                                className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-xs font-bold shadow-md hover:opacity-95 transition-opacity"
                            >
                                Setup Extension →
                            </Link>
                        </div>
                    </div>
                )}

                {/* Subscription + Capacity Cards */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 p-6 sm:p-7 text-white shadow-xl shadow-indigo-500/20">
                        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none" />
                        <div className="relative flex items-center justify-between mb-4">
                            <h3 className="text-base sm:text-lg font-bold tracking-tight">Active Subscription</h3>
                            {subscription && (
                                <span
                                    className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${
                                        subscription.status === 'active'
                                            ? 'bg-white/20 text-white'
                                            : 'bg-amber-400/25 text-amber-100'
                                    }`}
                                >
                                    {subscription.status}
                                </span>
                            )}
                        </div>

                        {subscription && subscription.plan ? (
                            <div className="relative space-y-4">
                                <div>
                                    <p className="text-3xl font-black leading-none mb-1">{subscription.plan.name}</p>
                                    <p className="text-xs text-indigo-100/80 font-medium">
                                        Renews:{' '}
                                        {subscription.current_period_end
                                            ? new Date(subscription.current_period_end).toLocaleDateString()
                                            : 'Active'}
                                    </p>
                                </div>
                                <div className="flex gap-6 pt-1">
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider text-indigo-100/75 font-bold">
                                            Sessions Used
                                        </p>
                                        <p className="text-lg font-extrabold mt-0.5">
                                            {localSessions.length}{' '}
                                            <span className="text-sm text-indigo-100/70 font-normal">
                                                / {subscription.plan.max_sessions}
                                            </span>
                                        </p>
                                    </div>
                                    <div className="w-px bg-white/20" />
                                    <div>
                                        <p className="text-[10px] uppercase tracking-wider text-indigo-100/75 font-bold">
                                            Billing Cycle
                                        </p>
                                        <p className="text-lg font-extrabold mt-0.5">Monthly</p>
                                    </div>
                                </div>
                                <Link
                                    href="/subscriptions"
                                    className="inline-flex items-center text-xs font-bold text-white/90 hover:text-white transition-colors group"
                                >
                                    Manage Subscription →
                                </Link>
                            </div>
                        ) : (
                            <div className="relative py-4 text-center sm:text-left">
                                <p className="text-white/90 mb-4 font-semibold text-sm">
                                    No active subscription plan yet. Pick a plan to unlock shared services.
                                </p>
                                <Link
                                    href="/subscriptions"
                                    className="inline-block px-5 py-2.5 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-extrabold shadow-lg transition-all uppercase tracking-wider"
                                >
                                    Unlock Premium Access
                                </Link>
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/10 p-6 flex flex-col justify-center shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                                Service Limit
                            </p>
                            <div className="flex items-baseline gap-2 mb-4">
                                <span className="text-3xl font-black text-slate-900 dark:text-white">
                                    {localStats.services.used}
                                </span>
                                <span className="text-sm font-bold text-slate-400">
                                    / {localStats.services.allowed}
                                </span>
                            </div>
                            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                                <div
                                    className="bg-gradient-to-r from-indigo-600 to-cyan-400 h-full transition-all duration-700"
                                    style={{
                                        width: `${Math.min(
                                            100,
                                            (localStats.services.used / (localStats.services.allowed || 1)) * 100
                                        )}%`,
                                    }}
                                />
                            </div>
                        </div>

                        <div className="rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/10 p-6 flex flex-col justify-center shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                                Session Capacity
                            </p>
                            <div className="flex items-baseline gap-2 mb-4">
                                <span className="text-3xl font-black text-slate-900 dark:text-white">
                                    {localStats.sessions.used}
                                </span>
                                <span className="text-sm font-bold text-slate-400">
                                    / {localStats.sessions.allowed}
                                </span>
                            </div>
                            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                                <div
                                    className="bg-gradient-to-r from-violet-600 to-fuchsia-400 h-full transition-all duration-700"
                                    style={{
                                        width: `${Math.min(
                                            100,
                                            (localStats.sessions.used / (localStats.sessions.allowed || 1)) * 100
                                        )}%`,
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Active Sessions */}
                <div className="rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/10 p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                        <div className="flex items-center gap-3">
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                                Current Active Sessions
                            </h3>
                            {localSessions.length > 0 && (
                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-2.5 py-1 rounded-full">
                                    {localSessions.length} Live
                                </span>
                            )}
                        </div>
                        {localSessions.length > 0 && (
                            <button
                                onClick={handleRevokeAll}
                                className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 uppercase tracking-wider transition-all px-3.5 py-2 rounded-xl border border-rose-500/25"
                            >
                                End All Sessions
                            </button>
                        )}
                    </div>

                    {localSessions.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {localSessions.map((s) => (
                                <div
                                    key={s.id}
                                    className="group rounded-2xl bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-white/10 p-4 hover:border-indigo-500/30 transition-all"
                                >
                                    <div className="flex items-start justify-between gap-3 mb-4">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div
                                                className="w-11 h-11 rounded-xl flex items-center justify-center text-white text-lg font-bold shadow-md shrink-0"
                                                style={{ backgroundColor: s.service?.color || '#4f46e5' }}
                                            >
                                                {s.service?.icon ? (
                                                    <img src={s.service.icon} alt="" className="w-6 h-6 object-contain" />
                                                ) : (
                                                    s.service?.name.charAt(0)
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="font-bold text-slate-900 dark:text-white truncate">
                                                    {s.service?.name}
                                                </p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                                    {s.service?.domain}
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setRevokingSession(s)}
                                            className="text-[10px] font-bold text-slate-900 bg-amber-400 hover:bg-amber-300 uppercase tracking-wider py-1.5 px-3 rounded-lg shadow-sm shrink-0"
                                        >
                                            End
                                        </button>
                                    </div>
                                    <div className="flex flex-col gap-1.5 pt-3 border-t border-slate-200 dark:border-white/10 text-xs">
                                        <div className="flex justify-between">
                                            <span className="text-slate-400 font-semibold">Established</span>
                                            <span className="text-slate-700 dark:text-slate-300 font-medium">
                                                {new Date(s.created_at).toLocaleTimeString([], {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-400 font-semibold">Valid Until</span>
                                            <span className="text-amber-600 dark:text-amber-400 font-bold">
                                                {new Date(s.expires_at).toLocaleTimeString([], {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12 bg-slate-50/70 dark:bg-slate-950/30 rounded-2xl border border-dashed border-slate-200 dark:border-white/10">
                            <p className="text-slate-600 dark:text-slate-400 font-semibold text-sm mb-1">
                                No Active Service Sessions
                            </p>
                            <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs mx-auto">
                                Click Connect on any unlocked service below to launch an encrypted session.
                            </p>
                        </div>
                    )}
                </div>

                {/* Available Services Catalog */}
                <div className="rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/10 p-6 shadow-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                                Available Services
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {localServices.filter((s) => s.is_unlocked).length} unlocked in your current plan
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2.5">
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search services..."
                                className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                            />
                            {categories.length > 1 && (
                                <select
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
                                >
                                    {categories.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>
                    </div>

                    {filteredServices.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                            {filteredServices.map((svc) => {
                                const usagePercent =
                                    svc.total_slots > 0
                                        ? Math.min(100, (svc.active_sessions / svc.total_slots) * 100)
                                        : 0;
                                const isConnecting = connectingId === svc.id;
                                return (
                                    <div
                                        key={svc.id}
                                        className={`group relative rounded-2xl border p-5 transition-all duration-300 ${
                                            svc.is_unlocked
                                                ? 'bg-slate-50/70 dark:bg-slate-800/30 border-slate-200 dark:border-white/10 hover:border-indigo-500/40 hover:bg-white dark:hover:bg-slate-800/50 shadow-sm hover:shadow-lg'
                                                : 'bg-slate-100/80 dark:bg-slate-950/40 border-slate-200 dark:border-white/5 opacity-65'
                                        }`}
                                    >
                                        {svc.category && svc.is_unlocked && (
                                            <span className="absolute top-4 right-4 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                                                {svc.category}
                                            </span>
                                        )}

                                        <div
                                            className={`w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl mb-4 shadow-md transition-transform ${
                                                svc.is_unlocked ? 'group-hover:scale-105' : 'grayscale'
                                            }`}
                                            style={{
                                                backgroundColor: svc.is_unlocked ? svc.color || '#4f46e5' : '#334155',
                                            }}
                                        >
                                            {svc.icon ? (
                                                <img
                                                    src={svc.icon}
                                                    alt=""
                                                    className="w-7 h-7 object-contain pointer-events-none"
                                                />
                                            ) : (
                                                <span className="font-bold">{svc.name.charAt(0)}</span>
                                            )}
                                        </div>

                                        <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1 truncate">
                                            {svc.name}
                                        </h4>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                            {svc.domain}
                                        </p>

                                        {svc.is_unlocked && (
                                            <div className="mt-3 space-y-1.5">
                                                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full transition-all duration-700"
                                                        style={{
                                                            width: `${usagePercent}%`,
                                                            backgroundColor: svc.color || '#4f46e5',
                                                        }}
                                                    />
                                                </div>
                                                <span className="block text-[10px] text-slate-600 dark:text-slate-400 font-semibold">
                                                    {svc.available} / {svc.total_slots} slots available
                                                </span>
                                            </div>
                                        )}

                                        {svc.is_unlocked ? (
                                            <button
                                                onClick={() => connectService(svc)}
                                                disabled={svc.available === 0 || !isExtensionReady || isConnecting}
                                                className={`w-full mt-4 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 ${
                                                    !isExtensionReady
                                                        ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-300 cursor-not-allowed border border-rose-200 dark:border-rose-500/30'
                                                        : svc.available > 0
                                                            ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white shadow-md shadow-indigo-500/20'
                                                            : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                                                }`}
                                            >
                                                {isConnecting
                                                    ? 'Connecting...'
                                                    : !isExtensionReady
                                                        ? 'MASM Extension not detected'
                                                        : svc.available > 0
                                                            ? '⚡ Connect'
                                                            : 'No Slots Available'}
                                            </button>
                                        ) : (
                                            <Link
                                                href="/subscriptions"
                                                className="block w-full mt-4 py-2.5 rounded-xl text-xs font-bold text-center bg-slate-200/70 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-cyan-300 border border-slate-300/60 dark:border-white/10 transition-all"
                                            >
                                                🔒 Upgrade to Unlock
                                            </Link>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="text-center py-12 bg-slate-50 dark:bg-slate-950/20 rounded-2xl border border-dashed border-slate-200 dark:border-white/10">
                            <p className="text-slate-500 text-sm font-medium">
                                {localServices.length > 0
                                    ? 'No services match your search filter.'
                                    : 'No services published yet.'}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            <Modal show={revokingSession !== null} onClose={() => setRevokingSession(null)} maxWidth="md">
                <div className="p-6 bg-white dark:bg-slate-900">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">End Service Session</h2>
                    <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm">
                        Are you sure you want to end your active session on{' '}
                        <span className="text-slate-900 dark:text-white font-bold">
                            {revokingSession?.service?.name}
                        </span>
                        ? This will immediately disconnect you from the service.
                    </p>
                    <div className="flex justify-end gap-3">
                        <button
                            onClick={() => setRevokingSession(null)}
                            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-white text-sm font-semibold"
                        >
                            Keep Active
                        </button>
                        <button
                            onClick={confirmRevoke}
                            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold shadow-lg shadow-rose-500/20"
                        >
                            End Session Now
                        </button>
                    </div>
                </div>
            </Modal>
        </>
    );
}

Dashboard.layout = (page: ReactNode) => <UserLayout>{page}</UserLayout>;
