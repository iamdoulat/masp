import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, router } from '@inertiajs/react';
import { FormEvent, ReactNode, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '@/Components/Modal';
import Dropdown from '@/Components/Dropdown';

interface AccountItem {
    id: number; email: string; status: string; max_users: number; notes: string;
    cookies_updated_at: string | null; cookies_expire_at: string | null; 
    hasCookies: boolean; activeSessions: number;
    service: { id: number; name: string; icon: string } | null; created_at: string;
}

interface PaginatedAccounts {
    data: AccountItem[];
    links: { url: string | null; label: string; active: boolean }[];
    total: number;
    current_page: number;
    per_page: number;
}

export default function Accounts({ accounts, services, filters }: { 
    accounts: PaginatedAccounts; 
    services: { id: number; name: string }[];
    filters: any;
}) {
    const [showForm, setShowForm] = useState(false);
    const [editingAccount, setEditingAccount] = useState<AccountItem | null>(null);
    const [deletingAccount, setDeletingAccount] = useState<AccountItem | null>(null);
    const [editCookiesStr, setEditCookiesStr] = useState('');

    const [search, setSearch] = useState(filters.search || '');
    const [serviceFilter, setServiceFilter] = useState(filters.service_id || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [perPage, setPerPage] = useState(Number(filters.per_page) || 10);

    const applyFilters = () => {
        router.get(route('admin.accounts.index'), {
            search,
            service_id: serviceFilter,
            status: statusFilter,
            per_page: perPage
        }, {
            preserveState: true,
            replace: true
        });
    };

    const { data, setData, post, processing, reset } = useForm({ service_id: '', email: '', password: '', max_users: 1, notes: '' });

    const handleClearCookies = (acc: AccountItem) => {
        if (confirm(`Are you sure you want to clear cookies for ${acc.email}?`)) {
            router.post(route('accounts.clearCookies', acc.id), {}, {
                onSuccess: () => toast.success('Cookies cleared successfully'),
            });
        }
    };

    const { data: editData, setData: setEditData, put, processing: editProcessing, reset: resetEdit } = useForm({ password: '', max_users: 1, status: 'active', notes: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/accounts', {
            onSuccess: () => {
                toast.success('Account created successfully');
                reset();
                setShowForm(false);
            },
            onError: () => toast.error('Failed to create account')
        });
    };

    const openEdit = (acc: AccountItem) => {
        setEditData({ password: '', max_users: acc.max_users, status: acc.status, notes: acc.notes });
        setEditCookiesStr('');
        setEditingAccount(acc);
    };

    const submitEdit = (e: FormEvent) => {
        e.preventDefault();
        if (!editingAccount) return;

        let parsedCookies = undefined;
        if (editCookiesStr.trim()) {
            try {
                parsedCookies = JSON.parse(editCookiesStr);
            } catch (err) {
                toast.error('Invalid JSON format for cookies');
                return;
            }
        }

        const payload: any = {
            max_users: editData.max_users,
            status: editData.status,
            notes: editData.notes,
        };
        if (editData.password) payload.password = editData.password;
        if (parsedCookies) payload.cookies = parsedCookies;

        router.put(`/admin/accounts/${editingAccount.id}`, payload, {
            onSuccess: () => {
                toast.success('Account updated successfully');
                setEditingAccount(null);
            },
            onError: () => toast.error('Failed to update account')
        });
    };

    const confirmDelete = () => {
        if (!deletingAccount) return;
        router.delete(`/admin/accounts/${deletingAccount.id}`, {
            onSuccess: () => {
                toast.success('Account deleted successfully');
                setDeletingAccount(null);
            },
            onError: () => toast.error('Failed to delete account'),
            preserveScroll: true
        });
    };

    return (
        <>
            <Head title="Accounts" />
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-black text-slate-950 dark:text-white tracking-tight">Accounts</h1>
                    <button onClick={() => setShowForm(!showForm)} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-black transition-all shadow-[0_8px_20px_rgba(79,70,229,0.2)] hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:scale-95">
                        {showForm ? 'Cancel' : '+ Add Account'}
                    </button>
                </div>

                <Modal show={showForm} onClose={() => { setShowForm(false); reset(); }} maxWidth="lg">
                    <div className="p-8 bg-white dark:bg-gray-900">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add New Account</h2>
                            <button onClick={() => { setShowForm(false); reset(); }} className="text-gray-500 hover:text-gray-700 dark:hover:text-white transition-colors">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid grid-cols-1 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Service</label>
                                    <select value={data.service_id} onChange={e => setData('service_id', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" required>
                                        <option value="">Select Service...</option>
                                        {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                                    <input type="email" value={data.email} onChange={e => setData('email', e.target.value)} placeholder="e.g. netflix@example.com"
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" required />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Password</label>
                                    <input type="text" value={data.password} onChange={e => setData('password', e.target.value)} placeholder="Account password"
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" required />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Max Users (Slots)</label>
                                    <input type="number" min={1} value={data.max_users} onChange={e => setData('max_users', parseInt(e.target.value))}
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" required />
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100 dark:border-gray-800/50">
                                <button type="button" onClick={() => { setShowForm(false); reset(); }}
                                    className="px-6 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm font-bold transition-all">
                                    Cancel
                                </button>
                                <button type="submit" disabled={processing}
                                    className="px-8 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all active:scale-95">
                                    Create Account
                                </button>
                            </div>
                        </form>
                    </div>
                </Modal>

                {/* Accounts Table */}
                <div className="rounded-3xl bg-white dark:bg-gray-900/60 border border-slate-100 dark:border-gray-800/50 overflow-hidden backdrop-blur-md shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                    <div className="px-6 py-5 border-b border-slate-50 dark:border-gray-800/50 bg-slate-50/30 dark:bg-gray-800/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <h3 className="text-lg font-black text-slate-950 dark:text-white tracking-tight">Accounts List</h3>
                        <div className="flex flex-wrap items-center gap-3">
                            {/* Search */}
                            <div className="relative group">
                                <input
                                    type="text"
                                    placeholder="Search email..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                    className="bg-white dark:bg-gray-800 border-slate-200 dark:border-gray-700 text-slate-900 dark:text-white rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 w-full sm:w-64 transition-all shadow-[0_4px_12px_rgba(0,0,0,0.03)] group-hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] outline-none"
                                />
                                <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 transition-colors group-hover:text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                            </div>

                            {/* Service Filter */}
                            <select
                                value={serviceFilter}
                                onChange={(e) => {
                                    setServiceFilter(e.target.value);
                                    router.get(route('admin.accounts.index'), { search, service_id: e.target.value, status: statusFilter, per_page: perPage }, { preserveState: true });
                                }}
                                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-indigo-500 shadow-sm dark:shadow-none transition-all"
                            >
                                <option value="">All Services</option>
                                {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>

                            {/* Status Filter */}
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    router.get(route('admin.accounts.index'), { search, service_id: serviceFilter, status: e.target.value, per_page: perPage }, { preserveState: true });
                                }}
                                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-indigo-500 shadow-sm dark:shadow-none transition-all"
                            >
                                <option value="">All Status</option>
                                <option value="active">Active</option>
                                <option value="suspended">Suspended</option>
                            </select>

                            {/* Per Page */}
                            <div className="flex items-center gap-2 ml-2">
                                <span className="text-xs text-gray-400 font-medium">Rows:</span>
                                <select
                                    value={perPage}
                                    onChange={(e) => {
                                        const val = Number(e.target.value);
                                        setPerPage(val);
                                        router.get(route('admin.accounts.index'), { search, service_id: serviceFilter, status: statusFilter, per_page: val }, { preserveState: true });
                                    }}
                                    className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-indigo-600 dark:text-indigo-400 font-black rounded-lg px-2 py-1.5 text-xs focus:ring-indigo-500 border-2 border-indigo-500/20 shadow-sm dark:shadow-none transition-all outline-none appearance-none bg-none cursor-pointer"
                                >
                                    {[10, 50, 100, 500].map(n => <option key={n} value={n}>{n}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead><tr className="border-b border-slate-50 dark:border-gray-800/50 bg-slate-50/20 dark:bg-gray-800/10">
                                {['Service', 'Email', 'Status', 'Slots', 'Active', 'Cookies', 'Expiration'].map(h => (
                                    <th key={h} className="px-6 py-4 text-left text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest">{h}</th>
                                ))}
                                <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest">Actions</th>
                            </tr></thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/30">
                                {accounts.data.map(acc => {
                                    const isExpired = acc.cookies_expire_at && new Date(acc.cookies_expire_at) < new Date();
                                    const isExpiringSoon = acc.cookies_expire_at && 
                                        new Date(acc.cookies_expire_at) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) &&
                                        !isExpired;

                                    return (
                                        <tr key={acc.id} className="hover:bg-slate-50/50 dark:hover:bg-gray-800/20 transition-all duration-300 group">
                                            <td className="px-6 py-4 text-sm text-slate-950 dark:text-white font-black tracking-tight">{acc.service?.name ?? '—'}</td>
                                            <td className="px-6 py-4 text-sm text-slate-600 dark:text-gray-200 font-bold">{acc.email}</td>
                                            <td className="px-4 py-4"><span className={`text-[10px] font-black uppercase px-2 py-1 rounded-full border ${acc.status === 'active' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'}`}>{acc.status}</span></td>
                                            <td className="px-4 py-4 text-sm text-gray-900 dark:text-gray-100 font-bold">{acc.max_users}</td>
                                            <td className="px-4 py-4 text-sm text-cyan-600 dark:text-cyan-400 font-black tracking-widest">{acc.activeSessions}</td>
                                            <td className="px-4 py-4"><span className={`text-[10px] font-black uppercase px-2 py-1 rounded-full border ${acc.hasCookies ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700'}`}>{acc.hasCookies ? 'Yes' : 'No'}</span></td>
                                            <td className="px-4 py-4">
                                                {acc.cookies_expire_at ? (() => {
                                                    const date = new Date(acc.cookies_expire_at);
                                                    if (isNaN(date.getTime())) return <span className="text-xs text-red-500 font-bold italic">Invalid Date</span>;
                                                    
                                                    return (
                                                        <div className="flex flex-col">
                                                            <div className="flex items-center gap-1.5">
                                                                <div className={`w-1.5 h-1.5 rounded-full ${isExpired ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' : isExpiringSoon ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'}`} />
                                                                <span className={`text-[11px] font-black uppercase ${isExpired ? 'text-red-400' : isExpiringSoon ? 'text-amber-400' : 'text-emerald-400'}`}>
                                                                    {date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                                                </span>
                                                            </div>
                                                            <span className="text-[10px] font-bold text-gray-600 ml-3">
                                                                {date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                                                                {isExpired && ' (Expired)'}
                                                            </span>
                                                        </div>
                                                    );
                                                })() : (
                                                    <span className="text-xs text-gray-600 font-bold italic uppercase tracking-tighter">No date</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                <Dropdown>
                                                    <Dropdown.Trigger>
                                                        <button className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors text-gray-400 hover:text-gray-600 dark:hover:text-white">
                                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                                                            </svg>
                                                        </button>
                                                    </Dropdown.Trigger>
                                                    <Dropdown.Content align="right" width="48" contentClasses="py-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                                                        <button
                                                            onClick={() => openEdit(acc)}
                                                            className="block w-full px-4 py-2 text-start text-sm leading-5 text-indigo-600 dark:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none transition duration-150 ease-in-out font-black uppercase tracking-tighter"
                                                        >
                                                            Edit Account
                                                        </button>
                                                        <button
                                                            onClick={() => handleClearCookies(acc)}
                                                            className="block w-full px-4 py-2 text-start text-sm leading-5 text-amber-600 dark:text-amber-500 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none transition duration-150 ease-in-out font-black uppercase tracking-tighter"
                                                        >
                                                            Clear Cookies
                                                        </button>
                                                        <button
                                                            onClick={() => setDeletingAccount(acc)}
                                                            className="block w-full px-4 py-2 text-start text-sm leading-5 text-red-600 dark:text-red-500 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none transition duration-150 ease-in-out font-black uppercase tracking-tighter"
                                                        >
                                                            Delete Account
                                                        </button>
                                                    </Dropdown.Content>
                                                </Dropdown>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    {accounts.data.length === 0 && <p className="text-center py-16 text-gray-500 dark:text-gray-400 font-bold italic">No matching accounts found</p>}
                </div>

                {/* Pagination */}
                {accounts.links.length > 0 && (
                    <div className="flex items-center justify-end gap-2 mt-8">
                        {accounts.links.map((link, i) => (
                            <button
                                key={i}
                                disabled={!link.url}
                                onClick={() => link.url && router.get(link.url, { search, service_id: serviceFilter, status: statusFilter, per_page: perPage }, { preserveState: true })}
                                className={`
                                    h-10 flex items-center justify-center rounded-lg text-sm font-bold transition-all px-4 min-w-[2.5rem]
                                    ${link.active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/40' : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-transparent hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-700 dark:hover:text-white shadow-sm'}
                                    ${!link.url ? 'opacity-20 cursor-not-allowed grayscale' : 'cursor-pointer'}
                                `}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </div>
            <Modal show={editingAccount !== null} onClose={() => setEditingAccount(null)} maxWidth="lg">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Edit Account ({editingAccount?.email})</h2>
                    <form onSubmit={submitEdit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Status</label>
                                <select value={editData.status} onChange={e => setEditData('status', e.target.value)} className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none">
                                    <option value="active">Active</option>
                                    <option value="suspended">Suspended</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Max Users</label>
                                <input type="number" min={1} value={editData.max_users} onChange={e => setEditData('max_users', parseInt(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">New Password (optional)</label>
                            <input type="text" placeholder="Leave empty to keep current password" value={editData.password} onChange={e => setEditData('password', e.target.value)} className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none" />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Update Cookies (JSON format)</label>
                            <textarea
                                placeholder="Paste JSON array or object containing session cookies here..."
                                rows={4}
                                value={editCookiesStr}
                                onChange={e => setEditCookiesStr(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm font-mono placeholder:font-sans focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none"
                            />
                            <p className="text-xs text-gray-500 mt-1">Leave blank to keep existing cookies. Pasting valid JSON will overwrite them.</p>
                        </div>

                        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-800">
                            <button type="button" onClick={() => setEditingAccount(null)} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm font-medium transition-colors">Cancel</button>
                            <button type="submit" disabled={editProcessing} className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50">Save Changes</button>
                        </div>
                    </form>
                </div>
            </Modal>

            <Modal show={deletingAccount !== null} onClose={() => setDeletingAccount(null)} maxWidth="md">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Confirm Delete</h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">Are you sure you want to delete account <span className="text-gray-900 dark:text-white font-semibold">{deletingAccount?.email}</span>? This will affect its active sessions.</p>
                    <div className="flex justify-end gap-3">
                        <button onClick={() => setDeletingAccount(null)} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm transition-colors">Cancel</button>
                        <button onClick={confirmDelete} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm transition-colors shadow-lg shadow-red-500/20">Delete Account</button>
                    </div>
                </div>
            </Modal>

        </>
    );
}

Accounts.layout = (page: ReactNode) => <AdminLayout>{page}</AdminLayout>;
