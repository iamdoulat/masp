import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link } from '@inertiajs/react';
import { ReactNode } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
    PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';

interface Props {
    revenue: { monthly: number; yearly: number };
    userGrowth: { date: string; count: number }[];
    subscriptionDistribution: { name: string; value: number }[];
    popularServices: { name: string; value: number }[];
    recentUsers: { id: number; username: string; email: string; created_at: string; plan: string }[];
    global: { totalUsers: number; totalAccounts: number; totalServices: number; activeSessions: number };
    financialChart: { month: string; revenue: number; expenses: number }[];
    health?: {
        pendingSubscriptions: number;
        expiringAccounts: number;
        queuedJobs: number;
        failedJobs: number;
        extensionVersion: string;
        queueDriver: string;
        cacheDriver: string;
        phpVersion: string;
        generatedAt: string;
    };
}

const PIE_COLORS = ['#4f46e5', '#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'];

const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload) return null;
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 shadow-2xl">
            <p className="text-slate-500 dark:text-slate-400 text-xs font-bold mb-1">{label}</p>
            {payload.map((p: any, i: number) => (
                <p key={i} className="text-sm" style={{ color: p.color }}>
                    <span className="font-medium">{p.name}: </span>
                    <span className="font-bold">${Number(p.value).toLocaleString()}</span>
                </p>
            ))}
        </div>
    );
};

