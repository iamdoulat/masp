import UserLayout from '@/Layouts/UserLayout';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import { Head, usePage } from '@inertiajs/react';

export default function Edit({
    mustVerifyEmail,
    status,
}: {
    mustVerifyEmail: boolean;
    status?: string;
}) {
    const user = usePage().props.auth.user as any;

    return (
        <UserLayout>
            <Head title="Profile" />

            <div className="py-12">
                <div className="mx-auto max-w-7xl space-y-8 sm:px-6 lg:px-8">
                    {/* Profile Header */}
                    <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm p-8 transition-colors duration-300">
                        <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl" />
                        <div className="flex flex-col md:flex-row items-center gap-6 relative z-10">
                            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-3xl font-bold shadow-xl shadow-indigo-500/20 overflow-hidden shrink-0 ring-4 ring-white dark:ring-gray-800">
                                {user.avatar ? (
                                    <img src={`/storage/${user.avatar}`} alt="" className="w-full h-full object-cover" />
                                ) : (
                                    user.username?.charAt(0)?.toUpperCase() ?? 'U'
                                )}
                            </div>
                            <div className="text-center md:text-left">
                                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white leading-tight">
                                    {user.name}
                                </h1>
                                <p className="text-indigo-600 dark:text-indigo-400 font-medium">{user.email}</p>
                                <div className="mt-2 flex flex-wrap justify-center md:justify-start gap-2">
                                    <span className="px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-bold uppercase tracking-wider">
                                        {user.role ?? 'User'}
                                    </span>
                                    <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider">
                                        Active Account
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-8">
                            <div className="bg-white dark:bg-gray-900/60 p-6 shadow-sm border border-gray-200 dark:border-gray-800/50 rounded-2xl transition-colors duration-300">
                                <UpdateProfileInformationForm
                                    mustVerifyEmail={mustVerifyEmail}
                                    status={status}
                                    className="max-w-xl"
                                />
                            </div>

                            <div className="bg-white dark:bg-gray-900/60 p-6 shadow-sm border border-gray-200 dark:border-gray-800/50 rounded-2xl transition-colors duration-300">
                                <UpdatePasswordForm className="max-w-xl" />
                            </div>
                        </div>

                        <div className="space-y-8">
                            <div className="bg-white dark:bg-red-900/10 p-6 shadow-sm border border-gray-200 dark:border-red-900/20 rounded-2xl transition-colors duration-300">
                                <DeleteUserForm className="max-w-xl" />
                            </div>

                            <div className="bg-white dark:bg-emerald-900/10 p-6 shadow-sm border border-gray-200 dark:border-emerald-900/20 rounded-2xl transition-colors duration-300">
                                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Device Security Lock</h3>
                                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                    Your account is bound to a single device for security.
                                </p>
                                <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                                    <div className="flex items-center gap-3 mb-2">
                                        <svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                        </svg>
                                        <span className="text-sm font-bold text-gray-900 dark:text-white">Active Device</span>
                                    </div>
                                    {user.device_id ? (
                                        <div>
                                            <p className="text-xs font-mono text-gray-500 dark:text-gray-400 mb-1 bg-gray-100 dark:bg-gray-900 px-2 py-1 rounded truncate" title={user.device_id}>{user.device_id}</p>
                                            <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-2">{user.device_name || 'Personal Computer'}</p>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-amber-500 font-semibold italic">Unbound (Lock triggers on next login)</p>
                                    )}
                                </div>
                            </div>

                            <div className="bg-indigo-600 rounded-2xl p-6 text-white shadow-xl shadow-indigo-600/20 relative overflow-hidden group">
                                <div className="absolute top-0 right-0 -mt-10 -mr-10 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
                                <h3 className="text-xl font-bold relative z-10">Need Help?</h3>
                                <p className="mt-2 text-indigo-100 text-sm relative z-10">Check our documentation for guides on account management and sharing settings.</p>
                                <button className="mt-4 px-4 py-2 bg-white text-indigo-600 rounded-lg text-sm font-bold hover:bg-indigo-50 transition-colors relative z-10">View Guides</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </UserLayout>
    );
}
