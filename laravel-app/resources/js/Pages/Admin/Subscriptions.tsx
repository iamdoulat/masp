import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, router } from '@inertiajs/react';
import { FormEvent, ReactNode, useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Modal from '@/Components/Modal';
import Dropdown from '@/Components/Dropdown';

interface ServiceItem { id: number; name: string; icon: string; color: string; }
interface Plan { id: number; name: string; price: number; max_services: number; max_sessions: number; description: string; is_active: boolean; allowed_services: number[] | null; }
interface Sub { id: number; status: string; user: { id: number; username: string; email: string } | null; plan: Plan | null; }

interface PaginatedSubscriptions {
    data: Sub[];
    links: { url: string | null; label: string; active: boolean }[];
    total: number;
    current_page: number;
    per_page: number;
}

export default function Subscriptions({ plans, subscriptions, services, filters }: { plans: Plan[]; subscriptions: PaginatedSubscriptions; services: ServiceItem[]; filters: any }) {
    const [showForm, setShowForm] = useState(false);
    const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
    const [deletingPlan, setDeletingPlan] = useState<Plan | null>(null);
    const [editingSub, setEditingSub] = useState<Sub | null>(null);

    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [perPage, setPerPage] = useState(Number(filters.per_page) || 10);

    const applyFilters = () => {
        router.get(route('admin.subscriptions.index'), {
            search,
            status,
            per_page: perPage
        }, {
            preserveState: true,
            replace: true
        });
    };

    const { data, setData, post, processing, reset } = useForm({
        name: '',
        price: 0,
        max_services: 1,
        max_sessions: 1,
        description: '',
        is_active: true,
        allowed_services: [] as number[]
    });

    const { data: editData, setData: setEditData, put, processing: editProcessing } = useForm({
        name: '',
        price: 0,
        max_services: 1,
        max_sessions: 1,
        description: '',
        is_active: true,
        allowed_services: [] as number[]
    });

    const { data: editSubData, setData: setEditSubData, put: putSub, processing: editSubProcessing } = useForm({
        plan_id: 0,
        status: ''
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/subscriptions/plans', {
            onSuccess: () => {
                toast.success('Subscription plan created successfully');
                reset();
                setShowForm(false);
            },
            onError: () => toast.error('Failed to create subscription plan')
        });
    };

    const openEdit = (plan: Plan) => {
        setEditData({
            name: plan.name,
            price: plan.price,
            max_services: plan.max_services,
            max_sessions: plan.max_sessions,
            description: plan.description || '',
            is_active: plan.is_active,
            allowed_services: plan.allowed_services || []
        });
        setEditingPlan(plan);
    };

    const submitEdit = (e: FormEvent) => {
        e.preventDefault();
        if (!editingPlan) return;
        put(`/admin/subscriptions/plans/${editingPlan.id}`, {
            onSuccess: () => {
                toast.success('Subscription plan updated successfully');
                setEditingPlan(null);
            },
            onError: () => toast.error('Failed to update subscription plan')
        });
    };

    const openEditSub = (sub: Sub) => {
        setEditSubData({
            plan_id: sub.plan?.id || 0,
            status: sub.status
        });
        setEditingSub(sub);
    };

    const submitEditSub = (e: FormEvent) => {
        e.preventDefault();
        if (!editingSub) return;
        putSub(`/admin/subscriptions/${editingSub.id}`, {
            onSuccess: () => {
                toast.success('Subscription updated successfully');
                setEditingSub(null);
            },
            onError: () => toast.error('Failed to update subscription')
        });
    };

    const confirmDeletePlan = () => {
        if (!deletingPlan) return;
        router.delete(`/admin/subscriptions/plans/${deletingPlan.id}`, {
            onSuccess: () => {
                toast.success('Subscription plan deleted successfully');
                setDeletingPlan(null);
            },
            onError: () => toast.error('Failed to delete subscription plan'),
            preserveScroll: true
        });
    };

    const updateStatus = (subId: number, newStatus: string) => {
        router.put(`/admin/subscriptions/${subId}/status`, { status: newStatus }, {
            onSuccess: () => toast.success(`Subscription marked as ${newStatus}`),
            onError: () => toast.error('Failed to update status'),
            preserveScroll: true
        });
    };

    return (
        <>
            <Head title="Subscriptions" />
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-black text-slate-950 dark:text-white tracking-tight">Subscriptions</h1>
                    <button onClick={() => setShowForm(!showForm)} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-black transition-all shadow-[0_8px_20px_rgba(79,70,229,0.2)] hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:scale-95">
                        {showForm ? 'Cancel' : '+ Add Plan'}
                    </button>
                </div>

                <Modal show={showForm} onClose={() => { setShowForm(false); reset(); }} maxWidth="2xl">
                    <div className="p-8 bg-white dark:bg-gray-900">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Create New Subscription Plan</h2>
                            <button onClick={() => { setShowForm(false); reset(); }} className="text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={submit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Plan Name</label>
                                    <input value={data.name} onChange={e => setData('name', e.target.value)} placeholder="e.g. Premium, Family, Basic"
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" required />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Price ($)</label>
                                    <input type="number" step="0.01" value={data.price} onChange={e => setData('price', parseFloat(e.target.value))}
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" required />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Max Services</label>
                                    <input type="number" min={1} value={data.max_services} onChange={e => setData('max_services', parseInt(e.target.value))}
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" required />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Max Sessions</label>
                                    <input type="number" min={1} value={data.max_sessions} onChange={e => setData('max_sessions', parseInt(e.target.value))}
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" required />
                                </div>
                                <div className="flex items-center gap-3 pt-6">
                                    <input type="checkbox" id="modal_plan_is_active" checked={data.is_active} onChange={e => setData('is_active', e.target.checked)}
                                        className="w-5 h-5 rounded bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-indigo-600 focus:ring-indigo-600 focus:ring-offset-gray-900 transition-all" />
                                    <label htmlFor="modal_plan_is_active" className="text-sm font-semibold text-gray-900 dark:text-gray-300">Active Plan</label>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Description</label>
                                <textarea value={data.description} onChange={e => setData('description', e.target.value)} placeholder="What's included in this plan?"
                                    className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" rows={3} />
                            </div>

                             <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Allowed Services (Optional Restriction)</label>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-gray-50 dark:bg-gray-950/50 p-4 rounded-xl border border-gray-200 dark:border-gray-800 max-h-48 overflow-y-auto">
                                    {services.map(s => (
                                        <label key={s.id} className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800/50 p-2 rounded-lg transition-colors">
                                            <input type="checkbox" checked={data.allowed_services.includes(s.id)} onChange={(e) => {
                                                if (e.target.checked) setData('allowed_services', [...data.allowed_services, s.id]);
                                                else setData('allowed_services', data.allowed_services.filter(id => id !== s.id));
                                            }} className="rounded bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-indigo-600 focus:ring-indigo-600 focus:ring-offset-gray-900" />
                                            <span className="text-sm text-gray-700 dark:text-gray-300 truncate">{s.name}</span>
                                        </label>
                                    ))}
                                    {services.length === 0 && <p className="text-xs text-gray-400 dark:text-gray-500 col-span-full">No services available.</p>}
                                </div>
                            </div>

                             <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100 dark:border-gray-800/50">
                                <button type="button" onClick={() => { setShowForm(false); reset(); }}
                                    className="px-6 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm font-bold transition-all">
                                    Cancel
                                </button>
                                <button type="submit" disabled={processing}
                                    className="px-8 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-all active:scale-95">
                                    {processing ? 'Creating Plan...' : 'Create Plan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </Modal>

                 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {plans.map(p => (
                        <div key={p.id} className="rounded-3xl bg-white dark:bg-gray-900/60 border border-slate-100 dark:border-gray-800/50 p-6 hover:scale-[1.02] hover:shadow-indigo-500/10 transition-all duration-300 backdrop-blur-md shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col group">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-black text-slate-950 dark:text-white tracking-tight uppercase">{p.name}</h3>
                                <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${p.is_active ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'}`}>{p.is_active ? 'Active' : 'Inactive'}</span>
                            </div>
                            <p className="text-3xl font-black text-indigo-600 dark:text-indigo-400 tracking-tighter">${p.price}<span className="text-sm text-slate-400 dark:text-gray-500 font-bold ml-1">/mo</span></p>
                            <div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-gray-400 mb-6 font-medium">
                                <div className="flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                    <p>Max Services: <span className="font-black text-slate-950 dark:text-white">{p.max_services}</span></p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                    <p>Max Sessions: <span className="font-black text-slate-950 dark:text-white">{p.max_sessions}</span></p>
                                </div>
                                <p className="text-indigo-600 dark:text-indigo-300 font-bold bg-indigo-50 dark:bg-indigo-500/10 px-3 py-1.5 rounded-lg border border-indigo-100 dark:border-indigo-500/20 inline-block text-[11px] uppercase tracking-wider">
                                    {p.allowed_services?.length ? p.allowed_services.length + ' Specific Services' : 'All Services'}
                                </p>
                                {p.description && <p className="text-slate-500 mt-2 line-clamp-2 italic leading-relaxed">"{p.description}"</p>}
                            </div>
                            <div className="flex gap-4 text-[10px] font-black uppercase tracking-widest border-t border-slate-50 dark:border-gray-800 pt-4 mt-auto">
                                <button onClick={() => openEdit(p)} className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors">Edit Plan</button>
                                <button onClick={() => setDeletingPlan(p)} className="text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 transition-colors">Delete</button>
                            </div>
                        </div>
                    ))}
                </div>

                 <div className="rounded-3xl bg-white dark:bg-gray-900/60 border border-slate-100 dark:border-gray-800/50 overflow-hidden backdrop-blur-md shadow-[0_8px_30px_rgb(0,0,0,0.04)] mt-6">
                    <div className="px-6 py-5 border-b border-slate-50 dark:border-gray-800/50 bg-slate-50/30 dark:bg-gray-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <h3 className="text-lg font-black text-slate-950 dark:text-white tracking-tight">User Subscriptions</h3>
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="relative group">
                                <input
                                    type="text"
                                    placeholder="Search user..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                    className="bg-white dark:bg-gray-800 border-slate-200 dark:border-gray-700 text-slate-900 dark:text-white rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 w-full sm:w-64 transition-all shadow-[0_4px_12px_rgba(0,0,0,0.03)] group-hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] outline-none"
                                />
                                <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 transition-colors group-hover:text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                            </div>

                            <select
                                value={status}
                                onChange={(e) => {
                                    setStatus(e.target.value);
                                    applyFilters();
                                }}
                                className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-indigo-500 focus:border-indigo-500 shadow-sm dark:shadow-none"
                            >
                                <option value="">All Status</option>
                                <option value="active">Active</option>
                                <option value="pending">Pending</option>
                                <option value="cancelled">Cancelled</option>
                                <option value="expired">Expired</option>
                            </select>

                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-400 font-medium">Rows:</span>
                                <select
                                    value={perPage}
                                    onChange={(e) => {
                                        const val = Number(e.target.value);
                                        setPerPage(val);
                                        router.get(route('admin.subscriptions.index'), { search, status, per_page: val }, { preserveState: true });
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
                             <thead>
                                <tr className="border-b border-slate-50 dark:border-gray-800/50 bg-slate-50/20 dark:bg-gray-800/10">
                                    {['User', 'Plan', 'Status'].map(h => <th key={h} className="px-6 py-4 text-left text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest">{h}</th>)}
                                    <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/30">
                                 {subscriptions.data.map(s => (
                                    <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-gray-800/20 transition-all duration-300 group">
                                        <td className="px-6 py-4">
                                            <div className="font-black text-slate-950 dark:text-white tracking-tight group-hover:text-indigo-600 transition-colors uppercase">{s.user?.username ?? '—'}</div>
                                            <div className="text-[11px] text-slate-500 dark:text-indigo-400/80 font-bold">{s.user?.email}</div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-900 dark:text-gray-100 font-black tracking-tight">{s.plan?.name ?? '—'}</td>
                                        <td className="px-4 py-4">
                                            <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${
                                                s.status === 'active' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 
                                                s.status === 'pending' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' : 
                                                'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                                            }`}>
                                                {s.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-sm text-right">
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
                                                        onClick={() => openEditSub(s)}
                                                        className="block w-full px-4 py-2 text-start text-sm leading-5 text-indigo-600 dark:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none transition duration-150 ease-in-out font-black uppercase tracking-tighter"
                                                    >
                                                        Edit Subscription
                                                    </button>
                                                    {s.status === 'pending' && (
                                                        <>
                                                            <button
                                                                onClick={() => updateStatus(s.id, 'active')}
                                                                className="block w-full px-4 py-2 text-start text-sm leading-5 text-emerald-600 dark:text-emerald-400 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none transition duration-150 ease-in-out font-black uppercase tracking-tighter"
                                                            >
                                                                Approve
                                                            </button>
                                                            <button
                                                                onClick={() => updateStatus(s.id, 'cancelled')}
                                                                className="block w-full px-4 py-2 text-start text-sm leading-5 text-red-600 dark:text-red-500 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none transition duration-150 ease-in-out font-black uppercase tracking-tighter"
                                                            >
                                                                Reject
                                                            </button>
                                                        </>
                                                    )}
                                                    {s.status === 'active' && (
                                                        <button
                                                            onClick={() => updateStatus(s.id, 'cancelled')}
                                                            className="block w-full px-4 py-2 text-start text-sm leading-5 text-red-600 dark:text-red-500 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none transition duration-150 ease-in-out font-black uppercase tracking-tighter"
                                                        >
                                                            Cancel Plan
                                                        </button>
                                                    )}
                                                </Dropdown.Content>
                                            </Dropdown>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {subscriptions.data.length === 0 && <p className="text-center py-16 text-gray-500 italic">No matching subscriptions found</p>}
                </div>

                {/* Pagination */}
                {subscriptions.links.length > 0 && (
                    <div className="flex items-center justify-end gap-2 mt-8">
                        {subscriptions.links.map((link, i) => (
                            <button
                                key={i}
                                disabled={!link.url}
                                onClick={() => link.url && router.get(link.url, { search, status, per_page: perPage }, { preserveState: true })}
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

            {/* Edit Plan Modal */}
            <Modal show={editingPlan !== null} onClose={() => setEditingPlan(null)} maxWidth="lg">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Edit Subscription Plan ({editingPlan?.name})</h2>
                    <form onSubmit={submitEdit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Name</label>
                                <input value={editData.name} onChange={e => setEditData('name', e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Price</label>
                                <input type="number" step="0.01" value={editData.price} onChange={e => setEditData('price', parseFloat(e.target.value))}
                                    className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Max Services</label>
                                <input type="number" min={1} value={editData.max_services} onChange={e => setEditData('max_services', parseInt(e.target.value))}
                                    className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Max Sessions</label>
                                <input type="number" min={1} value={editData.max_sessions} onChange={e => setEditData('max_sessions', parseInt(e.target.value))}
                                    className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Description</label>
                            <textarea value={editData.description} onChange={e => setEditData('description', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none" rows={2} />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Allowed Services</label>
                            <div className="grid grid-cols-2 gap-3 bg-gray-50 dark:bg-gray-950 p-3 rounded-lg border border-gray-200 dark:border-gray-800 max-h-48 overflow-y-auto">
                                {services.map(s => (
                                    <label key={s.id} className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800/50 p-2 rounded-md transition-colors">
                                        <input type="checkbox" checked={editData.allowed_services.includes(s.id)} onChange={(e) => {
                                            if (e.target.checked) setEditData('allowed_services', [...editData.allowed_services, s.id]);
                                            else setEditData('allowed_services', editData.allowed_services.filter(id => id !== s.id));
                                        }} className="rounded bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-indigo-600 focus:ring-indigo-600 focus:ring-offset-gray-900" />
                                        <span className="text-sm text-gray-700 dark:text-gray-300 truncate">{s.name}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center gap-2 mt-2">
                            <input type="checkbox" id="edit_is_active" checked={editData.is_active} onChange={e => setEditData('is_active', e.target.checked)} className="rounded bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-indigo-600 focus:ring-indigo-600 focus:ring-offset-gray-900" />
                            <label htmlFor="edit_is_active" className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Plan</label>
                        </div>

                        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-800">
                            <button type="button" onClick={() => setEditingPlan(null)} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm font-medium transition-colors">Cancel</button>
                            <button type="submit" disabled={editProcessing} className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50">
                                {editProcessing ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </form>
                </div>
            </Modal>

            {/* Delete Plan Modal */}
            <Modal show={deletingPlan !== null} onClose={() => setDeletingPlan(null)} maxWidth="md">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Confirm Delete</h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">Are you sure you want to delete plan <span className="text-gray-900 dark:text-white font-semibold">{deletingPlan?.name}</span>? This will affect all associated user subscriptions.</p>
                    <div className="flex justify-end gap-3">
                        <button onClick={() => setDeletingPlan(null)} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm transition-colors">Cancel</button>
                        <button onClick={confirmDeletePlan} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm transition-colors shadow-lg shadow-red-500/20">Delete Plan</button>
                    </div>
                </div>
            </Modal>

            {/* Edit Subscription Modal */}
            <Modal show={editingSub !== null} onClose={() => setEditingSub(null)} maxWidth="lg">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Edit User Subscription ({editingSub?.user?.username})</h2>
                    <form onSubmit={submitEditSub} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Subscription Plan</label>
                            <select 
                                value={editSubData.plan_id} 
                                onChange={e => setEditSubData('plan_id', parseInt(e.target.value))} 
                                className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none"
                            >
                                <option value="">Select Plan...</option>
                                {plans.map(p => (
                                    <option key={p.id} value={p.id}>{p.name} - ${p.price}/mo</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Status</label>
                            <select 
                                value={editSubData.status} 
                                onChange={e => setEditSubData('status', e.target.value)} 
                                className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm dark:shadow-none"
                            >
                                <option value="active">Active</option>
                                <option value="pending">Pending</option>
                                <option value="cancelled">Cancelled</option>
                                <option value="expired">Expired</option>
                            </select>
                        </div>

                        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100 dark:border-gray-800">
                            <button type="button" onClick={() => setEditingSub(null)} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm font-medium transition-colors">Cancel</button>
                            <button type="submit" disabled={editSubProcessing} className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50">
                                {editSubProcessing ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </form>
                </div>
            </Modal>
        </>
    );
}

Subscriptions.layout = (page: ReactNode) => <AdminLayout>{page}</AdminLayout>;
