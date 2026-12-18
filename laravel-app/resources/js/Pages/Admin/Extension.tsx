import { Head } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useForm, router } from '@inertiajs/react';
import { FormEvent, ReactNode, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '@/Components/Modal';

interface ExtItem { id: number; filename: string; version: string; description: string; is_active: boolean; created_at: string; }

export default function Extension({ extensions }: { extensions: ExtItem[] }) {
    const { data, setData, post, processing, reset } = useForm<{ extension: File | null; version: string; description: string }>({ extension: null, version: '1.0.0', description: '' });
    const [deletingExt, setDeletingExt] = useState<ExtItem | null>(null);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/extensions/upload', {
            forceFormData: true,
            onSuccess: () => {
                toast.success('Extension uploaded successfully');
                reset();
            },
            onError: () => toast.error('Failed to upload extension'),
        });
    };

    const confirmDelete = () => {
        if (!deletingExt) return;
        router.delete(`/admin/extensions/${deletingExt.id}`, {
            onSuccess: () => {
                toast.success('Extension deleted successfully');
                setDeletingExt(null);
            },
            onError: () => toast.error('Failed to delete extension'),
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Extensions" />
            <div className="space-y-6">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Extensions</h1>

                <form onSubmit={submit} className="rounded-xl bg-white dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800/50 p-5 space-y-4 shadow-sm dark:shadow-none">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Extension File (.zip)</label>
                            <input type="file" accept=".zip" onChange={e => setData('extension', e.target.files?.[0] ?? null)} className="w-full text-sm text-gray-500 dark:text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 shadow-sm dark:shadow-none" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Version</label>
                            <input value={data.version} onChange={e => setData('version', e.target.value)} className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm dark:shadow-none" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Description</label>
                            <input value={data.description} onChange={e => setData('description', e.target.value)} className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm dark:shadow-none" />
                        </div>
                    </div>
                    <button type="submit" disabled={processing} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-50 transition-colors shadow-sm dark:shadow-none">Upload Extension</button>
                </form>

                <div className="rounded-xl bg-white dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800/50 overflow-hidden shadow-sm dark:shadow-none">
                    <table className="min-w-full">
                        <thead><tr className="border-b border-gray-100 dark:border-gray-800/50">
                            {['Version', 'Filename', 'Status', 'Uploaded', 'Actions'].map(h => (
                                <th key={h} className="px-4 py-3 text-left text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{h}</th>
                            ))}
                        </tr></thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800/30">
                            {extensions.map(ext => (
                                <tr key={ext.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/20">
                                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-white font-black uppercase tracking-widest">v{ext.version}</td>
                                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 font-medium">{ext.filename}</td>
                                    <td className="px-4 py-3"><span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${ext.is_active ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-500 border-gray-200 dark:border-gray-700'}`}>{ext.is_active ? 'Active' : 'Old'}</span></td>
                                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-500 font-medium">{new Date(ext.created_at).toLocaleString()}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            {ext.is_active && <a href="/admin/extensions/download" className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors">Download</a>}
                                            <button
                                                onClick={() => setDeletingExt(ext)}
                                                className="text-xs text-red-400 hover:text-red-300 font-medium transition-colors"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {extensions.length === 0 && <p className="text-center py-8 text-gray-500">No extensions uploaded yet</p>}
                </div>
            </div>

            <Modal show={deletingExt !== null} onClose={() => setDeletingExt(null)} maxWidth="md">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Delete Extension</h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                        Are you sure you want to delete <span className="text-gray-900 dark:text-white font-semibold">v{deletingExt?.version}</span> ({deletingExt?.filename})?
                        {deletingExt?.is_active && <span className="block mt-2 text-amber-600 dark:text-amber-400 text-sm font-medium">⚠️ This is the currently active extension. The next most recent version will be activated automatically.</span>}
                    </p>
                    <div className="flex justify-end gap-3">
                        <button onClick={() => setDeletingExt(null)} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm font-bold transition-colors">Cancel</button>
                        <button onClick={confirmDelete} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-bold transition-colors shadow-lg shadow-red-500/20">Delete Extension</button>
                    </div>
                </div>
            </Modal>
        </>
    );
}

Extension.layout = (page: ReactNode) => <AdminLayout>{page}</AdminLayout>;