export default function Dashboard({
    revenue,
    userGrowth,
    subscriptionDistribution,
    popularServices,
    recentUsers,
    global: g,
    financialChart,
    health,
}: Props) {
    const stats = [
        { label: 'Total Users', value: g.totalUsers, icon: '👥', gradient: 'from-indigo-500 to-cyan-400', badge: 'Accounts' },
        { label: 'Active Services', value: g.totalServices, icon: '🎬', gradient: 'from-violet-500 to-fuchsia-400', badge: 'Catalog' },
        { label: 'Credential Pools', value: g.totalAccounts, icon: '🔑', gradient: 'from-amber-500 to-orange-400', badge: 'AES-256' },
        { label: 'Live Sessions', value: g.activeSessions, icon: '🔗', gradient: 'from-emerald-500 to-teal-400', badge: '120s Pulse' },
    ];

    const quickLinks = [
        { label: 'Manage Services', href: '/admin/services', color: 'from-indigo-600 to-violet-600' },
        { label: 'Account Pools', href: '/admin/accounts', color: 'from-violet-600 to-fuchsia-600' },
        { label: 'Users & Locks', href: '/admin/users', color: 'from-cyan-600 to-blue-600' },
        { label: 'Subscriptions', href: '/admin/subscriptions', color: 'from-emerald-600 to-teal-600' },
        { label: 'Live Sessions', href: '/admin/sessions', color: 'from-amber-600 to-orange-600' },
        { label: 'Extension ZIP', href: '/admin/extensions', color: 'from-slate-800 to-slate-700' },
    ];

    const maxPopular = popularServices?.length ? Math.max(...popularServices.map(s => s.value)) : 1;

    return (
        <>
            <Head title="Admin Dashboard" />
            <div className="space-y-6">
                {/* Header */}
                <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 p-6 sm:p-7 text-white shadow-xl shadow-indigo-500/20">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold uppercase tracking-wider mb-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                                MASM Command Center
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Platform Overview &amp; Analytics</h1>
                            <p className="text-indigo-100 text-xs sm:text-sm mt-1">
                                Real-time session concurrency, subscription health, and queue telemetry.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {health && (
                                <span className="text-xs font-semibold bg-black/20 border border-white/15 px-3.5 py-2 rounded-xl backdrop-blur-sm">
                                    PHP {health.phpVersion} • Ext v{health.extensionVersion}
                                </span>
                            )}
                            <Link
                                href="/"
                                className="text-xs font-bold bg-white text-indigo-700 hover:bg-indigo-50 px-4 py-2 rounded-xl shadow-md transition-colors"
                            >
                                View Landing Page →
                            </Link>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap gap-2">
                        {quickLinks.map((q) => (
                            <Link
                                key={q.href}
                                href={q.href}
                                className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold backdrop-blur-sm transition-all"
                            >
                                {q.label}
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Operational Health & Queue Telemetry */}
                {health && (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                        <Link
                            href="/admin/subscriptions"
                            className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 p-4 flex items-center justify-between hover:border-indigo-400/50 transition-all"
                        >
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Pending Approvals</p>
                                <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{health.pendingSubscriptions}</p>
                            </div>
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${health.pendingSubscriptions > 0 ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'}`}>
                                {health.pendingSubscriptions > 0 ? 'Review' : 'Clear'}
                            </span>
                        </Link>

                        <Link
                            href="/admin/accounts"
                            className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 p-4 flex items-center justify-between hover:border-indigo-400/50 transition-all"
                        >
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Expiring Cookies (3d)</p>
                                <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{health.expiringAccounts}</p>
                            </div>
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${health.expiringAccounts > 0 ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'}`}>
                                {health.expiringAccounts > 0 ? 'Action' : 'Healthy'}
                            </span>
                        </Link>

                        <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 p-4 flex items-center justify-between">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Laravel Queue ({health.queueDriver})</p>
                                <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{health.queuedJobs} queued</p>
                            </div>
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${health.failedJobs > 0 ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300' : 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'}`}>
                                {health.failedJobs} failed
                            </span>
                        </div>

                        <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 p-4 flex items-center justify-between">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Cache &amp; Runtime</p>
                                <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5 capitalize">{health.cacheDriver}</p>
                            </div>
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                                Cached
                            </span>
                        </div>
                    </div>
                )}

                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {stats.map(s => (
                        <div key={s.label} className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900/70 backdrop-blur-md border border-slate-200/80 dark:border-white/10 p-6 group hover:-translate-y-0.5 transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-indigo-500/10">
                            <div className={`absolute top-0 right-0 w-28 h-28 bg-gradient-to-br ${s.gradient} opacity-10 rounded-full -translate-y-8 translate-x-8 group-hover:opacity-20 transition-opacity`} />
                            <div className="relative z-10">
                                <div className="flex items-center justify-between mb-4">
                                    <span className="text-3xl">{s.icon}</span>
                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300">
                                        {s.badge}
                                    </span>
                                </div>
                                <p className="text-3xl font-black text-slate-950 dark:text-white tracking-tighter">{s.value.toLocaleString()}</p>
                                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-1.5 uppercase tracking-widest">{s.label}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Revenue & Expense Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-3xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-500/20 p-5 shadow-sm">
                        <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-2">Monthly Revenue</p>
                        <p className="text-2xl font-black text-slate-950 dark:text-white">${revenue.monthly?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div className="rounded-3xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-500/20 p-5 shadow-sm">
                        <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-2">Yearly Revenue (Est.)</p>
                        <p className="text-2xl font-black text-slate-950 dark:text-gray-100">${revenue.yearly?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div className="rounded-3xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-500/20 p-5 shadow-sm">
                        <p className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest mb-2">Monthly Expenses</p>
                        <p className="text-2xl font-black text-slate-950 dark:text-white">
                            ${(revenue.monthly * 0.3).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                    </div>
                    <div className="rounded-3xl bg-cyan-50/60 dark:bg-cyan-950/30 border border-cyan-200/60 dark:border-cyan-500/20 p-5 shadow-sm">
                        <p className="text-[10px] font-black text-cyan-600 dark:text-cyan-400 uppercase tracking-widest mb-2">Monthly Net Profit</p>
                        <p className="text-2xl font-black text-slate-950 dark:text-white">
                            ${(revenue.monthly * 0.7).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                    </div>
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/10 p-6 backdrop-blur-md shadow-sm">
                        <h3 className="text-lg font-black text-slate-950 dark:text-white mb-1 tracking-tight">Revenue vs Expenses</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 font-medium">Last 6 months financial overview</p>
                        <ResponsiveContainer width="100%" height={290}>
                            <BarChart data={financialChart} barGap={4} barCategoryGap="20%">
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="month" tick={{ fill: '#6b7280', fontSize: 12 }} axisLine={{ stroke: '#e5e7eb' }} />
                                <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} axisLine={{ stroke: '#e5e7eb' }} tickFormatter={(v) => `$${v}`} />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend wrapperStyle={{ color: '#6b7280', fontSize: 12 }} />
                                <Bar dataKey="revenue" name="Revenue" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                                <Bar dataKey="expenses" name="Expenses" fill="#e11d48" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/10 p-6 backdrop-blur-md shadow-sm">
                        <h3 className="text-lg font-black text-slate-950 dark:text-white mb-1 tracking-tight">Subscriptions</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium">Active plan distribution</p>
                        {subscriptionDistribution?.length > 0 ? (
                            <>
                                <ResponsiveContainer width="100%" height={210}>
                                    <PieChart>
                                        <Pie
                                            data={subscriptionDistribution}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={52}
                                            outerRadius={82}
                                            paddingAngle={4}
                                            dataKey="value"
                                            stroke="none"
                                        >
                                            {subscriptionDistribution.map((_, i) => (
                                                <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: 12, fontSize: 12, color: '#111827' }}
                                            itemStyle={{ color: '#4f46e5' }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="space-y-2 mt-2">
                                    {subscriptionDistribution.map((s, i) => (
                                        <div key={i} className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                                                <span className="text-slate-600 dark:text-slate-300 text-sm">{s.name}</span>
                                            </div>
                                            <span className="text-slate-900 dark:text-white font-bold text-sm">{s.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="flex items-center justify-center h-[210px] text-slate-500 text-sm">No active subscriptions yet</div>
                        )}
                    </div>
                </div>

                {/* User Growth Area Chart */}
                {userGrowth?.length > 0 && (
                    <div className="rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/10 p-6 backdrop-blur-sm shadow-sm">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">User Growth</h3>
                        <p className="text-xs text-slate-500 mb-6">New registrations over the last 30 days</p>
                        <ResponsiveContainer width="100%" height={240}>
                            <AreaChart data={userGrowth}>
                                <defs>
                                    <linearGradient id="userGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={{ stroke: '#e5e7eb' }}
                                    tickFormatter={(d) => new Date(d).toLocaleDateString('en', { month: 'short', day: 'numeric' })} />
                                <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} axisLine={{ stroke: '#e5e7eb' }} allowDecimals={false} />
                                <Tooltip
                                    contentStyle={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: 12, fontSize: 12, color: '#111827' }}
                                    labelStyle={{ color: '#6b7280' }}
                                    itemStyle={{ color: '#4f46e5' }}
                                    labelFormatter={(d) => new Date(d).toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' })}
                                />
                                <Area type="monotone" dataKey="count" name="New Users" stroke="#6366f1" strokeWidth={2} fill="url(#userGrad)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                )}

                {/* Popular Services & Recent Users */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/10 p-6 backdrop-blur-sm shadow-sm">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Popular Services</h3>
                        <p className="text-xs text-slate-500 mb-5">Most used in the last 7 days</p>
                        {popularServices?.length ? (
                            <div className="space-y-4">
                                {popularServices.map((s, i) => (
                                    <div key={i}>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span className="text-slate-700 dark:text-slate-200 text-sm font-semibold">{s.name}</span>
                                            <span className="text-xs text-indigo-600 dark:text-cyan-300 font-bold">{s.value} sessions</span>
                                        </div>
                                        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 transition-all duration-500"
                                                style={{ width: `${(s.value / maxPopular) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : <p className="text-slate-500 text-sm">No session data yet</p>}
                    </div>

                    <div className="rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-white/10 p-6 backdrop-blur-sm shadow-sm">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Recent Users</h3>
                        <p className="text-xs text-slate-500 mb-5">Latest registrations</p>
                        {recentUsers?.length ? (
                            <div className="space-y-3">
                                {recentUsers.map(u => (
                                    <div key={u.id} className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/30 border border-slate-200/80 dark:border-white/5 hover:border-indigo-300 dark:hover:border-white/15 transition-colors">
                                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 flex items-center justify-center text-white text-sm font-bold shrink-0 shadow-sm">
                                            {u.username?.charAt(0)?.toUpperCase() || 'U'}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-slate-900 dark:text-slate-100 text-sm font-bold truncate">{u.username}</p>
                                            <p className="text-indigo-600 dark:text-cyan-300 text-xs font-semibold truncate">{u.email}</p>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <span className="text-[10px] px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-bold uppercase tracking-wider border border-indigo-100 dark:border-indigo-500/20">{u.plan}</span>
                                            <p className="text-slate-500 text-[10px] mt-1 font-medium">{new Date(u.created_at).toLocaleDateString()}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : <p className="text-slate-500 text-sm">No users yet</p>}
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = (page: ReactNode) => <AdminLayout>{page}</AdminLayout>;
