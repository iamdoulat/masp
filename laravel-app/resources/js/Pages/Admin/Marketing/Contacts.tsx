import { ReactNode, useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, router } from '@inertiajs/react';
import { toast } from 'react-hot-toast';
import Pagination from '@/Components/Pagination';
import _ from 'lodash';

interface Contact {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    mobile: string;
    company_name: string;
    designation: string;
    address: string;
    country: string;
    status: 'confirmed' | 'unconfirmed' | 'unsubscribed' | 'bounced' | 'complaint';
    created_at: string;
    contact_lists?: { id: number; name: string }[];
}

interface ContactList {
    id: number;
    name: string;
}

interface Props {
    contacts: {
        data: Contact[];
        links: any[];
        total: number;
        current_page: number;
        per_page: number;
    };
    filters: {
        search?: string;
        rows?: number;
    };
    contactLists: ContactList[];
}

export default function Contacts({ contacts, filters, contactLists }: Props) {
    const [showForm, setShowForm] = useState(false);
    const [editingContact, setEditingContact] = useState<Contact | null>(null);
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [showListDropdown, setShowListDropdown] = useState(false);

    const { data, setData, post, processing, reset, errors } = useForm({
        id: null as number | null,
        first_name: '',
        last_name: '',
        email: '',
        mobile: '',
        company_name: '',
        designation: '',
        address: '',
        country: '',
        status: 'unconfirmed' as 'confirmed' | 'unconfirmed' | 'unsubscribed' | 'bounced' | 'complaint',
        contact_list_ids: [] as number[],
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('admin.marketing.contacts.store'), {
            onSuccess: () => {
                setShowForm(false);
                reset();
                setEditingContact(null);
            },
        });
    };

    const handleEdit = (contact: Contact) => {
        setEditingContact(contact);
        setData({
            id: contact.id,
            first_name: contact.first_name,
            last_name: contact.last_name || '',
            email: contact.email || '',
            mobile: contact.mobile,
            company_name: contact.company_name || '',
            designation: contact.designation || '',
            address: contact.address || '',
            country: contact.country || '',
            status: contact.status || 'unconfirmed',
            contact_list_ids: contact.contact_lists?.map(l => l.id) || [],
        });
        setShowForm(true);
    };

    const handleDelete = (id: number) => {
        if (confirm('Are you sure you want to delete this contact?')) {
            router.delete(route('admin.marketing.contacts.destroy', id), {
                onSuccess: () => toast.success('Contact deleted successfully!'),
            });
        }
    };

    const debouncedSearch = useCallback(
        _.debounce((value: string) => {
            router.get(route('admin.marketing.contacts'), { search: value, rows: filters.rows }, { preserveState: true, preserveScroll: true, replace: true });
        }, 300),
        [filters.rows]
    );

    useEffect(() => {
        if (searchTerm !== (filters.search || '')) {
            debouncedSearch(searchTerm);
        }
    }, [searchTerm]);

    const handleRowChange = (rows: number) => {
        router.get(route('admin.marketing.contacts'), { search: searchTerm, rows }, { preserveState: true, preserveScroll: true });
    };

    return (
        <>
            <Head title="Contacts List" />

            <div className="max-w-7xl mx-auto space-y-8 pb-10">
                {/* Header / Filter Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-2">
                    <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Contacts</h1>
                    
                    <div className="flex items-center gap-4 flex-1 justify-end max-w-4xl">
                        {/* Search Bar */}
                        <div className="relative w-full max-w-md group">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-gray-400 group-focus-within:text-indigo-500 transition-colors">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                                </svg>
                            </div>
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                placeholder="Search contacts..."
                                className="w-full bg-white dark:bg-[#111420]/60 border border-gray-200 dark:border-gray-800/60 rounded-2xl py-2.5 pl-11 pr-4 text-sm font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all outline-none text-gray-900 dark:text-gray-100 placeholder-gray-400 shadow-sm"
                            />
                        </div>

                        {/* Rows Selector */}
                        <div className="flex items-center gap-3 shrink-0">
                            <span className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">Rows:</span>
                            <div className="bg-white dark:bg-[#111420]/60 border border-gray-200 dark:border-gray-800/60 rounded-xl px-4 py-2 shadow-sm min-w-[50px] flex items-center justify-center">
                                <select
                                    value={filters.rows || 10}
                                    onChange={e => handleRowChange(Number(e.target.value))}
                                    className="bg-transparent bg-none border-none p-0 text-xs font-black focus:ring-0 outline-none text-indigo-500 dark:text-indigo-400 cursor-pointer appearance-none text-center"
                                >
                                    <option value={10}>10</option>
                                    <option value={12}>12</option>
                                    <option value={20}>20</option>
                                    <option value={50}>50</option>
                                </select>
                            </div>
                        </div>

                        <button
                            onClick={() => {
                                setEditingContact(null);
                                reset();
                                setShowForm(true);
                            }}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-2 group active:scale-95 shrink-0"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-3.5 h-3.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                            </svg>
                            Add New Contact
                        </button>
                    </div>
                </div>

                {/* Table Layout */}
                <div className="bg-white dark:bg-[#0f111a]/20 backdrop-blur-3xl rounded-3xl border border-gray-200 dark:border-gray-800/60 overflow-hidden shadow-2xl">
                    <div className="px-8 py-6 border-b border-gray-100 dark:border-gray-800/60">
                         <h2 className="text-lg font-black text-gray-800 dark:text-gray-200">Contacts List</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-gray-100 dark:border-gray-800/80">
                                    <th className="px-8 py-6 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em]">Audience Member</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em]">Business & Role</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em]">Regional Info</th>
                                    <th className="px-8 py-6 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] text-right">Settings</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40">
                                {contacts.data.length > 0 ? contacts.data.map(contact => (
                                    <tr key={contact.id} className="hover:bg-indigo-50/20 dark:hover:bg-indigo-500/[0.02] transition-colors group">
                                        <td className="px-8 py-5">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black text-lg shadow-sm">
                                                    {contact.first_name[0]}{contact.last_name ? contact.last_name[0] : ''}
                                                </div>
                                                <div>
                                                    <div className="text-sm font-black text-gray-900 dark:text-gray-200">{contact.first_name} {contact.last_name}</div>
                                                    <div className="text-[11px] text-gray-500 dark:text-gray-500 font-bold mt-0.5">{contact.email}</div>
                                                    <div className="text-[11px] text-indigo-500 dark:text-indigo-400/80 font-black tracking-wider mt-0.5 flex items-center gap-1.5">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500/40 animate-pulse"></span>
                                                        {contact.mobile}
                                                    </div>
                                                    <div className="mt-1.5">
                                                        <span className={`text-[9px] font-black uppercase tracking-[0.15em] px-2 py-0.5 rounded-md ${
                                                            contact.status === 'confirmed' ? 'bg-emerald-500/10 text-emerald-500' :
                                                            contact.status === 'unconfirmed' ? 'bg-amber-500/10 text-amber-500' :
                                                            contact.status === 'unsubscribed' ? 'bg-gray-500/10 text-gray-500' :
                                                            contact.status === 'bounced' ? 'bg-rose-500/10 text-rose-500' :
                                                            'bg-orange-500/10 text-orange-500'
                                                        }`}>
                                                            {contact.status}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="text-sm font-bold text-gray-700 dark:text-gray-300">{contact.company_name || '—'}</div>
                                            <div className="text-[10px] text-gray-400 dark:text-gray-600 font-black uppercase tracking-widest mt-1">{contact.designation || 'Visitor'}</div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="text-sm font-bold text-gray-700 dark:text-gray-300">{contact.country || 'Global'}</div>
                                            <div className="text-[11px] text-gray-400 dark:text-gray-600 truncate max-w-[150px] mt-1 italic">{contact.address || 'No address provided'}</div>
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            <div className="flex items-center justify-end gap-3">
                                                <button 
                                                    onClick={() => handleEdit(contact)} 
                                                    className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800/40 flex items-center justify-center text-gray-400 hover:text-indigo-500 hover:bg-white dark:hover:bg-indigo-500/10 transition-all border border-gray-100 dark:border-transparent hover:border-indigo-500/20 shadow-sm" 
                                                    title="Edit Contact"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                                                    </svg>
                                                </button>
                                                <button 
                                                    onClick={() => handleDelete(contact.id)} 
                                                    className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800/40 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-white dark:hover:bg-red-500/10 transition-all border border-gray-100 dark:border-transparent hover:border-red-500/20 shadow-sm" 
                                                    title="Delete Contact"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan={4} className="px-8 py-20 text-center">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="w-20 h-20 rounded-3xl bg-gray-100 dark:bg-gray-800/50 flex items-center justify-center text-4xl mb-2 opacity-50 grayscale">🔍</div>
                                                <p className="text-gray-500 dark:text-gray-400 font-bold">No contacts matched your search.</p>
                                                <button onClick={() => { setSearchTerm(''); reset(); }} className="text-indigo-500 text-xs font-black uppercase tracking-widest hover:underline mt-2">Clear filters</button>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pagination Controls */}
                <Pagination links={contacts.links} />

                {showForm && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0f111a]/80 backdrop-blur-md animate-in fade-in duration-300">
                        <div className="bg-white dark:bg-[#1a1c27] w-full max-w-4xl rounded-[2.5rem] shadow-[0_0_50px_rgba(99,102,241,0.15)] border border-gray-200 dark:border-gray-800/80 overflow-hidden slide-in-from-top-10 animate-in duration-300">
                            <div className="px-8 py-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                                <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-wider">
                                    {editingContact ? 'Modify Audience' : 'New Audience Member'}
                                </h3>
                                <button onClick={() => setShowForm(false)} className="w-10 h-10 rounded-full bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-gray-400 hover:text-red-500 transition-all active:scale-90">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                            <form onSubmit={submit}>
                                <div className="px-8 py-8 max-h-[60vh] overflow-y-auto custom-scrollbar">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-2">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] ml-1">First Name</label>
                                            <input type="text" value={data.first_name} onChange={e => setData('first_name', e.target.value)}
                                                className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-transparent dark:border-gray-800 text-gray-900 dark:text-white text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all outline-none" required />
                                            {errors.first_name && <p className="text-red-500 text-[10px] mt-1 font-bold italic lowercase">{errors.first_name}</p>}
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] ml-1">Last Name</label>
                                            <input type="text" value={data.last_name} onChange={e => setData('last_name', e.target.value)}
                                                className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-transparent dark:border-gray-800 text-gray-900 dark:text-white text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all outline-none" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] ml-1">Connect Email</label>
                                            <input type="email" value={data.email} onChange={e => setData('email', e.target.value)}
                                                className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-transparent dark:border-gray-800 text-gray-900 dark:text-white text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all outline-none" placeholder="example@domain.com"/>
                                            {errors.email && <p className="text-red-500 text-[10px] mt-1 font-bold italic lowercase">{errors.email}</p>}
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] ml-1">Mobile Access</label>
                                            <input type="text" value={data.mobile} onChange={e => setData('mobile', e.target.value)}
                                                className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-transparent dark:border-gray-800 text-gray-900 dark:text-white text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all outline-none" placeholder="+8801..." required />
                                            {errors.mobile && <p className="text-red-500 text-[10px] mt-1 font-bold italic lowercase">{errors.mobile}</p>}
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] ml-1">Enterprise Name</label>
                                            <input type="text" value={data.company_name} onChange={e => setData('company_name', e.target.value)}
                                                className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-transparent dark:border-gray-800 text-gray-900 dark:text-white text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all outline-none" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] ml-1">Functional Designation</label>
                                            <input type="text" value={data.designation} onChange={e => setData('designation', e.target.value)}
                                                className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-transparent dark:border-gray-800 text-gray-900 dark:text-white text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all outline-none" />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                            <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] ml-1">Physical Location</label>
                                            <textarea value={data.address} onChange={e => setData('address', e.target.value)} rows={2}
                                                className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-transparent dark:border-gray-800 text-gray-900 dark:text-white text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all outline-none resize-none shadow-inner" />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                            <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] ml-1">Global Territory</label>
                                            <input type="text" value={data.country} onChange={e => setData('country', e.target.value)}
                                                className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-transparent dark:border-gray-800 text-gray-900 dark:text-white text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all outline-none" placeholder="e.g., United States"/>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] ml-1">Contact Status</label>
                                            <select value={data.status} onChange={e => setData('status', e.target.value as any)}
                                                className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-transparent dark:border-gray-800 text-gray-900 dark:text-white text-sm font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all outline-none appearance-none cursor-pointer">
                                                <option value="unconfirmed">Unconfirmed (Draft)</option>
                                                <option value="confirmed">Confirmed (Verified)</option>
                                                <option value="unsubscribed">Unsubscribed</option>
                                                <option value="bounced">Bounced</option>
                                                <option value="complaint">Complaint</option>
                                            </select>
                                        </div>

                                        <div className="space-y-2 md:col-span-1 relative mt-0">
                                            <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] ml-1">Assign to Audience Lists</label>
                                            <div 
                                                onClick={() => setShowListDropdown(!showListDropdown)}
                                                className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-transparent dark:border-gray-800 text-gray-900 dark:text-white text-sm font-bold focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500/50 transition-all cursor-pointer flex items-center justify-between min-h-[56px]"
                                            >
                                                <div className="flex flex-wrap gap-2">
                                                    {data.contact_list_ids.length > 0 ? (
                                                        data.contact_list_ids.map(id => {
                                                            const list = contactLists.find(l => l.id === id);
                                                            return (
                                                                <span key={id} className="bg-indigo-500/10 text-indigo-500 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tight flex items-center gap-2">
                                                                    {list?.name}
                                                                    <svg onClick={(e) => { e.stopPropagation(); setData('contact_list_ids', data.contact_list_ids.filter(i => i !== id)); }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-2.5 h-2.5 hover:text-red-500 transition-colors cursor-pointer">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                                                                    </svg>
                                                                </span>
                                                            );
                                                        })
                                                    ) : (
                                                        <span className="text-gray-500 text-xs italic">Choose audience segments...</span>
                                                    )}
                                                </div>
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={`w-4 h-4 text-gray-400 transition-transform ${showListDropdown ? 'rotate-180' : ''}`}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                                                </svg>
                                            </div>

                                            {showListDropdown && (
                                                <div className="absolute z-50 mt-2 w-full bg-white dark:bg-[#1f212e] rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800/60 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                                    <div className="max-h-60 overflow-y-auto custom-scrollbar">
                                                        {contactLists.length > 0 ? contactLists.map(list => (
                                                            <div 
                                                                key={list.id}
                                                                onClick={() => {
                                                                    const ids = data.contact_list_ids.includes(list.id)
                                                                        ? data.contact_list_ids.filter(id => id !== list.id)
                                                                        : [...data.contact_list_ids, list.id];
                                                                    setData('contact_list_ids', ids);
                                                                }}
                                                                className="px-5 py-3.5 hover:bg-gray-50 dark:hover:bg-indigo-500/5 cursor-pointer flex items-center gap-3 group transition-colors"
                                                            >
                                                                <div className={`w-5 h-5 rounded-lg border-2 transition-all flex items-center justify-center ${data.contact_list_ids.includes(list.id) ? 'bg-indigo-600 border-indigo-600' : 'border-gray-200 dark:border-gray-700'}`}>
                                                                    {data.contact_list_ids.includes(list.id) && (
                                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-3 h-3 text-white">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                                                                        </svg>
                                                                    )}
                                                                </div>
                                                                <span className={`text-xs font-bold uppercase tracking-tight transition-colors ${data.contact_list_ids.includes(list.id) ? 'text-indigo-500' : 'text-gray-700 dark:text-gray-300'}`}>{list.name}</span>
                                                            </div>
                                                        )) : (
                                                            <div className="px-5 py-4 text-[10px] text-gray-500 font-bold italic">No lists available</div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="px-8 py-6 border-t border-gray-100 dark:border-gray-800 flex gap-4 bg-gray-50/10 dark:bg-white/[0.02]">
                                    <button type="button" onClick={() => setShowForm(false)} className="flex-1 px-4 py-4 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-black text-[10px] uppercase tracking-widest hover:bg-gray-200 dark:hover:bg-gray-700 transition-all">Cancel Action</button>
                                    <button type="submit" disabled={processing} className="flex-2 bg-indigo-600 hover:bg-indigo-700 text-white px-10 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/30 disabled:opacity-50 active:scale-95">
                                        {processing ? 'Processing Server...' : 'Commit Changes'}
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

Contacts.layout = (page: ReactNode) => <AdminLayout>{page}</AdminLayout>;
