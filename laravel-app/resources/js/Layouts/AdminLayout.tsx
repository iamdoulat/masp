import { PropsWithChildren, useState, useEffect, Fragment } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Menu, Transition } from '@headlessui/react';
import { Toaster, toast } from 'react-hot-toast';
import { BrandMark } from '@/Components/BrandLogo';

const navItems = [
    { name: 'Dashboard', href: '/admin', icon: '📊' },
    { name: 'Marketing', href: '/admin/marketing', icon: '📢', subItems: [
        { name: 'Contacts', href: '/admin/marketing/contacts' },
        { name: 'Contact List', href: '/admin/marketing/contact-lists' },
        { name: 'Campaigns', href: '/admin/marketing/campaigns' },
    ]},
    { name: 'Services', href: '/admin/services', icon: '🎬' },
    { name: 'Accounts', href: '/admin/accounts', icon: '🔑' },
    { name: 'Users', href: '/admin/users', icon: '👥' },
    { name: 'Subscriptions', href: '/admin/subscriptions', icon: '💳' },
    { name: 'Sessions', href: '/admin/sessions', icon: '🔗' },
    { name: 'Settings', href: '/admin/settings', icon: '⚙️' },
    { name: 'Extensions', href: '/admin/extensions', icon: '🧩' },
];

