import { SVGAttributes } from 'react';

interface BrandLogoProps extends SVGAttributes<SVGSVGElement> {
    showWordmark?: boolean;
    wordmarkClassName?: string;
    subtitle?: string;
    customLogo?: string | null;
    appName?: string;
}

export function BrandMark({ className = 'w-9 h-9', ...props }: SVGAttributes<SVGSVGElement>) {
    return (
        <svg
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            {...props}
        >
            <defs>
                <linearGradient id="masm-logo-grad" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#4F46E5" />
                    <stop offset="52%" stopColor="#7C3AED" />
                    <stop offset="100%" stopColor="#06B6D4" />
                </linearGradient>
                <linearGradient id="masm-logo-border" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
                </linearGradient>
            </defs>
            <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#masm-logo-grad)" />
            <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="15.25" stroke="url(#masm-logo-border)" strokeWidth="1.5" />
            <path
                d="M16 44V21.5C16 20.1193 17.1193 19 18.5 19H21.2C22.25 19 23.22 19.56 23.75 20.47L32 34.5L40.25 20.47C40.78 19.56 41.75 19 42.8 19H45.5C46.8807 19 48 20.1193 48 21.5V44"
                stroke="#FFFFFF"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <circle cx="32" cy="45" r="3.5" fill="#67E8F9" />
        </svg>
    );
}

export default function BrandLogo({
    showWordmark = true,
    wordmarkClassName = 'text-xl font-black tracking-tight',
    subtitle,
    customLogo,
    appName = 'MASM',
    className = 'w-9 h-9',
    ...props
}: BrandLogoProps) {
    return (
        <span className="inline-flex items-center gap-2.5 select-none">
            {customLogo ? (
                <img
                    src={`/${customLogo.replace(/^\/+/, '')}`}
                    alt={appName}
                    className={`${className} rounded-xl object-cover shadow-lg shadow-indigo-500/20`}
                />
            ) : (
                <BrandMark className={`${className} drop-shadow-[0_6px_16px_rgba(99,102,241,0.35)]`} {...props} />
            )}
            {showWordmark && (
                <span className="flex flex-col leading-none">
                    <span
                        className={`bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 dark:from-indigo-300 dark:via-violet-300 dark:to-cyan-300 bg-clip-text text-transparent ${wordmarkClassName}`}
                    >
                        {appName}
                    </span>
                    {subtitle && (
                        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 mt-1">
                            {subtitle}
                        </span>
                    )}
                </span>
            )}
        </span>
    );
}
