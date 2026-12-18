import UserLayout from '@/Layouts/UserLayout';
import { Head } from '@inertiajs/react';
import { ReactNode } from 'react';

interface Ext { version: string; description: string; created_at: string; }

export default function Extension({ extension }: { extension: Ext | null }) {
    return (
        <>
            <Head title="Browser Extension" />
            <div className="space-y-6 max-w-4xl">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Browser Extension</h1>
                    <p className="text-gray-500 dark:text-gray-400">Install the MASM browser extension to connect to your unlocked services directly from your browser.</p>
                </div>

                {extension ? (
                    <div className="rounded-xl bg-gradient-to-br from-gray-50 to-indigo-50 dark:from-gray-900/80 dark:to-indigo-900/20 border border-gray-200 dark:border-gray-800/50 overflow-hidden shadow-sm dark:shadow-none">
                        <div className="p-8 md:p-10 flex flex-col md:flex-row items-center gap-8">
                            <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0 shadow-2xl shadow-indigo-500/20">
                                <span className="text-5xl">🧩</span>
                            </div>
                            <div className="flex-1 text-center md:text-left">
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">MASM Extension v{extension.version}</h2>
                                <p className="text-gray-600 dark:text-gray-400 mb-6">{extension.description || 'Latest official release of the MASM extension. Connect directly to premium services without sharing passwords.'}</p>

                                <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
                                    <a href="/extension/download" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition-colors">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                        </svg>
                                        Download Extension
                                    </a>
                                </div>
                                <p className="text-xs text-gray-500 mt-4">Uploaded on {new Date(extension.created_at).toLocaleDateString()}</p>
                            </div>
                        </div>


                    </div>
                ) : (
                    <div className="rounded-xl bg-white dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800/50 p-10 text-center shadow-sm">
                        <div className="w-16 h-16 mx-auto rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-2xl mb-4">🧩</div>
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Extension Available</h2>
                        <p className="text-gray-500 dark:text-gray-400">The administrator has not uploaded an extension file yet.</p>
                    </div>
                )}

                {/* Always visible Installation Guide */}
                <div className="rounded-xl bg-white dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800/50 p-6 md:p-8 mt-6 shadow-sm">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                        <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                        </svg>
                        How to Install & Setup the Chrome Extension
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                        <div className="space-y-4">
                            <div className="flex gap-4">
                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-500/10 dark:bg-indigo-600/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">1</div>
                                <div>
                                    <h4 className="text-gray-800 dark:text-gray-200 font-medium font-semibold">Download & Extract</h4>
                                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">First, download the latest <code>.zip</code> file using the button above. Once downloaded, extract (unzip) the contents into a new, memorable folder on your computer.</p>
                                </div>
                            </div>
                            <div className="flex gap-4">
                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-500/10 dark:bg-indigo-600/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">2</div>
                                <div>
                                    <h4 className="text-gray-800 dark:text-gray-200 font-medium font-semibold">Open Extension Settings</h4>
                                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Open Google Chrome or any Chromium-based browser (Brave, Edge, Opera) and type <code className="bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded text-indigo-600 dark:text-indigo-300">chrome://extensions</code> in the URL bar and hit Enter.</p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex gap-4">
                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-500/10 dark:bg-indigo-600/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">3</div>
                                <div>
                                    <h4 className="text-gray-800 dark:text-gray-200 font-medium font-semibold">Enable Developer Mode</h4>
                                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">In the top right corner of the Extensions page, toggle the switch that says <strong>"Developer Mode"</strong> to the ON position.</p>
                                </div>
                            </div>
                            <div className="flex gap-4">
                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-500/10 dark:bg-indigo-600/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">4</div>
                                <div>
                                    <h4 className="text-gray-800 dark:text-gray-200 font-medium font-semibold">Load Unpacked</h4>
                                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">A new menu bar will appear at the top. Click <strong>"Load unpacked"</strong> and select the directory where you extracted the extension in Step 1. Pin the extension to your taskbar to easily log in!</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

Extension.layout = (page: ReactNode) => <UserLayout>{page}</UserLayout>;
