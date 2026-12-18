import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import { FormEvent, ReactNode, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '@/Components/Modal';
import Dropdown from '@/Components/Dropdown';

interface UserItem {
    id: number; email: string; username: string; role: string; is_active: boolean; device_lock_enabled: boolean;
    created_at: string; last_login: string | null; device_id: string | null; device_name: string | null;
    subscription: { id: number; status: string; plan: { id: number; name: string } | null } | null;
}

interface PaginatedUsers {
    data: UserItem[];
    links: { url: string | null; label: string; active: boolean }[];
    total: number;
    current_page: number;
    per_page: number;
}

export default function Users({ users, filters }: { users: PaginatedUsers; filters: any }) {
    const { auth } = usePage().props as any;
    const authUser = auth?.user;

    const [showForm, setShowForm] = useState(false);
    const [editingUser, setEditingUser] = useState<UserItem | null>(null);
    const [deletingUser, setDeletingUser] = useState<UserItem | null>(null);

    const [search, setSearch] = useState(filters.search || '');
    const [roleFilter, setRoleFilter] = useState(filters.role || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [perPage, setPerPage] = useState(Number(filters.per_page) || 10);

    const applyFilters = () => {
        router.get(route('admin.users.index'), {
            search,
            role: roleFilter,
            status: statusFilter,
            per_page: perPage
        }, {
            preserveState: true,
            replace: true
        });
    };

    const { data, setData, post, processing, reset, errors } = useForm({ email: '', password: '', username: '', role: 'user', device_lock_enabled: true });
    const { data: editData, setData: setEditData, put, processing: editProcessing, reset: editReset, errors: editErrors } = useForm({ email: '', password: '', username: '', role: 'user', is_active: true, device_lock_enabled: true });

    const openEdit = (u: UserItem) => {
        setEditData({ email: u.email, password: '', username: u.username, role: u.role, is_active: u.is_active, device_lock_enabled: u.device_lock_enabled });
        setEditingUser(u);
    };

    const closeEdit = () => {
        setEditingUser(null);
        editReset();
    };

    const submitCreate = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/users', {
            onSuccess: () => {
                toast.success('User created successfully');
                reset();
                setShowForm(false);
            },
            onError: () => toast.error('Failed to create user')
        });
    };

    const submitEdit = (e: FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;
        put(`/admin/users/${editingUser.id}`, {
            onSuccess: () => {
                toast.success('User updated successfully');
                closeEdit();
            },
            onError: () => toast.error('Failed to update user'),
            preserveScroll: true
        });
    };

    const confirmDelete = () => {
        if (!deletingUser) return;
        router.delete(`/admin/users/${deletingUser.id}`, {
            onSuccess: () => {
                toast.success('User deleted successfully');
                setDeletingUser(null);
            },
            onError: () => toast.error('Failed to delete user'),
            preserveScroll: true
        });
    };

    return (
        <>
            <Head title="Users" />
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-black text-slate-950 dark:text-white tracking-tight">Users</h1>
                    <button onClick={() => setShowForm(!showForm)} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-black transition-all shadow-[0_8px_20px_rgba(79,70,229,0.2)] hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:scale-95">
                        {showForm ? 'Cancel' : '+ Add User'}
                    </button>
                </div>

                {/* Create User Modal */}
                <Modal show={showForm} onClose={() => { setShowForm(false); reset(); }} maxWidth="lg">
                    <div className="p-8 bg-white dark:bg-gray-900">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Create New User</h2>
                            <button onClick={() => { setShowForm(false); reset(); }} className="text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={submitCreate} className="space-y-4">
                            <div className="grid grid-cols-1 gap-4">
                                {(['username', 'email', 'password'] as const).map(f => (
                                    <div key={f}>
                                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 capitalize">{f}</label>
                                        <input type={f === 'password' ? 'password' : f === 'email' ? 'email' : 'text'} value={data[f]} onChange={e => setData(f, e.target.value)}
                                            placeholder={`Enter ${f}...`}
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" required />
                                    </div>
                                ))}
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Role</label>
                                    <select value={data.role} onChange={e => setData('role', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none">
                                        <option value="user">Standard User</option>
                                        <option value="admin">Administrator</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Device Lock</label>
                                    <div className="flex items-center gap-2">
                                        <button type="button" onClick={() => setData('device_lock_enabled', !data.device_lock_enabled)}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${data.device_lock_enabled ? 'bg-indigo-600' : 'bg-gray-200 dark:bg-gray-700'}`}>
                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${data.device_lock_enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                                        </button>
                                        <span className="text-sm text-gray-600 dark:text-gray-300">{data.device_lock_enabled ? 'Enabled' : 'Disabled'}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100 dark:border-gray-800/50">
                                <button type="button" onClick={() => { setShowForm(false); reset(); }}
                                    className="px-6 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm font-bold transition-all">
                                    Cancel
                                </button>
                                <button type="submit" disabled={processing}
                                    className="px-8 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all active:scale-95">
                                    {processing ? 'Creating...' : 'Create User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </Modal>

                {/* Edit User Modal */}
                <Modal show={editingUser !== null} onClose={closeEdit} maxWidth="lg">
                    <div className="p-8 bg-white dark:bg-gray-900">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Edit User</h2>
                            <button onClick={closeEdit} className="text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={submitEdit} className="space-y-4">
                            <div className="grid grid-cols-1 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Username</label>
                                    <input type="text" value={editData.username} onChange={e => setEditData('username', e.target.value)}
                                        placeholder="Enter username..."
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" required />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Email</label>
                                    <input type="email" value={editData.email} onChange={e => setEditData('email', e.target.value)}
                                        placeholder="Enter email..."
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" required />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                                        Password <span className="text-gray-400 dark:text-gray-600 font-normal normal-case tracking-normal">(leave blank to keep current)</span>
                                    </label>
                                    <input type="password" value={editData.password} onChange={e => setEditData('password', e.target.value)}
                                        placeholder="New password (optional)..."
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Role</label>
                                        <select value={editData.role} onChange={e => setEditData('role', e.target.value)}
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none">
                                            <option value="user">Standard User</option>
                                            <option value="admin">Administrator</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Status</label>
                                        <select value={editData.is_active ? 'active' : 'inactive'} onChange={e => setEditData('is_active', e.target.value === 'active')}
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none">
                                            <option value="active">Active</option>
                                            <option value="inactive">Inactive</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Device Lock</label>
                                    <div className="flex items-center gap-2">
                                        <button type="button" onClick={() => setEditData('device_lock_enabled', !editData.device_lock_enabled)}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${editData.device_lock_enabled ? 'bg-indigo-600' : 'bg-gray-200 dark:bg-gray-700'}`}>
                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${editData.device_lock_enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                                        </button>
                                        <span className="text-sm text-gray-600 dark:text-gray-300">{editData.device_lock_enabled ? 'Enabled' : 'Disabled'}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100 dark:border-gray-800/50">
                                <button type="button" onClick={closeEdit}
                                    className="px-6 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm font-bold transition-all">
                                    Cancel
                                </button>
                                <button type="submit" disabled={editProcessing}
                                    className="px-8 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all active:scale-95">
                                    {editProcessing ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </Modal>

                {/* Users Table */}
                <div className="rounded-3xl bg-white dark:bg-gray-900/60 border border-slate-100 dark:border-gray-800/50 overflow-hidden backdrop-blur-md shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                    <div className="px-6 py-5 border-b border-slate-50 dark:border-gray-800/50 bg-slate-50/30 dark:bg-gray-800/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <h3 className="text-lg font-black text-slate-950 dark:text-white tracking-tight">Users List</h3>
                        <div className="flex flex-wrap items-center gap-3">
                            {/* Search */}
                            <div className="relative group">
                                <input
                                    type="text"
                                    placeholder="Search username/email..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                    className="bg-white dark:bg-gray-800 border-slate-200 dark:border-gray-700 text-slate-900 dark:text-white rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 w-full sm:w-64 transition-all shadow-[0_4px_12px_rgba(0,0,0,0.03)] group-hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] outline-none"
                                />
                                <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 transition-colors group-hover:text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                            </div>

                            {/* Role Filter */}
                            <select
                                value={roleFilter}
                                onChange={(e) => {
                                    setRoleFilter(e.target.value);
                                    router.get(route('admin.users.index'), { search, role: e.target.value, status: statusFilter, per_page: perPage }, { preserveState: true });
                                }}
                                className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none"
                            >
                                <option value="">All Roles</option>
                                <option value="admin">Admin</option>
                                <option value="user">User</option>
                            </select>

                            {/* Status Filter */}
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    router.get(route('admin.users.index'), { search, role: roleFilter, status: e.target.value, per_page: perPage }, { preserveState: true });
                                }}
                                className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none"
                            >
                                <option value="">All Status</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>

                            {/* Per Page */}
                            <div className="flex items-center gap-2 ml-2">
                                <span className="text-xs text-gray-400 font-medium">Rows:</span>
                                <select
                                    value={perPage}
                                    onChange={(e) => {
                                        const val = Number(e.target.value);
                                        setPerPage(val);
                                        router.get(route('admin.users.index'), { search, role: roleFilter, status: statusFilter, per_page: val }, { preserveState: true });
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
                                {['User', 'Role', 'Status', 'Device Lock', 'Plan', 'Joined'].map(h => (
                                    <th key={h} className="px-6 py-4 text-left text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest">{h}</th>
                                ))}
                                <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest">Actions</th>
                            </tr></thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/30">
                                {users.data.map(u => (
                                    <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-gray-800/20 transition-all duration-300 group">
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="text-sm text-slate-950 dark:text-gray-200 font-black tracking-tight group-hover:text-indigo-600 transition-colors uppercase">{u.username}</span>
                                                <span className="text-[11px] text-slate-500 dark:text-indigo-400/80 font-bold">{u.email}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4"><span className={`text-[10px] font-black uppercase px-2 py-1 rounded-full ${u.role === 'admin' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20' : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20'}`}>{u.role}</span></td>
                                        <td className="px-4 py-4"><span className={`text-[10px] font-black uppercase px-2 py-1 rounded-full ${u.is_active ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'}`}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
                                        <td className="px-4 py-4">
                                            <div className="flex flex-col gap-2">
                                                <div className="flex items-center gap-3">
                                                    <button
                                                        onClick={() => router.put(`/admin/users/${u.id}`, { device_lock_enabled: !u.device_lock_enabled }, { preserveScroll: true })}
                                                        className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors focus:outline-none ${u.device_lock_enabled ? 'bg-indigo-600' : 'bg-gray-200 dark:bg-gray-700'}`}
                                                        title={u.device_lock_enabled ? 'Disable Device Lock' : 'Enable Device Lock'}
                                                    >
                                                        <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${u.device_lock_enabled ? 'translate-x-5.5' : 'translate-x-1'}`} />
                                                    </button>
                                                    <span className={`text-[10px] font-black uppercase ${u.device_lock_enabled ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-500'}`}>
                                                        {u.device_lock_enabled ? 'Locked' : 'Unlocked'}
                                                    </span>
                                                </div>
                                                {u.device_id && (
                                                    <span className="text-[10px] font-mono text-gray-500 dark:text-gray-500 truncate max-w-[120px]" title={u.device_id}>
                                                        {u.device_name || 'Device set'}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 text-sm text-gray-500 dark:text-gray-400 font-medium">{u.subscription?.plan?.name ?? 'None'}</td>
                                        <td className="px-4 py-4 text-sm text-gray-600 dark:text-gray-500 font-medium">{new Date(u.created_at).toLocaleDateString()}</td>
                                        <td className="px-4 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {u.id !== authUser?.id && (
                                                    <button
                                                        onClick={() => router.post(`/admin/users/${u.id}/impersonate`)}
                                                        className="px-3 py-1.5 rounded-lg bg-purple-600/10 hover:bg-purple-600 text-purple-600 hover:text-white dark:text-purple-400 dark:hover:text-white text-xs font-black transition-all flex items-center gap-1 border border-purple-500/20 shadow-sm"
                                                        title="Login directly to user account"
                                                    >
                                                        <span>🥸</span>
                                                        <span className="hidden sm:inline">Impersonate</span>
                                                    </button>
                                                )}
                                                <Dropdown>
                                                    <Dropdown.Trigger>
                                                        <button className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors text-gray-400 hover:text-gray-900 dark:hover:text-white">
                                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                                                            </svg>
                                                        </button>
                                                    </Dropdown.Trigger>
                                                    <Dropdown.Content align="right" width="48" contentClasses="py-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                                                        {u.id !== authUser?.id && (
                                                            <button
                                                                onClick={() => router.post(`/admin/users/${u.id}/impersonate`)}
                                                                className="block w-full px-4 py-2 text-start text-sm leading-5 font-black uppercase tracking-tighter text-purple-600 dark:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-800/80 focus:outline-none transition duration-150 ease-in-out"
                                                            >
                                                                🥸 Impersonate User
                                                            </button>
                                                        )}
                                                        {u.device_id && (
                                                            <button
                                                                onClick={() => router.put(`/admin/users/${u.id}/clear-device`, {}, { preserveScroll: true, onSuccess: () => toast.success('Device lock cleared') })}
                                                                className="block w-full px-4 py-2 text-start text-sm leading-5 font-black uppercase tracking-tighter text-amber-600 dark:text-amber-500 hover:bg-gray-100 dark:hover:bg-gray-800/80 focus:outline-none transition duration-150 ease-in-out"
                                                            >
                                                                Reset Bound Device
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => router.put(`/admin/users/${u.id}`, { device_lock_enabled: !u.device_lock_enabled }, { preserveScroll: true })}
                                                            className="block w-full px-4 py-2 text-start text-sm leading-5 font-black uppercase tracking-tighter text-indigo-600 dark:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-800/80 focus:outline-none transition duration-150 ease-in-out"
                                                        >
                                                            {u.device_lock_enabled ? 'Disable Device Lock' : 'Enable Device Lock'}
                                                        </button>
                                                        <button
                                                            onClick={() => router.put(`/admin/users/${u.id}`, { is_active: !u.is_active }, { preserveScroll: true })}
                                                            className={`block w-full px-4 py-2 text-start text-sm leading-5 font-black uppercase tracking-tighter hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none transition duration-150 ease-in-out ${u.is_active ? 'text-orange-600 dark:text-orange-500' : 'text-emerald-600 dark:text-emerald-500'}`}
                                                        >
                                                            {u.is_active ? 'Disable User' : 'Enable User'}
                                                        </button>
                                                        <button
                                                            onClick={() => openEdit(u)}
                                                            className="block w-full px-4 py-2 text-start text-sm leading-5 text-indigo-600 dark:text-indigo-500 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none transition duration-150 ease-in-out font-black uppercase tracking-tighter"
                                                        >
                                                            Edit User
                                                        </button>
                                                        <button
                                                            onClick={() => setDeletingUser(u)}
                                                            className="block w-full px-4 py-2 text-start text-sm leading-5 text-red-600 dark:text-red-500 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none transition duration-150 ease-in-out font-black uppercase tracking-tighter"
                                                        >
                                                            Delete User
                                                        </button>
                                                    </Dropdown.Content>
                                                </Dropdown>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {users.data.length === 0 && <p className="text-center py-16 text-gray-500 italic">No matching users found</p>}
                </div>

                {/* Pagination */}
                {users.links.length > 0 && (
                    <div className="flex items-center justify-end gap-2 mt-8">
                        {users.links.map((link, i) => (
                            <button
                                key={i}
                                disabled={!link.url}
                                onClick={() => link.url && router.get(link.url, { search, role: roleFilter, status: statusFilter, per_page: perPage }, { preserveState: true })}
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

            {/* Delete Confirmation Modal */}
            <Modal show={deletingUser !== null} onClose={() => setDeletingUser(null)} maxWidth="md">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Confirm Delete</h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">Are you sure you want to delete user <span className="text-gray-900 dark:text-white font-semibold">{deletingUser?.username}</span>? This will permanently remove their access and data.</p>
                    <div className="flex justify-end gap-3">
                        <button onClick={() => setDeletingUser(null)} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm transition-colors">Cancel</button>
                        <button onClick={confirmDelete} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm transition-colors shadow-lg shadow-red-500/20">Delete User</button>
                    </div>
                </div>
            </Modal>
        </>
    );
}

Users.layout = (page: ReactNode) => <AdminLayout>{page}</AdminLayout>;
