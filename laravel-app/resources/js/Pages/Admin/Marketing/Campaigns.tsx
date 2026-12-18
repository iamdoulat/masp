import { ReactNode, useState, useRef, useEffect } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Head, useForm, Link, router } from '@inertiajs/react';
import { toast } from 'react-hot-toast';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

interface Campaign {
    id: number;
    name: string;
    type: 'email' | 'whatsapp' | 'sms';
    status: string;
    total_sent: number;
    delivered_count: number;
    created_at: string;
}

interface Stats {
    total_campaigns: number;
    total_sent: number;
    type_distribution: { name: string; value: number }[];
}

interface ContactList {
    id: number;
    name: string;
}

interface Props {
    campaigns: Campaign[];
    stats: Stats;
    contactLists: ContactList[];
}

const COLORS = ['#6366f1', '#10b981', '#f59e0b'];

export default function Campaigns({ campaigns, stats, contactLists }: Props) {
    const [showForm, setShowForm] = useState(false);
    const [testTarget, setTestTarget] = useState('');
    const [testProcessing, setTestProcessing] = useState(false);
    const [showListSelector, setShowListSelector] = useState(false);
    const listSelectorRef = useRef<HTMLDivElement>(null);

    const { data, setData, post, processing, reset, errors } = useForm({
        id: null as number | null,
        name: '',
        type: 'email' as 'email' | 'whatsapp' | 'sms',
        subject: '',
        content: '',
        scheduled_at: '',
        manual_contacts: '',
        contact_list_ids: [] as number[],
        is_draft: true,
    });

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (listSelectorRef.current && !listSelectorRef.current.contains(event.target as Node)) {
                setShowListSelector(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const submit = (e: React.FormEvent, launch: boolean = false) => {
        e.preventDefault();
        setData('is_draft', !launch);
        
        post(route('admin.marketing.campaigns.store'), {
            onSuccess: () => {
                setShowForm(false);
                reset();
                toast.success(launch ? 'Campaign launched!' : 'Campaign saved as draft!');
            },
        });
    };

    const handleSendTest = () => {
        if (!testTarget) {
            toast.error('Please enter a target email/number');
            return;
        }
        setTestProcessing(true);
        router.post(route('admin.marketing.campaigns.test'), {
            type: data.type,
            content: data.content,
            target: testTarget
        }, {
            onSuccess: () => {
                toast.success('Test message sent!');
                setTestProcessing(false);
            },
            onError: () => {
                toast.error('Test failed to send');
                setTestProcessing(false);
            }
        });
    };

    const toggleListSelection = (listId: number) => {
        const currentIds = [...data.contact_list_ids];
        const index = currentIds.indexOf(listId);
        if (index > -1) {
            currentIds.splice(index, 1);
        } else {
            currentIds.push(listId);
        }
        setData('contact_list_ids', currentIds);
    };

    return (
        <>
            <Head title="Marketing Campaigns" />

            <div className="max-w-7xl mx-auto space-y-6 pb-12">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-gray-900/40 backdrop-blur-3xl p-6 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                            <span className="p-2 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl text-indigo-600 dark:text-indigo-400">📢</span>
                            Campaigns Dashboard
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 font-medium">Create and monitor your outreach performance</p>
                    </div>
                    <button
                        onClick={() => { reset(); setShowForm(true); }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 group"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                        Create New Campaign
                    </button>
                </div>

                {/* Stats Overview */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white dark:bg-[#111420]/60 border border-gray-200 dark:border-gray-800/60 p-6 rounded-3xl shadow-sm group hover:border-indigo-500/30 transition-all">
                        <div className="flex items-center justify-between mb-4">
                            <div className="p-2 bg-indigo-50 dark:bg-indigo-500/10 rounded-lg text-indigo-600 dark:text-indigo-400">📊</div>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Campaigns</span>
                        </div>
                        <div className="text-3xl font-black text-gray-900 dark:text-white group-hover:scale-105 transition-transform origin-left">{stats.total_campaigns}</div>
                        <p className="text-xs text-gray-500 mt-1 font-medium">All time active and completed</p>
                    </div>
                    <div className="bg-white dark:bg-[#111420]/60 border border-gray-200 dark:border-gray-800/60 p-6 rounded-3xl shadow-sm group hover:border-emerald-500/30 transition-all">
                        <div className="flex items-center justify-between mb-4">
                            <div className="p-2 bg-emerald-50 dark:bg-emerald-500/10 rounded-lg text-emerald-600 dark:text-emerald-400">🕊️</div>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Messages Sent</span>
                        </div>
                        <div className="text-3xl font-black text-gray-900 dark:text-white group-hover:scale-105 transition-transform origin-left">{stats.total_sent.toLocaleString()}</div>
                        <p className="text-xs text-gray-500 mt-1 font-medium">Successful outreach across all channels</p>
                    </div>
                    <div className="bg-white dark:bg-[#111420]/60 border border-gray-200 dark:border-gray-800/60 p-6 rounded-3xl shadow-sm row-span-2 overflow-hidden">
                        <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4">Channel Distribution</h3>
                        <div className="h-48">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={stats.type_distribution || []}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {stats.type_distribution?.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend verticalAlign="bottom" height={36}/>
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="md:col-span-2 bg-gradient-to-br from-indigo-600 to-purple-700 p-8 rounded-[2.5rem] shadow-xl shadow-indigo-600/20 text-white flex items-center justify-between overflow-hidden relative">
                        <div className="relative z-10">
                            <h3 className="text-2xl font-black">Marketing Powerhouse</h3>
                            <p className="text-sm text-indigo-100 mt-1 opacity-90 max-w-sm">Target precision audiences with Email, WhatsApp, and SMS from a single unified workspace.</p>
                            <button onClick={() => setShowForm(true)} className="mt-6 bg-white text-indigo-600 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-50 transition-all shadow-lg">Start Campaign</button>
                        </div>
                        <div className="absolute right-0 bottom-0 text-white/5 text-[15rem] font-black select-none pointer-events-none -mr-16 -mb-20">MASP</div>
                    </div>
                </div>

                {/* Campaigns List */}
                <div className="bg-white dark:bg-[#0f111a]/20 backdrop-blur-3xl rounded-3xl border border-gray-200 dark:border-gray-800/60 overflow-hidden shadow-2xl">
                    <div className="px-8 py-6 border-b border-gray-100 dark:border-gray-800/60 flex items-center justify-between">
                        <h3 className="text-lg font-black text-gray-800 dark:text-gray-200">Recent Activities</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-50/50 dark:bg-gray-800/50 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest border-b border-gray-100 dark:border-gray-800/60">
                                    <th className="px-8 py-5">Campaign Name</th>
                                    <th className="px-8 py-5">Channel</th>
                                    <th className="px-8 py-5">Status</th>
                                    <th className="px-8 py-5">Stats</th>
                                    <th className="px-8 py-5 text-right">Engagement</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50 dark:divide-gray-800/40">
                                {campaigns.length > 0 ? campaigns.map(campaign => (
                                    <tr key={campaign.id} className="hover:bg-gray-50 dark:hover:bg-indigo-500/[0.02] transition-colors cursor-pointer group" onClick={() => router.get(route('admin.marketing.campaigns.show', campaign.id))}>
                                        <td className="px-8 py-5">
                                            <div className="font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                                {campaign.name}
                                            </div>
                                            <div className="text-[10px] text-gray-400 mt-0.5">Created {new Date(campaign.created_at).toLocaleDateString()}</div>
                                        </td>
                                        <td className="px-8 py-5 capitalize">
                                            <div className="flex items-center gap-2">
                                                <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg ${
                                                    campaign.type === 'email' ? 'bg-blue-50 text-blue-500 dark:bg-blue-500/10' :
                                                    campaign.type === 'whatsapp' ? 'bg-emerald-50 text-emerald-500 dark:bg-emerald-500/10' : 'bg-orange-50 text-orange-500 dark:bg-orange-500/10'
                                                }`}>
                                                    {campaign.type === 'email' && '📧'}
                                                    {campaign.type === 'whatsapp' && '💬'}
                                                    {campaign.type === 'sms' && '📱'}
                                                </span>
                                                <span className="text-xs font-bold text-gray-600 dark:text-gray-400 capitalize">{campaign.type}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5 capitalize">
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                                campaign.status === 'completed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' :
                                                campaign.status === 'sending' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400 animate-pulse' :
                                                campaign.status === 'draft' ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' :
                                                'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400'
                                            }`}>
                                                {campaign.status}
                                            </span>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="flex flex-col gap-1">
                                                <span className="text-xs font-black text-gray-700 dark:text-gray-300">{campaign.total_sent.toLocaleString()} sent</span>
                                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">{campaign.delivered_count.toLocaleString()} delivered</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            <div className="flex flex-col items-end gap-1.5">
                                                <div className="w-32 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden shadow-inner">
                                                    <div 
                                                        className={`h-full transition-all duration-1000 ${
                                                            campaign.status === 'completed' ? 'bg-emerald-500' : 'bg-indigo-500'
                                                        }`}
                                                        style={{ width: `${campaign.total_sent > 0 ? (campaign.delivered_count / campaign.total_sent) * 100 : 0}%` }}
                                                    />
                                                </div>
                                                <span className="text-[10px] font-black text-gray-400">
                                                    {campaign.total_sent > 0 ? Math.round((campaign.delivered_count / campaign.total_sent) * 100) : 0}% success rate
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan={5} className="px-8 py-12 text-center text-gray-400 font-medium italic">No campaigns found. Ready to reach your audience?</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Create Campaign Modal */}
            {showForm && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-md transition-opacity" onClick={() => setShowForm(false)} />
                    <div className="bg-white dark:bg-[#1a1c27] w-full max-w-4xl rounded-[2.5rem] shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden relative animate-in fade-in slide-in-from-bottom-8 duration-300">
                        <div className="px-10 py-8 border-b border-gray-100 dark:border-gray-800/60 flex items-center justify-between">
                            <div>
                                <h3 className="text-2xl font-black text-gray-900 dark:text-white">New Outreach Campaign</h3>
                                <p className="text-xs text-gray-500 font-medium mt-1">Configure your strategy and target audience</p>
                            </div>
                            <button onClick={() => setShowForm(false)} className="w-10 h-10 rounded-full bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        
                        <div className="grid grid-cols-1 lg:grid-cols-5 h-[70vh]">
                            {/* Left Side: Form */}
                            <form className="lg:col-span-3 p-10 overflow-y-auto space-y-6 custom-scrollbar" onSubmit={(e) => submit(e, false)}>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest ml-1">Campaign Title</label>
                                    <input 
                                        type="text" 
                                        value={data.name} 
                                        onChange={e => setData('name', e.target.value)} 
                                        placeholder="e.g., Spring Promo 2026"
                                        className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/50 text-gray-900 dark:text-white text-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/50 transition-all outline-none font-medium" 
                                        required 
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest ml-1">Channel selection</label>
                                    <div className="grid grid-cols-3 gap-3">
                                        {[
                                            { id: 'email', label: 'Email', icon: '📧' },
                                            { id: 'whatsapp', label: 'WhatsApp', icon: '💬' },
                                            { id: 'sms', label: 'SMS', icon: '📱' }
                                        ].map(type => (
                                            <button 
                                                key={type.id}
                                                type="button"
                                                onClick={() => setData('type', type.id as any)}
                                                className={`py-4 rounded-2xl border transition-all flex flex-col items-center gap-2 ${
                                                    data.type === type.id 
                                                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl shadow-indigo-600/30' 
                                                    : 'bg-white dark:bg-gray-800/30 border-gray-100 dark:border-gray-800 text-gray-400 hover:border-indigo-400/50'
                                                }`}
                                            >
                                                <span className="text-2xl">{type.icon}</span>
                                                <span className="text-[10px] font-black uppercase tracking-widest">{type.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {data.type === 'email' && (
                                    <div className="space-y-2 animate-in fade-in slide-in-from-top-4 duration-300">
                                        <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest ml-1">Subject Line</label>
                                        <input 
                                            type="text" 
                                            value={data.subject} 
                                            onChange={e => setData('subject', e.target.value)} 
                                            placeholder="Catchy headline here..."
                                            className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/50 text-gray-900 dark:text-white text-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/50 transition-all outline-none font-medium" 
                                        />
                                    </div>
                                )}

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest ml-1">Message Body</label>
                                    <textarea 
                                        value={data.content} 
                                        onChange={e => setData('content', e.target.value)} 
                                        rows={8}
                                        placeholder="Compose your message here..."
                                        className="w-full px-5 py-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/50 text-gray-900 dark:text-white text-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/50 transition-all outline-none font-medium resize-none shadow-inner custom-scrollbar" 
                                        required 
                                    />
                                </div>
                            </form>

                            {/* Right Side: Audience & Testing */}
                            <div className="lg:col-span-2 bg-gray-50/50 dark:bg-gray-900/50 p-10 border-l border-gray-100 dark:border-gray-800 overflow-y-auto custom-scrollbar space-y-8">
                                {/* Audience Lists */}
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest ml-1">Target Segments</label>
                                        <span className="text-[10px] font-bold text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded-full">{data.contact_list_ids.length} lists</span>
                                    </div>
                                    <div className="relative" ref={listSelectorRef}>
                                        <button 
                                            type="button"
                                            onClick={() => setShowListSelector(!showListSelector)}
                                            className="w-full px-5 py-3.5 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 text-left text-sm font-bold text-gray-600 dark:text-gray-300 flex items-center justify-between shadow-sm hover:border-indigo-500/40 transition-all"
                                        >
                                            <span className="truncate">
                                                {data.contact_list_ids.length === 0 ? 'Select target lists...' : 
                                                 data.contact_list_ids.map(id => contactLists.find(l => l.id === id)?.name).join(', ')}
                                            </span>
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={`w-4 h-4 transition-transform duration-300 ${showListSelector ? 'rotate-180' : ''}`}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                                            </svg>
                                        </button>
                                        
                                        {showListSelector && (
                                            <div className="absolute z-50 mt-2 w-full bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 py-3 animate-in fade-in zoom-in-95 duration-200">
                                                <div className="max-h-[200px] overflow-y-auto custom-scrollbar px-2 space-y-1">
                                                    {contactLists.map((list) => (
                                                        <label key={list.id} className="flex items-center gap-3 px-4 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors group">
                                                            <div className="relative flex items-center">
                                                                <input 
                                                                    type="checkbox" 
                                                                    checked={data.contact_list_ids.includes(list.id)}
                                                                    onChange={() => toggleListSelection(list.id)}
                                                                    className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                                                />
                                                            </div>
                                                            <span className="text-sm font-bold text-gray-700 dark:text-gray-300 group-hover:text-indigo-600 transition-colors">{list.name}</span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Manual Contacts */}
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest ml-1">Manual Input (CSV)</label>
                                    <textarea 
                                        value={data.manual_contacts}
                                        onChange={e => setData('manual_contacts', e.target.value)}
                                        rows={3}
                                        placeholder="Comma separated emails or phone numbers..."
                                        className="w-full px-5 py-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 text-gray-900 dark:text-white text-xs focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/50 transition-all outline-none font-medium resize-none shadow-sm" 
                                    />
                                    <p className="text-[9px] text-gray-400 font-medium px-1">Tip: You can mix emails and phone numbers for hybrid campaigns.</p>
                                </div>

                                {/* Testing Section */}
                                <div className="p-6 rounded-3xl bg-indigo-50 dark:bg-indigo-500/5 border border-indigo-100 dark:border-indigo-500/10 space-y-4">
                                    <h4 className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-lg shadow-indigo-500/40" />
                                        Pre-launch testing
                                    </h4>
                                    <div className="flex gap-2">
                                        <input 
                                            type="text" 
                                            value={testTarget}
                                            onChange={e => setTestTarget(e.target.value)}
                                            placeholder={`Test ${data.type} target...`}
                                            className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-transparent focus:border-indigo-500/50 text-xs text-gray-900 dark:text-white outline-none transition-all shadow-sm"
                                        />
                                        <button 
                                            type="button"
                                            onClick={handleSendTest}
                                            disabled={testProcessing || !data.content}
                                            className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all disabled:opacity-50 shadow-md whitespace-nowrap"
                                        >
                                            {testProcessing ? 'Sending...' : 'Test'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer Actions */}
                        <div className="px-10 py-8 bg-gray-50 dark:bg-gray-900/80 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                            <button 
                                type="button" 
                                onClick={() => { setShowForm(false); reset(); }}
                                className="px-6 py-3 rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 text-gray-500 dark:text-gray-400 font-black text-[10px] uppercase tracking-widest hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-sm"
                            >
                                Discard Changes
                            </button>
                            <div className="flex items-center gap-4">
                                <button 
                                    type="button"
                                    onClick={(e) => submit(e, false)}
                                    disabled={processing}
                                    className="px-6 py-3 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-indigo-600 dark:text-indigo-400 font-black text-[10px] uppercase tracking-widest hover:bg-indigo-50 dark:hover:bg-indigo-500/5 transition-all shadow-sm"
                                >
                                    Save as Draft
                                </button>
                                <button 
                                    type="button"
                                    onClick={(e) => submit(e, true)}
                                    disabled={processing}
                                    className="px-10 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/30 disabled:opacity-50"
                                >
                                    {processing ? 'Launching...' : 'Schedule & Launch'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

Campaigns.layout = (page: ReactNode) => <AdminLayout>{page}</AdminLayout>;

<style dangerouslySetInnerHTML={{ __html: `
    .custom-scrollbar::-webkit-scrollbar {
        width: 4px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
        background: transparent;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
        background: #e2e8f0;
        border-radius: 10px;
    }
    .dark .custom-scrollbar::-webkit-scrollbar-thumb {
        background: #1f2937;
    }
` }} />
