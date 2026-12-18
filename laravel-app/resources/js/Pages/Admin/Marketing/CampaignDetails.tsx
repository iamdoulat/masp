import AdminLayout from '@/Layouts/AdminLayout';
import { Head, router } from '@inertiajs/react';
import { ReactNode } from 'react';
import { toast } from 'react-hot-toast';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

interface CampaignLog {
    id: number;
    status: string;
    error_message: string | null;
    created_at: string;
    contact: {
        first_name: string;
        last_name: string;
        email: string;
        mobile: string;
    };
}

interface Campaign {
    id: number;
    name: string;
    type: 'email' | 'whatsapp' | 'sms';
    subject: string | null;
    content: string;
    status: string;
    scheduled_at: string | null;
    created_at: string;
    logs: CampaignLog[];
}

interface Stats {
    date: string;
    count: number;
}

interface StatusStat {
    status: string;
    count: number;
}

interface Props {
    campaign: Campaign;
    dailyStats: Stats[];
    statusStats: StatusStat[];
}

const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#6366f1'];

export default function CampaignDetails({ campaign, dailyStats, statusStats }: Props) {
    
    const handleSend = () => {
        if (confirm('Start sending this campaign to all contacts?')) {
            router.post(route('admin.marketing.campaigns.send', campaign.id), {}, {
                onSuccess: () => toast.success('Campaign execution started!'),
                preserveScroll: true
            });
        }
    };

    return (
        <>
            <Head title={`Campaign: ${campaign.name}`} />

            <div className="max-w-7xl mx-auto space-y-6 pb-12">
                {/* Header and Actions */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm transition-all duration-300">
                    <div className="flex items-center gap-4">
                        <div className={`p-4 rounded-2xl text-2xl ${
                            campaign.type === 'email' ? 'bg-blue-50 text-blue-500' :
                            campaign.type === 'whatsapp' ? 'bg-emerald-50 text-emerald-500' : 'bg-orange-50 text-orange-500'
                        } dark:bg-opacity-10`}>
                            {campaign.type === 'email' ? '📧' : campaign.type === 'whatsapp' ? '💬' : '📱'}
                        </div>
                        <div>
                            <h1 className="text-2xl font-black text-gray-900 dark:text-white leading-tight">{campaign.name}</h1>
                            <div className="flex items-center gap-2 mt-1">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest ${
                                    campaign.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                                    campaign.status === 'sending' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
                                }`}>
                                    {campaign.status}
                                </span>
                                <span className="text-xs text-gray-400 font-medium tracking-tight">Created on {new Date(campaign.created_at).toLocaleDateString()}</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        {campaign.status === 'draft' && (
                            <button
                                onClick={handleSend}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/30 flex items-center gap-2"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
                                </svg>
                                Launch Campaign
                            </button>
                        )}
                        <button onClick={() => router.get(route('admin.marketing.campaigns'))} className="px-6 py-3 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 font-bold text-xs uppercase tracking-widest hover:bg-gray-200 transition-all">Back</button>
                    </div>
                </div>

                {/* Content and Stats Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Message Preview */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none">
                                <svg className="w-40 h-40" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M21 15L19 17L14 12L19 7L21 9V15M14 12L10 16V13H3V11H10V8L14 12Z" />
                                </svg>
                            </div>
                            <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mb-6">Message Preview</h3>
                            {campaign.subject && (
                                <div className="mb-6">
                                    <label className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block mb-1">Subject</label>
                                    <div className="text-lg font-bold text-gray-900 dark:text-white">{campaign.subject}</div>
                                </div>
                            )}
                            <div>
                                <label className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block mb-1">Content</label>
                                <div className="p-6 rounded-2xl bg-gray-50 dark:bg-gray-950/50 border border-gray-100 dark:border-gray-800 text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap font-medium shadow-inner">
                                    {campaign.content}
                                </div>
                            </div>
                        </div>

                        {/* Recent Activity Table */}
                        <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
                            <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] px-8 pt-8 mb-4">Transmission Logs</h3>
                            <div className="overflow-x-auto p-4">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-gray-50/50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800 font-bold text-gray-500 uppercase tracking-wider">
                                            <th className="px-6 py-4">Recipient</th>
                                            <th className="px-6 py-4">Identity</th>
                                            <th className="px-6 py-4">Status</th>
                                            <th className="px-6 py-4">Timestamp</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/50">
                                        {campaign.logs.length > 0 ? campaign.logs.map(log => (
                                            <tr key={log.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                                                <td className="px-6 py-4 font-bold text-gray-900 dark:text-white">
                                                    {log.contact.first_name} {log.contact.last_name}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="text-[10px] font-bold text-gray-500">{log.contact.email || 'No Email'}</div>
                                                    <div className="text-[10px] font-black text-indigo-500">{log.contact.mobile}</div>
                                                </td>
                                                <td className="px-6 py-4 capitalize font-black tracking-widest text-[9px]">
                                                    <span className={`${
                                                        log.status === 'sent' || log.status === 'delivered' ? 'text-emerald-500' : 'text-red-500'
                                                    }`}>
                                                        {log.status === 'sent' || log.status === 'delivered' ? '✓ ' : '✗ '}
                                                        {log.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-gray-400 font-medium">
                                                    {new Date(log.created_at).toLocaleString()}
                                                </td>
                                            </tr>
                                        )) : (
                                            <tr>
                                                <td colSpan={4} className="px-6 py-12 text-center text-gray-400 italic">No logs generated yet. Launch the campaign to start tracking.</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* Charts Column */}
                    <div className="space-y-6">
                        {/* Daily Trend */}
                        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm h-[320px]">
                            <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Daily Trend</h3>
                            <ResponsiveContainer width="100%" height="80%">
                                <AreaChart data={dailyStats}>
                                    <defs>
                                        <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                    <XAxis dataKey="date" hide />
                                    <YAxis hide />
                                    <Tooltip />
                                    <Area type="monotone" dataKey="count" stroke="#6366f1" fillOpacity={1} fill="url(#colorCount)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Status Distribution */}
                        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm">
                            <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Status Distribution</h3>
                            <div className="h-48">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={statusStats}
                                            dataKey="count"
                                            nameKey="status"
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={50}
                                            outerRadius={70}
                                        >
                                            {statusStats.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Promotion Card */}
                        <div className="bg-gray-950 p-8 rounded-3xl text-white relative overflow-hidden group border border-indigo-500/20">
                            <div className="relative z-10 flex flex-col h-full">
                                <div className="text-[10px] font-black tracking-[0.3em] text-indigo-400 mb-2 uppercase">Expert Insight</div>
                                <h4 className="text-lg font-bold leading-tight">Maximized ROI with Spintax</h4>
                                <p className="text-xs text-gray-400 mt-2 font-medium">Use {"{Hello|Hi|Greetings}"} to avoid spam filters and increase engagement by 24%.</p>
                                <div className="mt-auto pt-6">
                                    <div className="w-12 h-1 bg-indigo-500 rounded-full group-hover:w-full transition-all duration-700"></div>
                                </div>
                            </div>
                            <div className="absolute -bottom-6 -right-6 text-indigo-500/10 group-hover:scale-110 transition-transform duration-700">
                                <svg className="w-32 h-32" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

CampaignDetails.layout = (page: ReactNode) => <AdminLayout>{page}</AdminLayout>;
