import { PageProps } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { FormEventHandler, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import BrandLogo from '@/Components/BrandLogo';
import InputError from '@/Components/InputError';

interface LandingService {
    id: number;
    name: string;
    icon?: string;
    domain?: string;
    category?: string;
    color?: string;
}

interface LandingPlan {
    id: number;
    name: string;
    price: string | number;
    max_services: number;
    max_sessions: number;
    description?: string | null;
}

interface LandingMetrics {
    services_count: number;
    active_sessions: number;
    users_count: number;
    extension_version: string;
}

const DEFAULT_SHOWCASE_SERVICES = [
    { id: 1, name: 'ChatGPT Pro', category: 'AI Workspace', color: '#10A37F', slots: '8 / 10 free', status: 'Synced' },
    { id: 2, name: 'Canva Teams', category: 'Design Suite', color: '#7D2AE8', slots: '5 / 8 free', status: 'Synced' },
    { id: 3, name: 'SEMrush Guru', category: 'SEO Analytics', color: '#FF642D', slots: '4 / 6 free', status: 'Active' },
    { id: 4, name: 'Adobe Cloud', category: 'Creative Apps', color: '#EC1C24', slots: '3 / 5 free', status: 'Synced' },
];

const DEFAULT_PLANS: LandingPlan[] = [
    {
        id: 1,
        name: 'Starter',
        price: '12.00',
        max_services: 5,
        max_sessions: 3,
        description: 'Ideal for solo creators and freelancers needing secure shared access.',
    },
    {
        id: 2,
        name: 'Growth Team',
        price: '29.00',
        max_services: 15,
        max_sessions: 10,
        description: 'Built for agencies and remote teams with device-lock & priority slots.',
    },
    {
        id: 3,
        name: 'Enterprise',
        price: '69.00',
        max_services: 50,
        max_sessions: 30,
        description: 'Full catalog access, custom limits, and dedicated account pool capacity.',
    },
];

const FEATURES = [
    {
        title: 'AES-256 Encrypted Cookie Vault',
        description:
            'Credentials and session cookies are encrypted at rest with Laravel Crypt. Users launch apps cleanly without ever seeing raw passwords or 2FA codes.',
        gradient: 'from-indigo-500 to-violet-500',
        tag: 'Zero-Password',
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
        ),
    },
    {
        title: '1-Click Chrome Extension Sync',
        description:
            'The companion browser extension authenticates via Sanctum tokens, injects isolated session cookies into the target tab, and cleans up on exit.',
        gradient: 'from-violet-500 to-fuchsia-500',
        tag: 'Browser Sync',
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
        ),
    },
    {
        title: 'Smart Slot & Pulse Concurrency',
        description:
            'Define max concurrent seats per shared account. A 120-second live pulse monitor automatically frees idle slots and prevents session collisions.',
        gradient: 'from-cyan-500 to-blue-600',
        tag: 'Live Slots',
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
        ),
    },
    {
        title: 'Device Lock & Instant Revocation',
        description:
            'Bind member logins to verified device fingerprints with OS & browser detection. Admins can clear devices, impersonate, or terminate sessions in one click.',
        gradient: 'from-emerald-500 to-teal-500',
        tag: 'Access Guard',
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
        ),
    },
    {
        title: 'Flexible Subscriptions & Gateways',
        description:
            'Control allowed services, max active services, and concurrent sessions per tier with automated (Stripe, PayPal) or manual (Bank, Wise, Payoneer) billing.',
        gradient: 'from-amber-500 to-orange-500',
        tag: 'Monetization',
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
        ),
    },
    {
        title: 'Omnichannel Alerts & Marketing CRM',
        description:
            'Send automated welcome, receipt, expiry, and device-reset alerts via SMTP, BipSMS, or Meta WhatsApp API, backed by built-in contact lists & campaigns.',
        gradient: 'from-pink-500 to-rose-500',
        tag: 'Automation',
        icon: (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
        ),
    },
];

const WORKFLOW_STEPS = [
    {
        step: '01',
        title: 'Create Account & Pick a Plan',
        description:
            'Sign up in seconds and unlock curated service pools tailored to your team or personal subscription limits.',
    },
    {
        step: '02',
        title: 'Install & Pair MASM Extension',
        description:
            'Download the official Chrome extension straight from your dashboard and sign in once with device protection.',
    },
    {
        step: '03',
        title: 'Launch Any Tool in One Click',
        description:
            'Select a service from your dashboard. MASM allocates an open slot, injects encrypted cookies, and keeps your session alive.',
    },
];

const TESTIMONIALS = [
    {
        name: 'Tariq Mahmood',
        role: 'Founder, PixelPulse Agency',
        initials: 'TM',
        gradient: 'from-indigo-500 to-cyan-500',
        quote:
            'Before MASM, sharing SEO and design tools with 14 contractors meant constant password resets and leaked logins. Now everyone connects in one click and never sees a credential.',
    },
    {
        name: 'Nadia Rahman',
        role: 'Head of Operations, ScaleStack',
        initials: 'NR',
        gradient: 'from-violet-500 to-pink-500',
        quote:
            'The live slot concurrency and device-lock controls paid for themselves in week one. We cut duplicate SaaS seats by 62% while keeping complete audit visibility.',
    },
    {
        name: 'Daniel Brooks',
        role: 'Growth Lead, CraftLab Media',
        initials: 'DB',
        gradient: 'from-emerald-500 to-teal-500',
        quote:
            'Onboarding new subscribers is effortless—Stripe activation, extension download, and automated WhatsApp/email expiry alerts all run straight out of one dashboard.',
    },
];

const HERO_SLOGANS = [
    {
        lead: 'Share Premium Accounts.',
        highlight: 'Zero Passwords Exposed',
    },
    {
        lead: 'One-Click Browser Access.',
        highlight: 'AES-256 Encrypted',
    },
    {
        lead: 'Control Every Team Seat.',
        highlight: 'Scale Without Limits',
    },
];