export default function AdminLayout({ children }: PropsWithChildren) {
    const { url, props } = usePage();
    const user = (props as any).auth?.user;
    const globalSettings = (props as any).global_settings || {};

    // Branding State
    const [appBranding, setAppBranding] = useState({
        name: globalSettings.app_name || 'MASM',
        title: globalSettings.app_title || 'Multi-Account Sharing & Management',
        logo: globalSettings.app_logo || null,
        favicon: globalSettings.app_favicon || null,
    });

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [expandedMenus, setExpandedMenus] = useState<string[]>([]);
    const [theme, setTheme] = useState('dark');

    const toggleMenu = (name: string) => {
        setExpandedMenus(prev => 
            prev.includes(name) ? prev.filter(m => m !== name) : [...prev, name]
        );
    };

    // Flash message listener
    useEffect(() => {
        if ((props as any).flash?.message) {
            toast.success((props as any).flash.message);
        }
        if ((props as any).flash?.error) {
            toast.error((props as any).flash.error);
        }
    }, [(props as any).flash]);

    // Real-time branding listener
    useEffect(() => {
        const handleSettingUpdate = (e: any) => {
            const { key, value } = e.detail;
            setAppBranding(prev => {
                const updated = { ...prev };
                if (key === 'app_name') updated.name = value || 'MASM';
                if (key === 'app_title') updated.title = value || 'Multi-Account Sharing & Management';
                if (key === 'app_logo') updated.logo = value instanceof File ? URL.createObjectURL(value) : value;
                if (key === 'app_favicon') updated.favicon = value instanceof File ? URL.createObjectURL(value) : value;
                return updated;
            });
        };
        window.addEventListener('setting-updated', handleSettingUpdate);
        return () => window.removeEventListener('setting-updated', handleSettingUpdate);
    }, []);

    // Document title and favicon effector
    useEffect(() => {
        document.title = appBranding.title;
        if (appBranding.favicon) {
            let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
            if (!link) {
                link = document.createElement('link');
                link.rel = 'icon';
                document.head.appendChild(link);
            }
            link.href = appBranding.favicon.startsWith('blob:') ? appBranding.favicon : `/${appBranding.favicon}`;
        }
    }, [appBranding]);

    useEffect(() => {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        setTheme(savedTheme);
        if (savedTheme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, []);

    const toggleTheme = () => {
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        if (newTheme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    const isImpersonating = (props as any).auth?.is_impersonating;
    const impersonator = (props as any).auth?.impersonator;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col transition-colors duration-300 font-sans">
            {isImpersonating && (
                <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-slate-950 px-6 py-3 flex flex-wrap items-center justify-between gap-4 z-50 font-bold shadow-xl border-b border-amber-600/50 sticky top-0 shrink-0">
                    <div className="flex items-center gap-3 text-sm">
                        <span className="text-xl">🥸</span>
                        <div>
                            <span>You are impersonating <strong className="underline font-black">{user?.name || user?.username}</strong> ({user?.email})</span>
                            <span className="ml-2 text-xs opacity-90 font-medium block sm:inline">Admin: <strong>{impersonator?.username || 'Admin'}</strong> ({impersonator?.email})</span>
                        </div>
                    </div>
                    <Link
                        href="/impersonate/stop"
                        method="post"
                        as="button"
                        className="px-5 py-2 rounded-xl bg-slate-950 hover:bg-slate-900 text-white text-xs font-black transition-all shadow-md hover:scale-105 active:scale-95 flex items-center gap-2"
                    >
                        <span>⬅️</span>
                        <span>Stop Impersonating & Return to Admin</span>
                    </Link>
                </div>
            )}
            <div className="flex flex-1 min-h-0">
                {/* Sidebar */}
            <aside className={`fixed inset-y-0 left-0 z-50 ${sidebarCollapsed ? 'w-20' : 'w-64'} bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800/50 transform transition-all duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col`}>
                <div className={`sticky top-0 z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3 px-6'} py-5 border-b border-gray-200 dark:border-gray-800/50 h-[72px] shrink-0`}>
                    {appBranding.logo ? (
                        <div className="w-8 h-8 min-w-[32px] rounded-lg overflow-hidden shadow-lg shadow-indigo-500/20">
                            <img src={appBranding.logo.startsWith('blob:') ? appBranding.logo : `/${appBranding.logo}`} alt="Logo" className="w-full h-full object-contain" />
                        </div>
                    ) : (
                        <BrandMark className="w-8 h-8 min-w-[32px] shrink-0" />
                    )}
                    {!sidebarCollapsed && <span className="text-xl font-extrabold bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 dark:from-indigo-400 dark:via-violet-400 dark:to-cyan-300 bg-clip-text text-transparent truncate">{appBranding.name}</span>}
                </div>

                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    {navItems.map(item => {
                        const hasSubItems = item.subItems && item.subItems.length > 0;
                        const isExpanded = expandedMenus.includes(item.name);
                        const isActive = url === item.href || (item.href !== '/admin' && url.startsWith(item.href)) || (hasSubItems && item.subItems?.some(sub => url.startsWith(sub.href)));

                        if (hasSubItems) {
                            return (
                                <div key={item.name} className="space-y-1">
                                    <button
                                        onClick={() => toggleMenu(item.name)}
                                        className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3 px-3'} py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${isActive
                                            ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 shadow-sm'
                                            : 'text-gray-700 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-800/50'
                                            }`}
                                    >
                                        <span className="text-xl">{item.icon}</span>
                                        {!sidebarCollapsed && (
                                            <div className="flex-1 flex items-center justify-between min-w-0">
                                                <span className="truncate">{item.name}</span>
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-3.5 h-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                                                </svg>
                                            </div>
                                        )}
                                    </button>
                                    {!sidebarCollapsed && isExpanded && (
                                        <div className="pl-10 pr-2 space-y-1">
                                            {item.subItems?.map(sub => (
                                                <Link
                                                    key={sub.href}
                                                    href={sub.href}
                                                    className={`block py-2 px-3 rounded-lg text-xs font-bold transition-all ${url === sub.href
                                                        ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-500/5'
                                                        : 'text-gray-500 dark:text-gray-500 hover:text-indigo-600 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/30'
                                                        }`}
                                                >
                                                    {sub.name}
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        }

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3 px-3'} py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${isActive
                                    ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 shadow-sm'
                                    : 'text-gray-700 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-800/50'
                                    }`}
                                title={sidebarCollapsed ? item.name : ''}
                            >
                                <span className="text-xl">{item.icon}</span>
                                {!sidebarCollapsed && <span className="truncate">{item.name}</span>}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-gray-200 dark:border-gray-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl mt-auto shrink-0">
                    <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3'}`}>
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-white text-xs font-bold shadow-sm shrink-0 overflow-hidden">
                            {user?.avatar ? (
                                <img src={`/storage/${user.avatar}`} alt="Avatar" className="w-full h-full object-cover" />
                            ) : (
                                user?.name?.charAt(0)?.toUpperCase() ?? 'A'
                            )}
                        </div>
                        {!sidebarCollapsed && (
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-gray-900 dark:text-gray-200 truncate">{user?.name ?? 'Admin'}</p>
                                <p className="text-[10px] text-gray-600 dark:text-gray-500 font-bold tracking-tight truncate uppercase italic">{user?.email}</p>
                            </div>
                        )}
                        {!sidebarCollapsed && (
                            <Link href="/logout" method="post" as="button" className="text-gray-400 dark:text-gray-500 hover:text-red-500 transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
                                </svg>
                            </Link>
                        )}
                    </div>
                </div>
            </aside>

            {/* Mobile overlay */}
            {sidebarOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />}

            {/* Main content */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="sticky top-0 z-30 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between gap-4 transition-colors duration-300 h-[72px] shadow-sm">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => {
                                if (window.innerWidth < 1024) setSidebarOpen(!sidebarOpen);
                                else setSidebarCollapsed(!sidebarCollapsed);
                            }}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-white transition-all"
                            title="Toggle Sidebar"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
                            </svg>
                        </button>
                        <div className="flex flex-col">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white leading-tight">{appBranding.title}</h2>
                        </div>
                    </div>

                    <div className="flex items-center gap-6">
                        {/* Theme Toggle Switch */}
                        <div className="flex items-center gap-3">
                            <span className="text-gray-400 dark:text-gray-500">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M3 12h2.25m.386-6.364 1.591 1.591M12 18.75a6.75 6.75 0 1 0 0-13.5 6.75 6.75 0 0 0 0 13.5Z" />
                                </svg>
                            </span>
                            <button
                                onClick={toggleTheme}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${theme === 'dark' ? 'bg-indigo-600' : 'bg-gray-200'}`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${theme === 'dark' ? 'translate-x-6' : 'translate-x-1'}`}
                                />
                            </button>
                            <span className="text-gray-500 dark:text-yellow-400">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
                                </svg>
                            </span>
                        </div>

                        <div className="h-8 w-[1px] bg-gray-200 dark:bg-gray-800" />

                        {/* User Avatar Dropdown */}
                        <Menu as="div" className="relative">
                            <Menu.Button className="flex items-center gap-3 group">
                                <div className="text-right hidden sm:block">
                                    <p className="text-sm font-bold text-gray-900 dark:text-white leading-none">{user?.name ?? 'Admin'}</p>
                                    <p className="text-xs text-gray-500 mt-1 leading-none">{user?.role ?? 'Administrator'}</p>
                                </div>
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform overflow-hidden ring-2 ring-transparent group-hover:ring-indigo-500/50">
                                    {user?.avatar ? (
                                        <img src={`/storage/${user.avatar}`} alt="Avatar" className="w-full h-full object-cover" />
                                    ) : (
                                        <span className="text-lg">{user?.name?.charAt(0)?.toUpperCase() ?? 'A'}</span>
                                    )}
                                </div>
                            </Menu.Button>

                            <Transition
                                as={Fragment}
                                enter="transition ease-out duration-100"
                                enterFrom="transform opacity-0 scale-95"
                                enterTo="transform opacity-100 scale-100"
                                leave="transition ease-in duration-75"
                                leaveFrom="transform opacity-100 scale-100"
                                leaveTo="transform opacity-0 scale-95"
                            >
                                <Menu.Items className="absolute right-0 mt-2 w-48 origin-top-right rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-xl ring-1 ring-black ring-opacity-5 focus:outline-none divide-y divide-gray-100 dark:divide-gray-800">
                                    <div className="px-1 py-1">
                                        <Menu.Item>
                                            {({ active }) => (
                                                <Link
                                                    href="/profile"
                                                    className={`${active ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'text-gray-700 dark:text-gray-300'
                                                        } group flex w-full items-center rounded-lg px-3 py-2 text-sm transition-colors`}
                                                >
                                                    <span className="mr-3">👤</span>
                                                    Profile
                                                </Link>
                                            )}
                                        </Menu.Item>
                                        <Menu.Item>
                                            {({ active }) => (
                                                <Link
                                                    href="/admin/settings"
                                                    className={`${active ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'text-gray-700 dark:text-gray-300'
                                                        } group flex w-full items-center rounded-lg px-3 py-2 text-sm transition-colors`}
                                                >
                                                    <span className="mr-3">⚙️</span>
                                                    Settings
                                                </Link>
                                            )}
                                        </Menu.Item>
                                    </div>
                                    <div className="px-1 py-1">
                                        <Menu.Item>
                                            {({ active }) => (
                                                <Link
                                                    href="/logout"
                                                    method="post"
                                                    as="button"
                                                    className={`${active ? 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'
                                                        } group flex w-full items-center rounded-lg px-3 py-2 text-sm transition-colors`}
                                                >
                                                    <span className="mr-3 text-red-500">🚪</span>
                                                    Log Out
                                                </Link>
                                            )}
                                        </Menu.Item>
                                    </div>
                                </Menu.Items>
                            </Transition>
                        </Menu>
                    </div>
                </header>
                <main className="flex-1 p-6 overflow-auto bg-gray-50 dark:bg-gray-950/50 transition-colors duration-300">
                    {children}
                </main>
                <Toaster position="top-right" />
            </div>
        </div>
    </div>
);
}
