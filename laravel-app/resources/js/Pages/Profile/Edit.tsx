import AdminLayout from '@/Layouts/AdminLayout';
import UserLayout from '@/Layouts/UserLayout';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import { Head, router, usePage } from '@inertiajs/react';
import { ChangeEvent, ReactElement, useState } from 'react';
import toast from 'react-hot-toast';

export default function Edit({
    mustVerifyEmail,
    status,
}: {
    mustVerifyEmail: boolean;
    status?: string;
}) {
    const user = usePage().props.auth.user as any;
    const [uploadingAvatar, setUploadingAvatar] = useState(false);

    const handleQuickAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
            toast.error('Please choose a JPG, PNG, GIF, or WebP image.');
            e.target.value = '';
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            toast.error('Image size must be 2MB or smaller.');
            e.target.value = '';
            return;
        }

        setUploadingAvatar(true);
        router.post(
            route('profile.avatar'),
            { avatar: file },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => toast.success('Profile photo updated!'),
                onError: (errs) => toast.error((errs as any).avatar || 'Failed to upload photo.'),
                onFinish: () => {
                    setUploadingAvatar(false);
                    e.target.value = '';
                },
            }
        );
    };

    return (
        <>
            <Head title="Profile" />

            <div className="py-6 sm:py-10">
                <div className="mx-auto max-w-7xl space-y-8 sm:px-6 lg:px-8">
                    {/* Profile Header */}
                    <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-sm p-6 sm:p-8 transition-colors duration-300">
                        <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-gradient-to-br from-indigo-500/15 to-cyan-400/15 rounded-full blur-3xl" />
                        <div className="flex flex-col md:flex-row items-center gap-6 relative z-10">
                            <label className="relative group cursor-pointer shrink-0" title="Click to change profile photo">
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/gif,image/webp"
                                    className="sr-only"
                                    onChange={handleQuickAvatarChange}
                                    disabled={uploadingAvatar}
                                />
                                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 flex items-center justify-center text-white text-3xl font-bold shadow-xl shadow-indigo-500/20 overflow-hidden ring-4 ring-white dark:ring-slate-800">
                                    {user.avatar ? (
                                        <img src={`/storage/${user.avatar}`} alt={user.name} className="w-full h-full object-cover" />
                                    ) : (
                                        (user.name || user.username)?.charAt(0)?.toUpperCase() ?? 'U'
                                    )}
                                </div>
                                <span className="absolute inset-0 rounded-2xl bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[11px] font-bold text-white uppercase tracking-wider">
                                    {uploadingAvatar ? 'Uploading...' : 'Change'}
                                </span>
                            </label>

                            <div className="text-center md:text-left">
                                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
                                    {user.name}
                                </h1>
                                <p className="text-indigo-600 dark:text-cyan-300 font-medium">{user.email}</p>
                                <div className="mt-2.5 flex flex-wrap justify-center md:justify-start gap-2">
                                    <span className="px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-xs font-bold uppercase tracking-wider">
                                        {user.role ?? 'User'}
                                    </span>
                                    <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider">
                                        Active Account
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-8">
                            <div className="bg-white dark:bg-slate-900/60 p-6 shadow-sm border border-slate-200 dark:border-white/10 rounded-2xl transition-colors duration-300">
                                <UpdateProfileInformationForm
                                    mustVerifyEmail={mustVerifyEmail}
                                    status={status}
                                    className="max-w-xl"
                                />
                            </div>

                            <div className="bg-white dark:bg-slate-900/60 p-6 shadow-sm border border-slate-200 dark:border-white/10 rounded-2xl transition-colors duration-300">
                                <UpdatePasswordForm className="max-w-xl" />
                            </div>
                        </div>

                        <div className="space-y-8">
                            <div className="bg-white dark:bg-red-900/10 p-6 shadow-sm border border-slate-200 dark:border-red-900/20 rounded-2xl transition-colors duration-300">
                                <DeleteUserForm className="max-w-xl" />
                            </div>

                            <div className="bg-white dark:bg-emerald-900/10 p-6 shadow-sm border border-slate-200 dark:border-emerald-900/20 rounded-2xl transition-colors duration-300">
                                <h3 className="text-lg font-medium text-slate-900 dark:text-gray-100">Device Security Lock</h3>
                                <p className="mt-1 text-sm text-slate-600 dark:text-gray-400">
                                    Your account is bound to a single device for security.
                                </p>
                                <div className="mt-4 p-4 bg-slate-50 dark:bg-gray-800 rounded-xl border border-slate-200 dark:border-gray-700">
                                    <div className="flex items-center gap-3 mb-2">
                                        <svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                        </svg>
                                        <span className="text-sm font-bold text-slate-900 dark:text-white">Active Device</span>
                                    </div>
                                    {user.device_id ? (
                                        <div>
                                            <p className="text-xs font-mono text-slate-500 dark:text-gray-400 mb-1 bg-slate-100 dark:bg-gray-900 px-2 py-1 rounded truncate" title={user.device_id}>{user.device_id}</p>
                                            <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-2">{user.device_name || 'Personal Computer'}</p>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-amber-500 font-semibold italic">Unbound (Lock triggers on next login)</p>
                                    )}
                                </div>
                            </div>

                            <div className="bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 rounded-2xl p-6 text-white shadow-xl shadow-indigo-600/20 relative overflow-hidden group">
                                <div className="absolute top-0 right-0 -mt-10 -mr-10 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
                                <h3 className="text-xl font-bold relative z-10">Need Help?</h3>
                                <p className="mt-2 text-indigo-100 text-sm relative z-10">Check our extension setup guide and account management options.</p>
                                <a href="/extension" className="inline-block mt-4 px-4 py-2 bg-white text-indigo-700 rounded-lg text-sm font-bold hover:bg-indigo-50 transition-colors relative z-10">Extension Guide</a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

Edit.layout = (page: ReactElement<any>) => {
    const user = page.props?.auth?.user;
    return user?.role === 'admin' ? <AdminLayout>{page}</AdminLayout> : <UserLayout>{page}</UserLayout>;
};
