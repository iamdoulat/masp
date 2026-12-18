import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, router } from '@inertiajs/react';
import { FormEvent, ReactNode, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '@/Components/Modal';

interface ServiceItem {
    id: number; name: string; icon: string; login_url: string; domain: string;
    category: string; color: string; is_active: boolean;
    totalSlots: number; activeSessions: number; available: number;
}

export default function Services({ services, filters }: { services: any, filters: any }) {
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState<ServiceItem | null>(null);
    const [deletingService, setDeletingService] = useState<ServiceItem | null>(null);

    const [search, setSearch] = useState(filters.search || '');
    const [perPage, setPerPage] = useState(Number(filters.per_page) || 12);

    const applyFilters = () => {
        router.get(route('admin.services.index'), {
            search,
            per_page: perPage
        }, {
            preserveState: true,
            replace: true
        });
    };

    const { data, setData, post, processing, reset } = useForm<{
        name: string;
        icon: File | null;
        login_url: string;
        domain: string;
        category: string;
        color: string;
        is_active: boolean;
    }>({
        name: '', icon: null, login_url: '', domain: '', category: 'streaming', color: '#6366f1', is_active: true
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();

        if (editing) {
            router.post(`/admin/services/${editing.id}`, {
                ...data,
                _method: 'put',
            }, {
                onSuccess: () => {
                    toast.success('Service updated successfully');
                    reset();
                    setEditing(null);
                    setShowForm(false);
                },
                onError: () => toast.error('Failed to update service')
            });
        } else {
            post('/admin/services', {
                onSuccess: () => {
                    toast.success('Service created successfully');
                    reset();
                    setShowForm(false);
                },
                onError: () => toast.error('Failed to create service')
            });
        }
    };

    const confirmDelete = () => {
        if (!deletingService) return;
        router.delete(`/admin/services/${deletingService.id}`, {
            onSuccess: () => {
                toast.success('Service deleted successfully');
                setDeletingService(null);
            },
            onError: () => toast.error('Failed to delete service'),
            preserveScroll: true
        });
    };

    const startEdit = (s: ServiceItem) => {
        setEditing(s);
        setData({
            name: s.name,
            icon: null,
            login_url: s.login_url,
            domain: s.domain,
            category: s.category,
            color: s.color,
            is_active: s.is_active
        });
        setShowForm(true);
    };

    const toggleActive = (s: ServiceItem) => {
        router.put(`/admin/services/${s.id}`, { is_active: !s.is_active }, {
            preserveScroll: true,
            onSuccess: () => toast.success(`Service ${!s.is_active ? 'activated' : 'deactivated'}`),
        });
    };

    return (
        <>
            <Head title="Services" />
            <div className="space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <h1 className="text-2xl font-black text-slate-950 dark:text-white tracking-tight">Services</h1>
                    
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        <div className="relative group">
                            <input
                                type="text"
                                placeholder="Search service..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                className="bg-white dark:bg-gray-800 border-slate-200 dark:border-gray-700 text-slate-900 dark:text-white rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 w-full sm:w-64 transition-all shadow-[0_4px_12px_rgba(0,0,0,0.03)] group-hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] outline-none"
                            />
                            <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 transition-colors group-hover:text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400 font-black uppercase tracking-tight">Rows:</span>
                            <select
                                value={perPage}
                                onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setPerPage(val);
                                    router.get(route('admin.services.index'), { search, per_page: val }, { preserveState: true });
                                }}
                                className="bg-white dark:bg-gray-800 border-slate-200 dark:border-gray-700 text-indigo-600 dark:text-indigo-400 font-black rounded-xl px-4 py-2 text-xs focus:ring-2 focus:ring-indigo-500/20 shadow-[0_4px_12px_rgba(0,0,0,0.03)] outline-none transition-all cursor-pointer appearance-none bg-none"
                            >
                                {[12, 24, 48, 96].map(n => <option key={n} value={n}>{n}</option>)}
                            </select>
                        </div>

                        <button onClick={() => { setShowForm(!showForm); setEditing(null); reset(); }} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-black transition-all shadow-[0_8px_20px_rgba(79,70,229,0.2)] hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:scale-95 whitespace-nowrap">
                            {showForm ? 'Cancel' : '+ Add Service'}
                        </button>
                    </div>
                </div>

                {/* Services Grid/Table */}
                <div className="rounded-3xl bg-white dark:bg-gray-900/60 border border-slate-100 dark:border-gray-800/50 overflow-hidden backdrop-blur-md shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                    <div className="px-6 py-5 border-b border-slate-50 dark:border-gray-800/50 bg-slate-50/30 dark:bg-gray-800/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <h3 className="text-lg font-black text-slate-950 dark:text-white tracking-tight">Services List</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead><tr className="border-b border-slate-50 dark:border-gray-800/50 bg-slate-50/20 dark:bg-gray-800/10">
                                {['Service', 'Domain', 'Color', 'Pulse', 'Accounts', 'Slots'].map(h => (
                                    <th key={h} className="px-6 py-4 text-left text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest">{h}</th>
                                ))}
                                <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest">Actions</th>
                            </tr></thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/30">
                                {services.data.map((s: ServiceItem) => (
                                    <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-gray-800/20 transition-all duration-300 group">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-2xl bg-slate-50 dark:bg-gray-800 flex items-center justify-center border border-slate-100 dark:border-gray-700/50 group-hover:scale-110 transition-transform shadow-sm overflow-hidden" style={{ backgroundColor: s.color + '20' }}>
                                                    {s.icon ? <img src={s.icon} className="w-6 h-6 object-contain" alt="" /> : <span className="font-black" style={{ color: s.color }}>{s.name.charAt(0)}</span>}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-sm text-slate-950 dark:text-white font-black tracking-tight group-hover:text-indigo-600 transition-colors uppercase">{s.name}</span>
                                                    <button onClick={() => toggleActive(s)} className={`text-[10px] font-black uppercase tracking-tighter text-left ${s.is_active ? 'text-emerald-500' : 'text-rose-500'} hover:underline`}>{s.is_active ? 'Active' : 'Paused'}</button>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-[11px] text-indigo-600 dark:text-indigo-400/80 font-black uppercase tracking-tighter">{s.domain}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <div className="w-4 h-4 rounded-full shadow-sm border border-white/20" style={{ backgroundColor: s.color }} />
                                                <span className="text-[10px] font-bold text-slate-400 font-mono uppercase">{s.color}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5">
                                                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                                                <span className="text-[10px] font-black text-emerald-500 uppercase">Live</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-950 dark:text-white font-black tracking-tight italic">N/A</td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-4">
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-black text-slate-950 dark:text-white">{s.totalSlots}</span>
                                                    <span className="text-[9px] font-black text-slate-400 uppercase">Total</span>
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-black text-cyan-600 dark:text-cyan-400">{s.activeSessions}</span>
                                                    <span className="text-[9px] font-black text-slate-400 uppercase">Active</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button onClick={() => startEdit(s)} className="p-2 rounded-xl bg-slate-50 dark:bg-gray-800 text-slate-400 dark:text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 transition-all border border-slate-100 dark:border-gray-700">
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                                </button>
                                                <button onClick={() => setDeletingService(s)} className="p-2 rounded-xl bg-slate-50 dark:bg-gray-800 text-slate-400 dark:text-gray-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 transition-all border border-slate-100 dark:border-gray-700 focus:outline-none">
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {services.data.length === 0 && <p className="text-center py-16 text-slate-500 italic font-medium">No matching services found</p>}
                </div>

                {/* Pagination */}
                {services.links.length > 0 && (
                    <div className="flex items-center justify-end gap-2 mt-8">
                        {services.links.map((link: any, i: number) => (
                            <button
                                key={i}
                                disabled={!link.url}
                                onClick={() => link.url && router.get(link.url, { search, per_page: perPage }, { preserveState: true })}
                                className={`
                                    h-11 flex items-center justify-center rounded-xl text-xs font-black transition-all px-5 min-w-[2.75rem] uppercase tracking-widest
                                    ${link.active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/40' : 'bg-white dark:bg-gray-800 text-slate-400 dark:text-gray-400 border border-slate-100 dark:border-transparent hover:bg-slate-50 dark:hover:bg-gray-700 hover:text-slate-900 dark:hover:text-white shadow-sm'}
                                    ${!link.url ? 'opacity-20 cursor-not-allowed grayscale' : 'cursor-pointer'}
                                `}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </div>

            <Modal show={deletingService !== null} onClose={() => setDeletingService(null)} maxWidth="md">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <h2 className="text-xl font-black text-slate-950 dark:text-white mb-2 tracking-tight">Confirm Delete</h2>
                    <p className="text-slate-500 dark:text-gray-400 mb-6 font-medium leading-relaxed">Are you sure you want to delete <span className="text-rose-600 dark:text-white font-black uppercase underline decoration-rose-500/30 underline-offset-4">{deletingService?.name}</span>? This action cannot be undone and will affect all related slots and sessions.</p>
                    <div className="flex justify-end gap-3 mt-4">
                        <button onClick={() => setDeletingService(null)} className="px-6 py-2.5 rounded-xl bg-slate-100 dark:bg-gray-800 hover:bg-slate-200 dark:hover:bg-gray-700 text-slate-600 dark:text-white text-sm font-black transition-all">Cancel</button>
                        <button onClick={confirmDelete} className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-black transition-all shadow-lg shadow-rose-500/30">Delete Service</button>
                    </div>
                </div>
            </Modal>

            {/* Modal for Add/Edit Form */}
            <Modal show={showForm} onClose={() => { setShowForm(false); setEditing(null); reset(); }} maxWidth="2xl">
                 <div className="p-8 bg-white dark:bg-gray-900">
                        <div className="flex items-center justify-between mb-8">
                            <h2 className="text-2xl font-black text-slate-950 dark:text-white tracking-tight">
                                {editing ? `Edit Service: ${editing.name}` : 'Create New Service'}
                            </h2>
                            <button onClick={() => { setShowForm(false); setEditing(null); reset(); }} className="p-2 rounded-xl text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-50 transition-all">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={submit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="md:col-span-2">
                                    <label className="block text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest mb-2">Service Name</label>
                                    <input type="text" value={data.name} onChange={e => setData('name', e.target.value)} placeholder="e.g. Netflix, Disney+"
                                        className="w-full px-5 py-3 rounded-2xl bg-slate-50/50 dark:bg-gray-800 border border-slate-100 dark:border-gray-700 text-slate-950 dark:text-white text-sm font-black focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300 shadow-inner" required />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest mb-2">Icon & Branding</label>
                                    <div className="flex items-center gap-8 p-6 rounded-3xl bg-slate-50/30 dark:bg-gray-800/20 border border-slate-100 dark:border-gray-700/50 backdrop-blur-sm">
                                        <div className="relative group shrink-0">
                                            <div className="w-20 h-20 rounded-2xl bg-white dark:bg-gray-800 flex items-center justify-center text-white text-3xl font-black shadow-2xl overflow-hidden border-2 border-white/50 dark:border-gray-700" style={{ backgroundColor: data.color }}>
                                                {data.icon instanceof File ? (
                                                    <img src={URL.createObjectURL(data.icon)} alt="Preview" className="w-full h-full object-cover" />
                                                ) : (editing && editing.icon) ? (
                                                    <img src={editing.icon} alt="Icon" className="w-full h-full object-cover" />
                                                ) : (
                                                    data.name?.charAt(0)?.toUpperCase() || '?'
                                                )}
                                            </div>
                                            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-white dark:bg-gray-700 shadow-xl flex items-center justify-center border border-slate-100 text-indigo-600 transition-transform group-hover:scale-110">
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
                                            </div>
                                        </div>
                                        <div className="flex-1 space-y-3">
                                            <input
                                                type="file"
                                                id="service-icon-modal-new"
                                                className="hidden"
                                                accept="image/*"
                                                onChange={e => setData('icon', e.target.files?.[0] || null)}
                                            />
                                            <label
                                                htmlFor="service-icon-modal-new"
                                                className="cursor-pointer px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-[11px] font-black uppercase tracking-widest hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-500/30 transition-all inline-block"
                                            >
                                                Upload Icon
                                            </label>
                                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter italic">512x512px PNG Preferred</p>
                                        </div>
                                        <div className="shrink-0 flex flex-col items-center gap-2">
                                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Brand Color</label>
                                            <input type="color" value={data.color} onChange={e => setData('color', e.target.value)}
                                                className="w-12 h-12 p-1 rounded-2xl bg-white dark:bg-gray-800 border-2 border-slate-100 dark:border-gray-700 cursor-pointer shadow-sm transition-transform hover:scale-105" title="Choose brand color" />
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest mb-2">Login Link</label>
                                    <input type="text" value={data.login_url} onChange={e => setData('login_url', e.target.value)} placeholder="https://www.netflix.com/login"
                                        className="w-full px-5 py-3 rounded-2xl bg-slate-50/50 dark:bg-gray-800 border border-slate-100 dark:border-gray-700 text-slate-950 dark:text-white text-sm font-black focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300 shadow-inner" required />
                                </div>

                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest mb-2">Domain</label>
                                    <input type="text" value={data.domain} onChange={e => setData('domain', e.target.value)} placeholder="netflix.com"
                                        className="w-full px-5 py-3 rounded-2xl bg-slate-50/50 dark:bg-gray-800 border border-slate-100 dark:border-gray-700 text-slate-950 dark:text-white text-sm font-black focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300 shadow-inner" required />
                                </div>

                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 dark:text-gray-400 uppercase tracking-widest mb-2">Category</label>
                                    <select value={data.category} onChange={e => setData('category', e.target.value)}
                                        className="w-full px-5 py-3 rounded-2xl bg-slate-50/50 dark:bg-gray-800 border border-slate-100 dark:border-gray-700 text-slate-950 dark:text-white text-sm font-black focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all appearance-none cursor-pointer shadow-inner">
                                        <option value="streaming">Streaming</option>
                                        <option value="educational">Educational</option>
                                        <option value="business">Business</option>
                                        <option value="gaming">Gaming</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>

                                <div className="flex items-center gap-4 h-full pt-6">
                                    <div className="relative inline-flex items-center cursor-pointer group" onClick={() => setData('is_active', !data.is_active)}>
                                        <div className={`w-12 h-6 rounded-full transition-colors duration-200 ease-in-out ${data.is_active ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-gray-700'}`} />
                                        <div className={`absolute left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out transform ${data.is_active ? 'translate-x-6' : 'translate-x-0'}`} />
                                    </div>
                                    <span className="text-sm font-black text-slate-950 dark:text-gray-300 uppercase tracking-tight">Active Status</span>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-10 pt-8 border-t border-slate-50 dark:border-gray-800/50">
                                <button type="button" onClick={() => { setShowForm(false); setEditing(null); reset(); }}
                                    className="px-8 py-3 rounded-2xl bg-slate-50 dark:bg-gray-800 hover:bg-slate-100 dark:hover:bg-gray-700 text-slate-500 dark:text-white text-sm font-black transition-all uppercase tracking-widest">
                                    Cancel
                                </button>
                                <button type="submit" disabled={processing}
                                    className="px-10 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-black shadow-[0_12px_24px_rgba(79,70,229,0.3)] disabled:opacity-50 transition-all active:scale-95 uppercase tracking-widest">
                                    {editing ? 'Update Service' : 'Create Service'}
                                </button>
                            </div>
                        </form>
                    </div>
            </Modal>
        </>
    );
}

Services.layout = (page: ReactNode) => <AdminLayout>{page}</AdminLayout>;
