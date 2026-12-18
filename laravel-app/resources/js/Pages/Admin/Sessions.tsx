import AdminLayout from '@/Layouts/AdminLayout';
import { Head, router } from '@inertiajs/react';
import { ReactNode, useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Modal from '@/Components/Modal';
import Dropdown from '@/Components/Dropdown';

interface Session { id: number; user: { id: number; username: string; email: string } | null; service: { name: string; icon: string } | null; status: string; is_live: boolean; ip_address: string; created_at: string; expires_at: string; last_pulse_at: string; }

interface PaginatedSessions {
    data: Session[];
    links: { url: string | null; label: string; active: boolean }[];
    total: number;
    current_page: number;
    per_page: number;
}

export default function Sessions({ sessions, filters }: { sessions: PaginatedSessions, filters: any }) {
    const [revokingSession, setRevokingSession] = useState<Session | null>(null);
    const [showReleaseAll, setShowReleaseAll] = useState(false);
    const [showClearInactive, setShowClearInactive] = useState(false);
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [perPage, setPerPage] = useState(Number(filters.per_page) || 10);

    const activeSessionsCount = sessions.data.filter(s => s.status === 'active').length;

    const applyFilters = () => {
        router.get(route('admin.sessions.index'), {
            search,
            status,
            per_page: perPage
        }, {
            preserveState: true,
            replace: true
        });
    };

    const confirmRevoke = () => {
        if (!revokingSession) return;
        router.delete(`/admin/sessions/${revokingSession.id}`, {
            onSuccess: () => {
                toast.success('Session revoked successfully');
                setRevokingSession(null);
            },
            onError: () => toast.error('Failed to revoke session'),
            preserveScroll: true
        });
    };

    return (
        <>
            <Head title="Sessions" />
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <h1 className="text-2xl font-black text-slate-950 dark:text-white tracking-tight">Sessions</h1>
                    <div className="flex flex-wrap items-center gap-3">
                        {/* Search */}
                        <div className="relative group">
                            <input
                                type="text"
                                placeholder="Search user or service..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                className="bg-white dark:bg-gray-800 border-slate-200 dark:border-gray-700 text-slate-900 dark:text-white rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 w-full sm:w-64 transition-all shadow-[0_4px_12px_rgba(0,0,0,0.03)] group-hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] outline-none"
                            />
                            <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 transition-colors group-hover:text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        </div>

                        {/* Status Filter */}
                        <select
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                router.get(route('admin.sessions.index'), { search, status: e.target.value, per_page: perPage }, { preserveState: true });
                            }}
                            className="bg-white dark:bg-gray-800 border-slate-200 dark:border-gray-700 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-[0_4px_12px_rgba(0,0,0,0.03)] outline-none transition-all cursor-pointer appearance-none bg-none"
                        >
                            <option value="">All Status</option>
                            <option value="active">Active</option>
                            <option value="revoked">Revoked</option>
                            <option value="expired">Expired</option>
                        </select>

                        {/* Per Page */}
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-400 font-medium">Rows:</span>
                            <select
                                value={perPage}
                                onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setPerPage(val);
                                    router.get(route('admin.sessions.index'), { search, status, per_page: val }, { preserveState: true });
                                }}
                                className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-indigo-600 dark:text-indigo-400 font-black rounded-lg px-2 py-1.5 text-xs focus:ring-indigo-500 border-2 border-indigo-500/20 shadow-sm dark:shadow-none transition-all outline-none appearance-none bg-none cursor-pointer"
                            >
                                {[10, 50, 100, 500].map(n => <option key={n} value={n}>{n}</option>)}
                            </select>
                        </div>

                        {/* Clear Filters */}
                        {(search || status) && (
                            <button
                                onClick={() => {
                                    setSearch('');
                                    setStatus('');
                                    router.get(route('admin.sessions.index'), { per_page: perPage });
                                }}
                                className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-white transition-colors"
                            >
                                Clear
                            </button>
                        )}
                        
                        {activeSessionsCount > 0 && (
                            <button
                                onClick={() => setShowReleaseAll(true)}
                                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-black transition-all shadow-[0_8px_20px_rgba(225,29,72,0.2)] hover:shadow-rose-500/40 hover:-translate-y-0.5 active:scale-95 flex items-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                Mass Release ({activeSessionsCount})
                            </button>
                        )}
                        <button
                            onClick={() => setShowClearInactive(true)}
                            className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-black transition-all shadow-[0_8px_20px_rgba(15,23,42,0.2)] hover:shadow-slate-500/40 hover:-translate-y-0.5 active:scale-95 flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            Clear Inactive Logs
                        </button>
                    </div>
                </div>

                <div className="rounded-3xl bg-white dark:bg-gray-900/60 border border-slate-100 dark:border-gray-800/50 overflow-hidden backdrop-blur-md shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead><tr className="border-b border-slate-50 dark:border-gray-800/50 bg-slate-50/20 dark:bg-gray-800/10">
                                {['User', 'Service', 'Status', 'IP', 'Created', 'Expires', 'Pulse'].map(h => (
                                    <th key={h} className="px-6 py-4 text-left text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest">{h}</th>
                                ))}
                                <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest">Actions</th>
                            </tr></thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/30">
                                {sessions.data.map(s => (
                                    <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-gray-800/20 transition-all duration-300 group">
                                        <td className="px-6 py-4">
                                            <div className="font-black text-slate-950 dark:text-gray-100 tracking-tight group-hover:text-indigo-600 transition-colors uppercase">{s.user?.username ?? '—'}</div>
                                            <div className="text-[11px] text-slate-500 dark:text-indigo-400/80 font-bold">{s.user?.email}</div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-900 dark:text-gray-300 font-black tracking-tight">{s.service?.name ?? '—'}</td>
                                        <td className="px-4 py-4">
                                            {s.status === 'active' ? (
                                                s.is_live ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-black border border-emerald-500/20 uppercase">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                                        Live
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 text-[10px] font-black border border-amber-500/20 uppercase">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                                        Stale
                                                    </span>
                                                )
                                            ) : (
                                                <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-500 text-[10px] font-black border border-gray-200 dark:border-gray-700 uppercase">
                                                    {s.status}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-4 text-sm text-gray-500 font-mono">{s.ip_address}</td>
                                        <td className="px-4 py-4 text-xs text-gray-500 font-medium">{s.created_at ? new Date(s.created_at).toLocaleString() : '—'}</td>
                                        <td className="px-4 py-4 text-xs text-gray-500 font-medium">{s.expires_at ? new Date(s.expires_at).toLocaleString() : '—'}</td>
                                        <td className="px-4 py-4 text-xs text-gray-500 font-bold">{s.last_pulse_at ? new Date(s.last_pulse_at).toLocaleTimeString() : '—'}</td>
                                        <td className="px-4 py-4 text-right">
                                            <Dropdown>
                                                <Dropdown.Trigger>
                                                    <button className="p-1 rounded-full hover:bg-gray-800 transition-colors text-gray-400 hover:text-white">
                                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                                                        </svg>
                                                    </button>
                                                </Dropdown.Trigger>
                                                <Dropdown.Content align="right" width="48" contentClasses="py-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                                                    <button
                                                        onClick={() => setRevokingSession(s)}
                                                        className="block w-full px-4 py-2 text-start text-sm leading-5 text-red-600 dark:text-red-500 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none transition duration-150 ease-in-out font-bold uppercase tracking-tighter"
                                                    >
                                                        Revoke Session
                                                    </button>
                                                </Dropdown.Content>
                                            </Dropdown>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {sessions.data.length === 0 && <p className="text-center py-16 text-gray-500 italic">No matching sessions found</p>}
                </div>

                {/* Pagination */}
                {sessions.links.length > 0 && (
                    <div className="flex items-center justify-end gap-2 mt-8">
                        {sessions.links.map((link, i) => (
                            <button
                                key={i}
                                disabled={!link.url}
                                onClick={() => link.url && router.get(link.url, { search, status, per_page: perPage }, { preserveState: true })}
                                className={`
                                    h-10 flex items-center justify-center rounded-lg text-sm font-bold transition-all px-4 min-w-[2.5rem]
                                    ${link.active ? 'bg-amber-500 text-gray-900 shadow-lg shadow-amber-500/40' : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-transparent hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-700 dark:hover:text-white shadow-sm'}
                                    ${!link.url ? 'opacity-20 cursor-not-allowed grayscale' : 'cursor-pointer'}
                                `}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </div>

            <Modal show={revokingSession !== null} onClose={() => setRevokingSession(null)} maxWidth="md">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2 underline decoration-red-500 underline-offset-4">Confirm Revocation</h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">Are you sure you want to revoke the session for user <span className="text-amber-600 dark:text-amber-500 font-black">{revokingSession?.user?.username}</span>? This will immediately disconnect their extension.</p>
                    <div className="flex justify-end gap-3">
                        <button onClick={() => setRevokingSession(null)} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm font-bold transition-colors">Cancel</button>
                        <button onClick={confirmRevoke} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-bold transition-colors shadow-lg shadow-red-500/30">Revoke Session</button>
                    </div>
                </div>
            </Modal>

            <Modal show={showReleaseAll} onClose={() => setShowReleaseAll(false)} maxWidth="md">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <h2 className="text-xl font-black text-gray-900 dark:text-white mb-2">Mass Release</h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-4 font-medium">This will terminate <span className="text-red-500 font-black underline">{activeSessionsCount} active sessions</span> across the system.</p>
                    <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 mb-6">
                        <p className="text-amber-600 dark:text-amber-500 text-xs font-bold leading-tight uppercase tracking-widest">Warning: Users will be disconnected immediately and slots will be cleared.</p>
                    </div>
                    <div className="flex justify-end gap-3">
                        <button onClick={() => setShowReleaseAll(false)} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm font-black transition-colors">Cancel</button>
                        <button
                            onClick={() => {
                                router.delete('/admin/sessions', {
                                    onSuccess: () => {
                                        toast.success('All active sessions released');
                                        setShowReleaseAll(false);
                                    },
                                    onError: () => toast.error('Failed to release sessions'),
                                    preserveScroll: true
                                });
                            }}
                            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-black transition-colors shadow-lg shadow-red-500/40"
                        >
                            Mass Release All
                        </button>
                    </div>
                </div>
            </Modal>

            <Modal show={showClearInactive} onClose={() => setShowClearInactive(false)} maxWidth="md">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <h2 className="text-xl font-black text-gray-900 dark:text-white mb-2">Prune Session Logs</h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6 font-medium">This will permanently delete <span className="text-indigo-500 font-bold underline">all revoked and expired</span> session records from the database. Active sessions will not be affected.</p>
                    <div className="flex justify-end gap-3">
                        <button onClick={() => setShowClearInactive(false)} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm font-black transition-colors">Cancel</button>
                        <button
                            onClick={() => {
                                router.delete('/admin/sessions/inactive', {
                                    onSuccess: () => {
                                        toast.success('Inactive session logs cleared');
                                        setShowClearInactive(false);
                                    },
                                    onError: () => toast.error('Failed to clear logs'),
                                    preserveScroll: true
                                });
                            }}
                            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-black transition-colors shadow-lg shadow-indigo-500/40"
                        >
                            Clear Inactive Logs
                        </button>
                    </div>
                </div>
            </Modal>
        </>
    );
}

Sessions.layout = (page: ReactNode) => <AdminLayout>{page}</AdminLayout>;