export default function Welcome({
    auth,
    services = [],
    plans = [],
    metrics,
}: PageProps<{
    canLogin: boolean;
    canRegister: boolean;
    services?: LandingService[];
    plans?: LandingPlan[];
    metrics?: LandingMetrics;
}>) {
    const { props } = usePage();
    const globalSettings = (props as any).global_settings || {};
    const appName = globalSettings.app_name || 'MASM';

    const [theme, setTheme] = useState<'dark' | 'light'>('dark');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [selectedDemoIdx, setSelectedDemoIdx] = useState(0);
    const [activeSlide, setActiveSlide] = useState(0);
    const [isSliderPaused, setIsSliderPaused] = useState(false);
    const [sloganIdx, setSloganIdx] = useState(0);
    const [typedCount, setTypedCount] = useState(0);
    const [isDeletingSlogan, setIsDeletingSlogan] = useState(false);
    const [contactSubmitted, setContactSubmitted] = useState(false);
    const [newsletterSubmitted, setNewsletterSubmitted] = useState(false);

    const contactForm = useForm({
        name: '',
        email: '',
        subject: '',
        message: '',
    });

    const newsletterForm = useForm({
        email: '',
    });

    useEffect(() => {
        const savedTheme = (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
        setTheme(savedTheme);
        document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    }, []);

    const totalSlides = 4;

    useEffect(() => {
        if (isSliderPaused) return;
        const timer = setInterval(() => {
            setActiveSlide((prev) => (prev + 1) % totalSlides);
        }, 4500);
        return () => clearInterval(timer);
    }, [isSliderPaused]);

    useEffect(() => {
        const current = HERO_SLOGANS[sloganIdx];
        const fullText = `${current.lead} ${current.highlight}`;
        let delay = isDeletingSlogan ? 28 : 52;

        if (!isDeletingSlogan && typedCount === fullText.length) {
            delay = 2200;
        } else if (isDeletingSlogan && typedCount === 0) {
            delay = 320;
        }

        const timer = setTimeout(() => {
            if (!isDeletingSlogan) {
                if (typedCount < fullText.length) {
                    setTypedCount((c) => c + 1);
                } else {
                    setIsDeletingSlogan(true);
                }
            } else {
                if (typedCount > 0) {
                    setTypedCount((c) => c - 1);
                } else {
                    setIsDeletingSlogan(false);
                    setSloganIdx((idx) => (idx + 1) % HERO_SLOGANS.length);
                }
            }
        }, delay);

        return () => clearTimeout(timer);
    }, [sloganIdx, typedCount, isDeletingSlogan]);

    const currentSlogan = HERO_SLOGANS[sloganIdx];
    const currentFullText = `${currentSlogan.lead} ${currentSlogan.highlight}`;
    const leadBoundary = currentSlogan.lead.length + 1;
    const typedLead = currentFullText.slice(0, Math.min(typedCount, leadBoundary));
    const typedHighlight = typedCount > leadBoundary ? currentFullText.slice(leadBoundary, typedCount) : '';

    const toggleTheme = () => {
        const nextTheme = theme === 'dark' ? 'light' : 'dark';
        setTheme(nextTheme);
        localStorage.setItem('theme', nextTheme);
        document.documentElement.classList.toggle('dark', nextTheme === 'dark');
    };

    const handleContactSubmit: FormEventHandler = (e) => {
        e.preventDefault();
        contactForm.post(route('landing.contact'), {
            preserveScroll: true,
            onSuccess: () => {
                contactForm.reset();
                setContactSubmitted(true);
                toast.success('Message sent! Our team will get back to you soon.');
            },
            onError: () => {
                toast.error('Please check the highlighted fields and try again.');
            },
        });
    };

    const handleNewsletterSubmit: FormEventHandler = (e) => {
        e.preventDefault();
        newsletterForm.post(route('landing.newsletter'), {
            preserveScroll: true,
            onSuccess: () => {
                newsletterForm.reset();
                setNewsletterSubmitted(true);
                toast.success('Subscribed to MASM updates!');
            },
            onError: () => {
                toast.error('Please enter a valid email address.');
            },
        });
    };

    const displayPlans = plans.length > 0 ? plans : DEFAULT_PLANS;
    const demoServices =
        services.length > 0
            ? services.slice(0, 4).map((s, idx) => ({
                  id: s.id,
                  name: s.name,
                  category: s.category || 'Cloud Service',
                  color: s.color || ['#6366F1', '#8B5CF6', '#06B6D4', '#10B981'][idx % 4],
                  slots: 'Live Slots',
                  status: 'Encrypted',
              }))
            : DEFAULT_SHOWCASE_SERVICES;

    const activeDemoService = demoServices[selectedDemoIdx] || demoServices[0];

    const navLinks = [
        { label: 'Features', href: '#features' },
        { label: 'How It Works', href: '#workflow' },
        { label: 'Plans', href: '#plans' },
        { label: 'Testimonials', href: '#testimonials' },
        { label: 'Contact', href: '#contact' },
    ];

    return (
        <>
            <Head title={`${appName} — Multi-Account Sharing & Management`} />

            <div
                id="top"
                className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#050816] dark:text-slate-100 transition-colors duration-300 selection:bg-indigo-600 selection:text-white overflow-x-hidden"
            >
                {/* Ambient Mesh Background */}
                <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
                    <div className="absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full bg-indigo-500/20 dark:bg-indigo-600/20 blur-[130px]" />
                    <div className="absolute top-1/4 -right-40 w-[560px] h-[560px] rounded-full bg-violet-500/15 dark:bg-violet-600/20 blur-[140px]" />
                    <div className="absolute bottom-0 left-1/3 w-[480px] h-[480px] rounded-full bg-cyan-400/15 dark:bg-cyan-500/15 blur-[140px]" />
                </div>

                {/* Sticky Header / Navbar */}
                <header className="sticky top-0 z-50 border-b border-slate-200/70 dark:border-white/10 bg-white/80 dark:bg-[#050816]/80 backdrop-blur-xl">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[74px] flex items-center justify-between gap-4">
                        <a href="#top" className="flex items-center group focus:outline-none">
                            <BrandLogo
                                appName={appName}
                                customLogo={globalSettings.app_logo}
                                className="w-9 h-9 transition-transform duration-300 group-hover:scale-105"
                                wordmarkClassName="text-xl sm:text-2xl font-extrabold tracking-tight"
                            />
                        </a>

                        {/* Desktop Navigation */}
                        <nav className="hidden lg:flex items-center gap-7">
                            {navLinks.map((item) => (
                                <a
                                    key={item.href}
                                    href={item.href}
                                    className="text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-cyan-300 transition-colors"
                                >
                                    {item.label}
                                </a>
                            ))}
                        </nav>

                        {/* Right Controls */}
                        <div className="flex items-center gap-2.5 sm:gap-3">
                            <button
                                type="button"
                                onClick={toggleTheme}
                                aria-label="Toggle color theme"
                                className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:border-indigo-400/60 hover:text-indigo-600 dark:hover:text-cyan-300 transition-all"
                            >
                                {theme === 'dark' ? (
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                                    </svg>
                                ) : (
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                                    </svg>
                                )}
                            </button>

                            <div className="hidden sm:flex items-center gap-2.5">
                                {auth.user ? (
                                    <Link
                                        href={route('dashboard')}
                                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 hover:from-indigo-500 hover:via-violet-500 hover:to-cyan-400 text-white text-sm font-bold shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all"
                                    >
                                        Dashboard
                                    </Link>
                                ) : (
                                    <>
                                        <Link
                                            href={route('login')}
                                            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors"
                                        >
                                            Login
                                        </Link>
                                        <Link
                                            href={route('register')}
                                            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 hover:from-indigo-500 hover:via-violet-500 hover:to-cyan-400 text-white text-sm font-bold shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all"
                                        >
                                            Get Started
                                        </Link>
                                    </>
                                )}
                            </div>

                            {/* Mobile Hamburger */}
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                aria-label="Toggle navigation menu"
                                className="lg:hidden p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5 text-slate-700 dark:text-slate-200"
                            >
                                {mobileMenuOpen ? (
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                ) : (
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Mobile Drawer */}
                    {mobileMenuOpen && (
                        <div className="lg:hidden border-t border-slate-200/70 dark:border-white/10 bg-white/95 dark:bg-[#080d21]/95 backdrop-blur-xl px-4 py-4 space-y-2 max-h-[calc(100vh-74px)] overflow-y-auto">
                            {navLinks.map((item) => (
                                <a
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-white/10"
                                >
                                    {item.label}
                                </a>
                            ))}
                            <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-col gap-2">
                                {auth.user ? (
                                    <Link
                                        href={route('dashboard')}
                                        className="w-full text-center px-4 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 text-white text-sm font-bold shadow-lg shadow-indigo-500/25"
                                    >
                                        Go to Dashboard
                                    </Link>
                                ) : (
                                    <>
                                        <Link
                                            href={route('login')}
                                            className="w-full text-center px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 text-sm font-semibold text-slate-800 dark:text-white"
                                        >
                                            Login
                                        </Link>
                                        <Link
                                            href={route('register')}
                                            className="w-full text-center px-4 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 text-white text-sm font-bold shadow-lg shadow-indigo-500/25"
                                        >
                                            Get Started
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </header>

                <main className="relative z-10">
                    {/* Hero Section */}
                    <section className="relative pt-4 pb-12 sm:pt-8 sm:pb-20">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="grid lg:grid-cols-12 gap-8 sm:gap-10 items-center">
                                {/* Left Hero Copy */}
                                <div className="lg:col-span-6 min-w-0 space-y-5 sm:space-y-7 text-center lg:text-left">
                                    <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-cyan-300 text-[11px] sm:text-xs font-bold tracking-wide max-w-full">
                                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                                        <span className="truncate">MASM Extension v{metrics?.extension_version || '1.1.0'} • Zero-Password Access</span>
                                    </div>

                                    <h1
                                        aria-label={currentFullText}
                                        className="min-h-[112px] sm:min-h-[160px] xl:min-h-[200px] text-3xl sm:text-5xl xl:text-6xl font-extrabold tracking-tight leading-[1.1] text-slate-900 dark:text-white"
                                    >
                                        <span>{typedLead}</span>
                                        <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 bg-clip-text text-transparent">
                                            {typedHighlight}
                                        </span>
                                        <span
                                            aria-hidden="true"
                                            className="inline-block w-[3px] h-[0.9em] ml-1 align-middle rounded-full bg-gradient-to-b from-indigo-500 to-cyan-400 animate-pulse"
                                        />
                                    </h1>

                                    <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                                        {appName} is a centralized Multi-Account Sharing &amp; Management platform. Deliver
                                        1-click browser access using AES-256 encrypted session cookies, live slot limits,
                                        device locking, and subscription automation—all from one sleek command center.
                                    </p>

                                    <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-1">
                                        {auth.user ? (
                                            <>
                                                <Link
                                                    href={route('dashboard')}
                                                    className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 hover:from-indigo-500 hover:via-violet-500 hover:to-cyan-400 text-white font-bold text-sm sm:text-base shadow-xl shadow-indigo-500/30 hover:shadow-indigo-500/45 hover:-translate-y-0.5 transition-all text-center"
                                                >
                                                    Open Dashboard →
                                                </Link>
                                                <a
                                                    href="#features"
                                                    className="w-full sm:w-auto px-7 py-3.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white/80 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 text-slate-800 dark:text-white font-semibold text-sm sm:text-base transition-all text-center"
                                                >
                                                    Explore Features
                                                </a>
                                            </>
                                        ) : (
                                            <>
                                                <Link
                                                    href={route('register')}
                                                    className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 hover:from-indigo-500 hover:via-violet-500 hover:to-cyan-400 text-white font-bold text-sm sm:text-base shadow-xl shadow-indigo-500/30 hover:shadow-indigo-500/45 hover:-translate-y-0.5 transition-all text-center"
                                                >
                                                    Get Started Free →
                                                </Link>
                                                <Link
                                                    href={route('login')}
                                                    className="w-full sm:w-auto px-7 py-3.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white/80 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 text-slate-800 dark:text-white font-semibold text-sm sm:text-base transition-all text-center"
                                                >
                                                    Sign In to Account
                                                </Link>
                                            </>
                                        )}
                                    </div>

                                    {/* Trust Stats Row */}
                                    <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-2 sm:pt-4 max-w-lg mx-auto lg:mx-0">
                                        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-md p-2.5 sm:p-3.5">
                                            <div className="text-base sm:text-2xl font-extrabold bg-gradient-to-r from-indigo-500 to-cyan-400 bg-clip-text text-transparent">
                                                AES-256
                                            </div>
                                            <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-tight">
                                                Cookie Encryption
                                            </div>
                                        </div>
                                        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-md p-2.5 sm:p-3.5">
                                            <div className="text-base sm:text-2xl font-extrabold bg-gradient-to-r from-violet-500 to-fuchsia-400 bg-clip-text text-transparent">
                                                {metrics && metrics.services_count > 0 ? `${metrics.services_count}+` : '1-Click'}
                                            </div>
                                            <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-tight">
                                                {metrics && metrics.services_count > 0 ? 'Active Services' : 'Tab Injection'}
                                            </div>
                                        </div>
                                        <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] backdrop-blur-md p-2.5 sm:p-3.5">
                                            <div className="text-base sm:text-2xl font-extrabold bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">
                                                120s
                                            </div>
                                            <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-tight">
                                                Live Slot Pulse
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Right Hero Interactive Feature Slide System */}
                                <div className="lg:col-span-6 min-w-0">
                                    <div
                                        onMouseEnter={() => setIsSliderPaused(true)}
                                        onMouseLeave={() => setIsSliderPaused(false)}
                                        className="relative rounded-3xl p-[1px] bg-gradient-to-br from-indigo-500/60 via-violet-500/40 to-cyan-400/60 shadow-2xl shadow-indigo-500/20"
                                    >
                                        <div className="rounded-[23px] bg-white/95 dark:bg-[#0B1124]/95 backdrop-blur-xl p-4 sm:p-7">
                                            {/* Window Header */}
                                            <div className="flex items-center justify-between gap-2 pb-3.5 sm:pb-4 mb-4 sm:mb-5 border-b border-slate-200 dark:border-white/10">
                                                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                                                    <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-rose-500/80 shrink-0" />
                                                    <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-400/80 shrink-0" />
                                                    <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-400/80 shrink-0" />
                                                    <span className="ml-1.5 sm:ml-2 text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                                                        {[
                                                            'MASM Workspace Console',
                                                            'Slot & Pulse Concurrency',
                                                            'Device Lock & AES-256 Vault',
                                                            'Plans & Omnichannel Alerts',
                                                        ][activeSlide]}
                                                    </span>
                                                </div>
                                                <span className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-[10px] sm:text-[11px] font-bold shrink-0">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                                                    {[
                                                        'Extension Ready',
                                                        '120s Pulse Active',
                                                        'Vault Locked',
                                                        'Auto Sync On',
                                                    ][activeSlide]}
                                                </span>
                                            </div>

                                            {/* Sliding Viewport */}
                                            <div className="overflow-hidden">
                                                <div
                                                    className="flex transition-transform duration-500 ease-out"
                                                    style={{ transform: `translateX(-${activeSlide * 100}%)` }}
                                                >
                                                    {/* Slide 1: 1-Click Encrypted Workspace Console */}
                                                    <div className="w-full shrink-0">
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                                                            {demoServices.map((svc, idx) => {
                                                                const isSelected = idx === selectedDemoIdx;
                                                                return (
                                                                    <button
                                                                        key={svc.id}
                                                                        type="button"
                                                                        onClick={() => setSelectedDemoIdx(idx)}
                                                                        className={`text-left p-3.5 rounded-2xl border transition-all duration-200 ${
                                                                            isSelected
                                                                                ? 'border-indigo-500 bg-indigo-500/10 dark:bg-indigo-500/15 shadow-lg shadow-indigo-500/10'
                                                                                : 'border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] hover:border-indigo-400/40'
                                                                        }`}
                                                                    >
                                                                        <div className="flex items-center justify-between gap-2">
                                                                            <div className="flex items-center gap-2.5 min-w-0">
                                                                                <div
                                                                                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-sm shrink-0 shadow-md"
                                                                                    style={{ backgroundColor: svc.color }}
                                                                                >
                                                                                    {svc.name.charAt(0)}
                                                                                </div>
                                                                                <div className="min-w-0">
                                                                                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                                                                        {svc.name}
                                                                                    </div>
                                                                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                                                                        {svc.category}
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 shrink-0">
                                                                                {svc.slots}
                                                                            </span>
                                                                        </div>
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>

                                                        <div className="rounded-2xl bg-gradient-to-r from-indigo-600/10 via-violet-600/10 to-cyan-500/10 border border-indigo-500/25 p-3.5 sm:p-5">
                                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                                                                <div>
                                                                    <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
                                                                        Active Encrypted Tunnel
                                                                    </div>
                                                                    <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-0.5">
                                                                        {activeDemoService.name} — Cookie Session Ready
                                                                    </div>
                                                                </div>
                                                                <Link
                                                                    href={auth.user ? route('dashboard') : route('register')}
                                                                    className="w-full sm:w-auto text-center px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-xs font-bold shadow-md hover:opacity-95 transition-opacity shrink-0"
                                                                >
                                                                    {auth.user ? 'Launch Now' : 'Try 1-Click Connect'}
                                                                </Link>
                                                            </div>

                                                            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 text-center pt-2 border-t border-indigo-500/15">
                                                                <div className="rounded-xl bg-white/70 dark:bg-black/25 p-1.5 sm:p-2">
                                                                    <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">Credentials</div>
                                                                    <div className="text-[11px] sm:text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                                                                        Hidden
                                                                    </div>
                                                                </div>
                                                                <div className="rounded-xl bg-white/70 dark:bg-black/25 p-1.5 sm:p-2">
                                                                    <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">Device Guard</div>
                                                                    <div className="text-[11px] sm:text-xs font-bold text-indigo-600 dark:text-indigo-300 mt-0.5">
                                                                        Verified
                                                                    </div>
                                                                </div>
                                                                <div className="rounded-xl bg-white/70 dark:bg-black/25 p-1.5 sm:p-2">
                                                                    <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">Pulse Sync</div>
                                                                    <div className="text-[11px] sm:text-xs font-bold text-cyan-600 dark:text-cyan-300 mt-0.5">
                                                                        Active
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Slide 2: Smart Slot & Pulse Concurrency */}
                                                    <div className="w-full shrink-0 space-y-3.5">
                                                        {[
                                                            { name: 'ChatGPT Pro Pool #1', used: 2, max: 10, pct: 20, bar: 'from-emerald-500 to-cyan-400' },
                                                            { name: 'Canva Teams Workspace', used: 3, max: 8, pct: 38, bar: 'from-indigo-500 to-violet-500' },
                                                            { name: 'SEMrush Guru Shared', used: 2, max: 6, pct: 33, bar: 'from-amber-500 to-orange-500' },
                                                        ].map((pool) => (
                                                            <div
                                                                key={pool.name}
                                                                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] p-3.5"
                                                            >
                                                                <div className="flex items-center justify-between text-xs font-bold mb-2">
                                                                    <span className="text-slate-900 dark:text-white">{pool.name}</span>
                                                                    <span className="text-emerald-600 dark:text-emerald-400">
                                                                        {pool.max - pool.used} / {pool.max} slots free
                                                                    </span>
                                                                </div>
                                                                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                                                                    <div
                                                                        className={`h-full rounded-full bg-gradient-to-r ${pool.bar}`}
                                                                        style={{ width: `${pool.pct}%` }}
                                                                    />
                                                                </div>
                                                            </div>
                                                        ))}

                                                        <div className="rounded-2xl bg-gradient-to-r from-cyan-500/10 via-indigo-500/10 to-violet-500/10 border border-cyan-500/25 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                                                            <div>
                                                                <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-300">
                                                                    Row-Locked Allocation
                                                                </div>
                                                                <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                                                                    Idle browser tabs release slots automatically every 120s
                                                                </div>
                                                            </div>
                                                            <span className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 text-xs font-bold shrink-0">
                                                                0 Overbookings
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Slide 3: Device Lock & AES-256 Cookie Vault */}
                                                    <div className="w-full shrink-0 space-y-3.5">
                                                        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] p-4">
                                                            <div className="flex items-center justify-between gap-3 mb-3">
                                                                <div>
                                                                    <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                                                                        Bound Device Fingerprint
                                                                    </div>
                                                                    <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                                                                        Windows — Chrome • Device Lock Enabled
                                                                    </div>
                                                                </div>
                                                                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">
                                                                    Verified
                                                                </span>
                                                            </div>
                                                            <div className="grid grid-cols-2 gap-2.5 text-xs">
                                                                <div className="rounded-xl bg-white dark:bg-black/25 border border-slate-200/80 dark:border-white/10 p-2.5">
                                                                    <div className="text-slate-500 dark:text-slate-400">Cookie Storage</div>
                                                                    <div className="font-bold text-slate-900 dark:text-white mt-0.5">AES-256 Encrypted</div>
                                                                </div>
                                                                <div className="rounded-xl bg-white dark:bg-black/25 border border-slate-200/80 dark:border-white/10 p-2.5">
                                                                    <div className="text-slate-500 dark:text-slate-400">Domain Scoping</div>
                                                                    <div className="font-bold text-slate-900 dark:text-white mt-0.5">Strict Origin Guard</div>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-cyan-500/10 border border-emerald-500/25 p-4">
                                                            <div className="flex items-center justify-between gap-3 mb-2">
                                                                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                                                    Zero-Exposure Policy
                                                                </span>
                                                                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                                                                    Auto-Wipe on Exit
                                                                </span>
                                                            </div>
                                                            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                                                                Revoke any member session or clear a bound device in one click. Cookies are swept automatically when tabs close.
                                                            </p>
                                                        </div>
                                                    </div>

                                                    {/* Slide 4: Subscriptions & Omnichannel Alerts */}
                                                    <div className="w-full shrink-0 space-y-3.5">
                                                        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] p-4">
                                                            <div className="flex items-center justify-between gap-2 mb-3">
                                                                <div>
                                                                    <div className="text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-300">
                                                                        Active Tier Quota
                                                                    </div>
                                                                    <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                                                                        Growth Team • 15 Services / 10 Sessions
                                                                    </div>
                                                                </div>
                                                                <span className="px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[11px] font-bold">
                                                                    Active
                                                                </span>
                                                            </div>
                                                            <div className="flex flex-wrap gap-2">
                                                                {['Stripe', 'PayPal', 'Wise', 'Payoneer', 'Bank Transfer'].map((gw) => (
                                                                    <span
                                                                        key={gw}
                                                                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                                                                    >
                                                                        {gw}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        <div className="rounded-2xl bg-gradient-to-r from-violet-500/10 via-pink-500/10 to-rose-500/10 border border-violet-500/25 p-4">
                                                            <div className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-pink-300 mb-2">
                                                                Automated Alerts &amp; Marketing CRM
                                                            </div>
                                                            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center">
                                                                <div className="rounded-xl bg-white/80 dark:bg-black/25 p-1.5 sm:p-2">
                                                                    <div className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-white">SMTP</div>
                                                                    <div className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400">Receipts &amp; OTP</div>
                                                                </div>
                                                                <div className="rounded-xl bg-white/80 dark:bg-black/25 p-1.5 sm:p-2">
                                                                    <div className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-white">BipSMS</div>
                                                                    <div className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400">Expiry Alerts</div>
                                                                </div>
                                                                <div className="rounded-xl bg-white/80 dark:bg-black/25 p-1.5 sm:p-2">
                                                                    <div className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-white">WhatsApp</div>
                                                                    <div className="text-[9px] sm:text-[10px] text-slate-500 dark:text-slate-400">Meta Cloud API</div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Slide Controls Footer */}
                                            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-white/10 grid grid-cols-3 items-center">
                                                <div className="flex items-center gap-2 justify-self-start">
                                                    {[0, 1, 2, 3].map((idx) => (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            onClick={() => setActiveSlide(idx)}
                                                            aria-label={`Show feature slide ${idx + 1}`}
                                                            className={`h-2 rounded-full transition-all duration-300 ${
                                                                activeSlide === idx
                                                                    ? 'w-7 bg-gradient-to-r from-indigo-500 to-cyan-400'
                                                                    : 'w-2 bg-slate-300 dark:bg-white/20 hover:bg-indigo-400/60'
                                                            }`}
                                                        />
                                                    ))}
                                                </div>

                                                <div className="justify-self-center text-xs font-bold tracking-wider text-slate-500 dark:text-slate-400">
                                                    0{activeSlide + 1} / 04
                                                </div>

                                                <div />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Supported Ecosystem Strip */}
                    <section className="border-t border-slate-200/70 dark:border-white/5 bg-white/60 dark:bg-white/[0.02] backdrop-blur-md py-6 sm:py-8">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400 shrink-0 text-center md:text-left">
                                    Works Seamlessly Across Tools
                                </p>
                                <div className="flex flex-wrap items-center justify-center md:justify-end gap-2.5 sm:gap-3">
                                    {(services.length > 0
                                        ? services.slice(0, 6).map((s) => ({
                                              name: s.name,
                                              color: s.color || '#6366F1',
                                          }))
                                        : [
                                              { name: 'ChatGPT Pro', color: '#10A37F' },
                                              { name: 'Canva Teams', color: '#7D2AE8' },
                                              { name: 'SEMrush Guru', color: '#FF642D' },
                                              { name: 'Adobe Cloud', color: '#EC1C24' },
                                              { name: 'Netflix 4K', color: '#E50914' },
                                              { name: 'Spotify Duo', color: '#1DB954' },
                                          ]
                                    ).map((item) => (
                                        <span
                                            key={item.name}
                                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/70 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-sm"
                                        >
                                            <span
                                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                                style={{ backgroundColor: item.color }}
                                            />
                                            {item.name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Features Section */}
                    <section id="features" className="py-14 sm:py-24 border-t border-slate-200/70 dark:border-white/5">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="text-center max-w-3xl mx-auto mb-14">
                                <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-indigo-500/10 text-indigo-600 dark:text-cyan-300 border border-indigo-500/20 mb-4">
                                    Core Capabilities
                                </span>
                                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                                    Everything You Need to{' '}
                                    <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 bg-clip-text text-transparent">
                                        Share &amp; Govern Access
                                    </span>
                                </h2>
                                <p className="mt-4 text-slate-600 dark:text-slate-400 text-base sm:text-lg">
                                    Engineered for agencies, SaaS resellers, and distributed teams who demand security,
                                    slot discipline, and effortless user onboarding.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {FEATURES.map((feat) => (
                                    <div
                                        key={feat.title}
                                        className="group relative rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl p-7 hover:-translate-y-1 hover:border-indigo-500/40 dark:hover:border-cyan-400/40 shadow-sm hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-300"
                                    >
                                        <div className="flex items-center justify-between mb-5">
                                            <div
                                                className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${feat.gradient} flex items-center justify-center text-white shadow-lg`}
                                            >
                                                {feat.icon}
                                            </div>
                                            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300">
                                                {feat.tag}
                                            </span>
                                        </div>
                                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2.5">
                                            {feat.title}
                                        </h3>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                            {feat.description}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* How It Works Section */}
                    <section
                        id="workflow"
                        className="py-14 sm:py-24 bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 dark:from-indigo-950/20 dark:via-[#080d20] dark:to-[#050816] border-t border-slate-200/70 dark:border-white/5"
                    >
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="text-center max-w-2xl mx-auto mb-14">
                                <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20 mb-4">
                                    Simple 3-Step Flow
                                </span>
                                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                                    From Sign-Up to Live Session in Under 60 Seconds
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {WORKFLOW_STEPS.map((item) => (
                                    <div
                                        key={item.step}
                                        className="relative rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/70 backdrop-blur-xl p-7"
                                    >
                                        <div className="text-4xl font-black bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 bg-clip-text text-transparent mb-4">
                                            {item.step}
                                        </div>
                                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                                            {item.title}
                                        </h3>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                            {item.description}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Plans Section */}
                    <section id="plans" className="py-14 sm:py-24 border-t border-slate-200/70 dark:border-white/5">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="text-center max-w-2xl mx-auto mb-14">
                                <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20 mb-4">
                                    Flexible Plans
                                </span>
                                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                                    Scalable Access Tiers for Every Team
                                </h2>
                                <p className="mt-3 text-slate-600 dark:text-slate-400">
                                    Start instantly with transparent service limits, concurrent session quotas, and zero hidden fees.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-7 items-stretch">
                                {displayPlans.map((plan, idx) => {
                                    const featured = idx === 1 || (displayPlans.length === 1 && idx === 0);
                                    return (
                                        <div
                                            key={plan.id}
                                            className={`relative rounded-3xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 ${
                                                featured
                                                    ? 'mt-3 md:mt-0 bg-gradient-to-b from-indigo-600/15 via-violet-600/10 to-cyan-500/10 border-2 border-indigo-500/60 shadow-2xl shadow-indigo-500/20 md:-translate-y-2'
                                                    : 'bg-white/85 dark:bg-slate-900/65 border border-slate-200/80 dark:border-white/10 shadow-sm'
                                            }`}
                                        >
                                            {featured && (
                                                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-[11px] font-bold uppercase tracking-wider shadow-lg">
                                                    Most Popular
                                                </span>
                                            )}

                                            <div>
                                                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                                                    {plan.name}
                                                </h3>
                                                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 min-h-[40px]">
                                                    {plan.description || 'Full encrypted access via MASM extension.'}
                                                </p>

                                                <div className="mt-6 pb-6 border-b border-slate-200 dark:border-white/10 flex items-baseline gap-1.5">
                                                    <span className="text-4xl font-extrabold text-slate-900 dark:text-white">
                                                        ${Number(plan.price).toFixed(2).replace(/\.00$/, '')}
                                                    </span>
                                                    <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                                                        / month
                                                    </span>
                                                </div>

                                                <ul className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                                                    <li className="flex items-center gap-2.5">
                                                        <span className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center text-xs font-bold">
                                                            ✓
                                                        </span>
                                                        Up to <strong>{plan.max_services}</strong> active services
                                                    </li>
                                                    <li className="flex items-center gap-2.5">
                                                        <span className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center text-xs font-bold">
                                                            ✓
                                                        </span>
                                                        Up to <strong>{plan.max_sessions}</strong> concurrent sessions
                                                    </li>
                                                    <li className="flex items-center gap-2.5">
                                                        <span className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center text-xs font-bold">
                                                            ✓
                                                        </span>
                                                        1-Click Chrome Extension &amp; Device Lock
                                                    </li>
                                                </ul>
                                            </div>

                                            <Link
                                                href={auth.user ? route('user.subscriptions') : route('register')}
                                                className={`mt-8 w-full py-3 rounded-xl text-center text-sm font-bold transition-all ${
                                                    featured
                                                        ? 'bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white shadow-lg shadow-indigo-500/25'
                                                        : 'bg-slate-900 dark:bg-white/10 hover:bg-indigo-600 dark:hover:bg-indigo-600 text-white'
                                                }`}
                                            >
                                                {auth.user ? 'Choose Plan' : 'Get Started'}
                                            </Link>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>

                    {/* Testimonials Section */}
                    <section
                        id="testimonials"
                        className="py-14 sm:py-24 bg-gradient-to-b from-slate-100/70 to-white dark:from-slate-900/40 dark:to-[#050816] border-t border-slate-200/70 dark:border-white/5"
                    >
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="text-center max-w-2xl mx-auto mb-14">
                                <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 mb-4">
                                    Trusted by Teams
                                </span>
                                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                                    Loved by Agencies, Creators &amp; Operators
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {TESTIMONIALS.map((item) => (
                                    <div
                                        key={item.name}
                                        className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/70 backdrop-blur-xl p-7 flex flex-col justify-between shadow-sm"
                                    >
                                        <div>
                                            <div className="flex items-center gap-1 text-amber-400 mb-4 text-sm">
                                                {'★★★★★'}
                                            </div>
                                            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                                “{item.quote}”
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-3 mt-6 pt-5 border-t border-slate-200 dark:border-white/10">
                                            <div
                                                className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center text-white font-bold text-sm shadow-md`}
                                            >
                                                {item.initials}
                                            </div>
                                            <div>
                                                <div className="text-sm font-bold text-slate-900 dark:text-white">
                                                    {item.name}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                    {item.role}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Contact Section */}
                    <section id="contact" className="py-14 sm:py-24 border-t border-slate-200/70 dark:border-white/5">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="grid lg:grid-cols-12 gap-8 sm:gap-10 items-start">
                                <div className="lg:col-span-5 min-w-0 space-y-6">
                                    <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-indigo-500/10 text-indigo-600 dark:text-cyan-300 border border-indigo-500/20">
                                        Get in Touch
                                    </span>
                                    <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                                        Questions About Team Plans or Setup?
                                    </h2>
                                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                                        Reach out for custom agency seat pools, Chrome extension onboarding, or payment
                                        gateway integration help.
                                    </p>

                                    <div className="space-y-4 pt-2">
                                        <div className="flex items-start gap-3.5 p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-white/[0.03]">
                                            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-cyan-300 flex items-center justify-center shrink-0">
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                </svg>
                                            </div>
                                            <div>
                                                <div className="text-sm font-bold text-slate-900 dark:text-white">Direct Support</div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                    support@masm.app • Typical reply under 4 hours
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3.5 p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-white/[0.03]">
                                            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                            </div>
                                            <div>
                                                <div className="text-sm font-bold text-slate-900 dark:text-white">Enterprise Onboarding</div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                    Custom service pools, WhatsApp/SMS notifications &amp; SLA
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="lg:col-span-7 min-w-0">
                                    <form
                                        onSubmit={handleContactSubmit}
                                        className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/70 backdrop-blur-xl p-5 sm:p-8 shadow-xl shadow-indigo-500/5 space-y-5"
                                    >
                                        {contactSubmitted && (
                                            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                                                Thank you! Your inquiry has been logged and our team will respond shortly.
                                            </div>
                                        )}

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                            <div>
                                                <label htmlFor="contact-name" className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                                    Full Name
                                                </label>
                                                <input
                                                    id="contact-name"
                                                    type="text"
                                                    required
                                                    value={contactForm.data.name}
                                                    onChange={(e) => contactForm.setData('name', e.target.value)}
                                                    placeholder="Alex Morgan"
                                                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                                                />
                                                <InputError message={contactForm.errors.name} className="mt-1.5" />
                                            </div>

                                            <div>
                                                <label htmlFor="contact-email" className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                                    Email Address
                                                </label>
                                                <input
                                                    id="contact-email"
                                                    type="email"
                                                    required
                                                    value={contactForm.data.email}
                                                    onChange={(e) => contactForm.setData('email', e.target.value)}
                                                    placeholder="alex@company.com"
                                                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                                                />
                                                <InputError message={contactForm.errors.email} className="mt-1.5" />
                                            </div>
                                        </div>

                                        <div>
                                            <label htmlFor="contact-subject" className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                                Subject
                                            </label>
                                            <input
                                                id="contact-subject"
                                                type="text"
                                                value={contactForm.data.subject}
                                                onChange={(e) => contactForm.setData('subject', e.target.value)}
                                                placeholder="Team subscription / Custom setup"
                                                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                                            />
                                            <InputError message={contactForm.errors.subject} className="mt-1.5" />
                                        </div>

                                        <div>
                                            <label htmlFor="contact-message" className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                                Message
                                            </label>
                                            <textarea
                                                id="contact-message"
                                                rows={4}
                                                required
                                                value={contactForm.data.message}
                                                onChange={(e) => contactForm.setData('message', e.target.value)}
                                                placeholder="Tell us about the tools and team size you want to manage..."
                                                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                                            />
                                            <InputError message={contactForm.errors.message} className="mt-1.5" />
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={contactForm.processing}
                                            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50"
                                        >
                                            {contactForm.processing ? 'Sending Message...' : 'Send Message'}
                                        </button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Newsletter Section */}
                    <section className="pb-14 sm:pb-24">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 p-6 sm:p-12 shadow-2xl shadow-indigo-500/25">
                                <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
                                <div className="relative grid lg:grid-cols-12 gap-6 sm:gap-8 items-center">
                                    <div className="lg:col-span-7 min-w-0 text-white">
                                        <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-bold uppercase tracking-wider mb-3">
                                            Newsletter
                                        </span>
                                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                                            Get {appName} Extension Updates &amp; New Service Drops
                                        </h2>
                                        <p className="mt-2 text-indigo-100 text-sm sm:text-base max-w-xl">
                                            Join product release alerts, security advisories, and newly added shared account
                                            integrations. No spam, unsubscribe anytime.
                                        </p>
                                    </div>

                                    <div className="lg:col-span-5 min-w-0">
                                        <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-3">
                                            <div className="flex-1">
                                                <input
                                                    type="email"
                                                    required
                                                    value={newsletterForm.data.email}
                                                    onChange={(e) => newsletterForm.setData('email', e.target.value)}
                                                    placeholder="Enter your email address"
                                                    aria-label="Newsletter email address"
                                                    className="w-full px-4 py-3.5 rounded-xl bg-white/95 text-slate-900 placeholder-slate-500 text-sm font-medium border-0 focus:outline-none focus:ring-2 focus:ring-white"
                                                />
                                                <InputError message={newsletterForm.errors.email} className="mt-1.5 text-white" />
                                            </div>
                                            <button
                                                type="submit"
                                                disabled={newsletterForm.processing}
                                                className="px-6 py-3.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white font-bold text-sm shadow-xl transition-all shrink-0 disabled:opacity-60"
                                            >
                                                {newsletterForm.processing ? 'Joining...' : 'Subscribe'}
                                            </button>
                                        </form>
                                        {newsletterSubmitted && (
                                            <p className="mt-2.5 text-xs font-semibold text-cyan-100">
                                                ✓ You are subscribed to {appName} release updates!
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </main>

                {/* Footer */}
                <footer className="relative z-10 border-t border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-[#040712]/90 backdrop-blur-xl">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-slate-200/80 dark:border-white/10">
                            <div className="col-span-2 lg:col-span-1 space-y-4">
                                <BrandLogo
                                    appName={appName}
                                    customLogo={globalSettings.app_logo}
                                    subtitle="Account Sharing Platform"
                                />
                                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                                    Secure multi-account sharing powered by encrypted session cookies, live slot control,
                                    and 1-click Chrome extension sync.
                                </p>
                            </div>

                            <div className="col-span-1">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
                                    Platform
                                </h4>
                                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                                    <li><a href="#features" className="hover:text-indigo-600 dark:hover:text-cyan-300 transition-colors">Features</a></li>
                                    <li><a href="#workflow" className="hover:text-indigo-600 dark:hover:text-cyan-300 transition-colors">How It Works</a></li>
                                    <li><a href="#plans" className="hover:text-indigo-600 dark:hover:text-cyan-300 transition-colors">Plans &amp; Quotas</a></li>
                                    <li><a href="#testimonials" className="hover:text-indigo-600 dark:hover:text-cyan-300 transition-colors">Testimonials</a></li>
                                </ul>
                            </div>

                            <div className="col-span-1">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
                                    Account
                                </h4>
                                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                                    {auth.user ? (
                                        <>
                                            <li><Link href={route('dashboard')} className="hover:text-indigo-600 dark:hover:text-cyan-300 transition-colors">Dashboard</Link></li>
                                            <li><Link href={route('user.subscriptions')} className="hover:text-indigo-600 dark:hover:text-cyan-300 transition-colors">Subscriptions</Link></li>
                                            <li><Link href={route('user.extension')} className="hover:text-indigo-600 dark:hover:text-cyan-300 transition-colors">Chrome Extension</Link></li>
                                        </>
                                    ) : (
                                        <>
                                            <li><Link href={route('login')} className="hover:text-indigo-600 dark:hover:text-cyan-300 transition-colors">Sign In</Link></li>
                                            <li><Link href={route('register')} className="hover:text-indigo-600 dark:hover:text-cyan-300 transition-colors">Create Account</Link></li>
                                            <li><Link href={route('password.request')} className="hover:text-indigo-600 dark:hover:text-cyan-300 transition-colors">Reset Password</Link></li>
                                        </>
                                    )}
                                </ul>
                            </div>

                            <div className="col-span-2 lg:col-span-1">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
                                    Connect
                                </h4>
                                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                                    <li><a href="#contact" className="hover:text-indigo-600 dark:hover:text-cyan-300 transition-colors">Contact Support</a></li>
                                    <li><span className="text-slate-500 dark:text-slate-500">support@masm.app</span></li>
                                    <li className="pt-1">
                                        <Link
                                            href={auth.user ? route('dashboard') : route('register')}
                                            className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-cyan-300 hover:underline"
                                        >
                                            {auth.user ? 'Open Workspace →' : 'Start Free Today →'}
                                        </Link>
                                    </li>
                                </ul>
                            </div>
                        </div>

                        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left text-xs text-slate-500 dark:text-slate-500">
                            <p>© {new Date().getFullYear()} {appName}. All rights reserved.</p>
                            <p>Encrypted Multi-Account Sharing &amp; Session Management</p>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
