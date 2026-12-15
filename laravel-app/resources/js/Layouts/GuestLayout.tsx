import { Link, usePage } from '@inertiajs/react';
import { PropsWithChildren } from 'react';
import BrandLogo from '@/Components/BrandLogo';

const SERVICE_LOGOS = [
    { name: 'Netflix', color: '#E50914', letter: 'N' },
    { name: 'Spotify', color: '#1DB954', letter: 'S' },
    { name: 'Amazon', color: '#FF9900', letter: 'A' },
    { name: 'Disney+', color: '#113CCF', letter: 'D' },
    { name: 'YouTube', color: '#FF0000', letter: 'Y' },
    { name: 'HBO', color: '#B535F6', letter: 'H' },
    { name: 'Apple TV', color: '#555555', letter: 'A' },
    { name: 'Hulu', color: '#1CE783', letter: 'H' },
    { name: 'Twitch', color: '#9146FF', letter: 'T' },
    { name: 'Deezer', color: '#A238FF', letter: 'D' },
    { name: 'Tidal', color: '#000000', letter: 'T' },
    { name: 'Paramount', color: '#0064FF', letter: 'P' },
];

export default function Guest({ children }: PropsWithChildren) {
    const { props } = usePage();
    const globalSettings = (props as any).global_settings || {};
    const appName = globalSettings.app_name || 'MASM';

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050816]">
            {/* Animated Background Grid of Service Logos */}
            <div className="absolute inset-0 overflow-hidden">
                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-[#060613]/80 via-[#060613]/60 to-[#060613]/90 z-[1]" />

                {/* Logo Grid */}
                <div className="absolute inset-0 grid grid-cols-4 md:grid-cols-6 gap-8 p-8 opacity-[0.12]" style={{ filter: 'blur(1px)' }}>
                    {Array.from({ length: 48 }).map((_, i) => {
                        const logo = SERVICE_LOGOS[i % SERVICE_LOGOS.length];
                        return (
                            <div
                                key={i}
                                className="flex items-center justify-center rounded-2xl aspect-square transition-all duration-[3000ms]"
                                style={{
                                    backgroundColor: logo.color + '20',
                                    animationDelay: `${(i * 0.3) % 4}s`,
                                }}
                            >
                                <div
                                    className="w-12 h-12 md:w-16 md:h-16 rounded-xl flex items-center justify-center text-white text-xl md:text-2xl font-black shadow-xl"
                                    style={{ backgroundColor: logo.color }}
                                >
                                    {logo.letter}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Floating Gradient Orbs */}
                <div className="absolute top-1/4 -left-20 w-72 h-72 bg-indigo-600/20 rounded-full blur-[100px] animate-pulse z-[1]" />
                <div className="absolute bottom-1/4 -right-20 w-72 h-72 bg-purple-600/20 rounded-full blur-[100px] animate-pulse z-[1]" style={{ animationDelay: '2s' }} />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/10 rounded-full blur-[120px] z-[1]" />
            </div>

            {/* Content */}
            <div className="relative z-10 w-full max-w-md px-6 py-8">
                {/* MASM Branding */}
                <div className="text-center mb-8">
                    <Link href="/" className="inline-flex flex-col items-center group">
                        <BrandLogo
                            appName={appName}
                            customLogo={globalSettings.app_logo}
                            className="w-11 h-11 group-hover:scale-105 transition-transform"
                            wordmarkClassName="text-3xl font-black tracking-tight"
                        />
                        <p className="text-xs text-slate-400 font-medium tracking-widest uppercase mt-2.5">
                            Multi-Account Sharing &amp; Management
                        </p>
                    </Link>
                </div>

                {/* Form Card */}
                <div className="rounded-2xl bg-slate-900/75 backdrop-blur-xl border border-white/10 shadow-2xl shadow-black/50 p-8">
                    {children}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between text-xs text-slate-500 mt-6 px-1">
                    <Link href="/" className="hover:text-cyan-300 transition-colors">
                        ← Back to Home
                    </Link>
                    <span>© {new Date().getFullYear()} {appName}</span>
                </div>
            </div>
        </div>
    );
}
