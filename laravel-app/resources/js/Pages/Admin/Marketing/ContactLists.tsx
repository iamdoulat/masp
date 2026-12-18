import { ReactNode, useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, router } from '@inertiajs/react';
import { toast } from 'react-hot-toast';

interface ContactList {
    id: number;
    name: string;
    description: string;
    contacts_count: number;
    confirmed_count: number;
    unconfirmed_count: number;
    unsubscribed_count: number;
    bounced_count: number;
    complaint_count: number;
    created_at: string;
}

interface Props {
    contactLists: ContactList[];
}

export default function ContactLists({ contactLists }: Props) {
    const [showForm, setShowForm] = useState(false);
    const [editingList, setEditingList] = useState<ContactList | null>(null);

    const { data, setData, post, processing, reset, errors } = useForm({
        id: null as number | null,
        name: '',
        description: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('admin.marketing.contact-lists.store'), {
            onSuccess: () => {
                setShowForm(false);
                reset();
                setEditingList(null);
            },
        });
    };

    const handleEdit = (list: ContactList) => {
        setEditingList(list);
        setData({
            id: list.id,
            name: list.name,
            description: list.description || '',
        });
        setShowForm(true);
    };

    const handleDelete = (id: number) => {
        if (confirm('Are you sure you want to delete this list?')) {
            router.delete(route('admin.marketing.contact-lists.destroy', id), {
                onSuccess: () => toast.success('List deleted successfully!'),
            });
        }
    };

    return (
        <>
            <Head title="Contact Lists" />

            <div className="max-w-7xl mx-auto space-y-8 pb-10">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-2">
                    <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight text-left">Contact Lists</h1>
                    
                    <div className="flex items-center gap-4 flex-1 justify-end max-w-4xl">
                        <button
                            onClick={() => {
                                setEditingList(null);
                                reset();
                                setShowForm(true);
                            }}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-2 group active:scale-95 shrink-0"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-3.5 h-3.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                            </svg>
                            Create New List
                        </button>
                    </div>
                </div>

                {/* Table Layout */}
                <div className="bg-white dark:bg-[#0f111a]/20 backdrop-blur-3xl rounded-3xl border border-gray-200 dark:border-gray-800/60 overflow-hidden shadow-2xl">
                    <div className="px-8 py-6 border-b border-gray-100 dark:border-gray-800/60 flex items-center justify-between">
                         <h2 className="text-lg font-black text-gray-800 dark:text-gray-200">Audiences & Segments</h2>
                    </div>
                    <div className="overflow-x-auto text-left">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-gray-100 dark:border-gray-800/80">
                                    <th className="px-6 py-6 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em]">List Name</th>
                                    <th className="px-6 py-6 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em]">Created</th>
                                    <th className="px-6 py-6 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] text-center">Contacts</th>
                                    <th className="px-6 py-6 text-[10px] font-black text-emerald-500 dark:text-emerald-400 uppercase tracking-[0.2em] text-center">Confirmed</th>
                                    <th className="px-6 py-6 text-[10px] font-black text-amber-500 dark:text-amber-400 uppercase tracking-[0.2em] text-center">Unconfirmed</th>
                                    <th className="px-6 py-6 text-[10px] font-black text-gray-400 dark:text-gray-400 uppercase tracking-[0.2em] text-center">Unsubscribed</th>
                                    <th className="px-6 py-6 text-[10px] font-black text-rose-500 dark:text-rose-400 uppercase tracking-[0.2em] text-center">Bounced</th>
                                    <th className="px-6 py-6 text-[10px] font-black text-orange-500 dark:text-orange-400 uppercase tracking-[0.2em] text-center">Complaint</th>
                                    <th className="px-6 py-6 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40">
                                {contactLists.length > 0 ? contactLists.map(list => (
                                    <tr key={list.id} className="hover:bg-gray-50 dark:hover:bg-indigo-500/[0.02] transition-colors group">
                                        <td className="px-6 py-5">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-white dark:bg-indigo-500/10 border border-gray-100 dark:border-transparent text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black text-md shadow-sm">
                                                    {list.name[0].toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="text-sm font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">{list.name}</div>
                                                    <div className="text-[10px] text-gray-500 font-bold mt-0.5 max-w-[200px] truncate">{list.description || 'No description'}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="text-[11px] font-bold text-gray-600 dark:text-gray-400">
                                                {new Date(list.created_at).toLocaleDateString('en-GB', {
                                                    weekday: 'long',
                                                    day: '2-digit',
                                                    month: '2-digit',
                                                    year: 'numeric'
                                                })}
                                            </div>
                                            <div className="text-[10px] text-gray-400 mt-0.5">
                                                {new Date(list.created_at).toLocaleTimeString('en-US', {
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 text-center font-black text-sm text-gray-800 dark:text-gray-200">{list.contacts_count}</td>
                                        <td className="px-6 py-5 text-center font-black text-sm text-emerald-600 dark:text-emerald-400">{list.confirmed_count}</td>
                                        <td className="px-6 py-5 text-center font-black text-sm text-amber-600 dark:text-amber-400">{list.unconfirmed_count}</td>
                                        <td className="px-6 py-5 text-center font-black text-sm text-gray-500 dark:text-gray-400">{list.unsubscribed_count}</td>
                                        <td className="px-6 py-5 text-center font-black text-sm text-rose-600 dark:text-rose-400">{list.bounced_count}</td>
                                        <td className="px-6 py-5 text-center font-black text-sm text-orange-600 dark:text-orange-400">{list.complaint_count}</td>
                                        <td className="px-6 py-5 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-transparent hover:bg-gray-50 dark:hover:bg-gray-700 text-[10px] font-black px-4 py-2 rounded-lg transition-all flex items-center gap-2 group whitespace-nowrap shadow-sm">
                                                    <span>Fields & Form</span>
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3 h-3 text-gray-400 group-hover:text-indigo-500">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                                                    </svg>
                                                </button>
                                                <div className="flex gap-1 ml-2">
                                                    <button onClick={() => handleEdit(list)} className="p-2 text-gray-400 hover:text-indigo-500 transition-colors">
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                                                        </svg>
                                                    </button>
                                                    <button onClick={() => handleDelete(list.id)} className="p-2 text-gray-400 hover:text-rose-500 transition-colors">
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan={9} className="px-8 py-20 text-center">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="w-20 h-20 rounded-3xl bg-gray-100 dark:bg-gray-800/50 flex items-center justify-center text-4xl mb-2 opacity-50 grayscale">📂</div>
                                                <p className="text-gray-500 dark:text-gray-400 font-bold">No contact lists found.</p>
                                                <button onClick={() => setShowForm(true)} className="text-indigo-500 text-xs font-black uppercase tracking-widest hover:underline mt-2">Create your first list</button>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Create/Edit Modal */}
                {showForm && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0f111a]/80 backdrop-blur-md animate-in fade-in duration-300">
                        <div className="bg-white dark:bg-[#1a1c27] w-full max-w-lg rounded-[2.5rem] shadow-[0_0_50px_rgba(99,102,241,0.15)] border border-gray-200 dark:border-gray-800/80 overflow-hidden slide-in-from-top-10 animate-in duration-300">
                            <div className="px-8 py-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                                <h3 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-wider">
                                    {editingList ? 'Update Audience List' : 'Create New Audience'}
                                </h3>
                                <button onClick={() => setShowForm(false)} className="w-8 h-8 rounded-full bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-gray-400 hover:text-red-500 transition-all active:scale-90">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            <form onSubmit={submit} className="p-8">
                                <div className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] ml-1">List Identifier/Name</label>
                                        <input type="text" value={data.name} onChange={e => setData('name', e.target.value)}
                                            className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-transparent dark:border-gray-800 text-gray-900 dark:text-white text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all outline-none" placeholder="e.g., Machinery Suppliers" required />
                                        {errors.name && <p className="text-red-500 text-[10px] mt-1 font-bold italic lowercase">{errors.name}</p>}
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] ml-1">Contextual Description</label>
                                        <textarea value={data.description} onChange={e => setData('description', e.target.value)} rows={3}
                                            className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-transparent dark:border-gray-800 text-gray-900 dark:text-white text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all outline-none resize-none shadow-inner" placeholder="Optional notes about this audience segment..." />
                                    </div>
                                </div>
                                <div className="mt-8 flex gap-3">
                                    <button type="button" onClick={() => setShowForm(false)} className="flex-1 px-4 py-3.5 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-black text-[10px] uppercase tracking-widest hover:bg-gray-200 dark:hover:bg-gray-700 transition-all">Dismiss</button>
                                    <button type="submit" disabled={processing} className="flex-2 bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/30 disabled:opacity-50 active:scale-95">
                                        {processing ? 'Saving...' : (editingList ? 'Apply Updates' : 'Initialize List')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

ContactLists.layout = (page: ReactNode) => <AdminLayout>{page}</AdminLayout>;
