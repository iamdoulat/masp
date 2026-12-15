import { Link } from '@inertiajs/react';

interface Props {
    links: {
        url: string | null;
        label: string;
        active: boolean;
    }[];
}

export default function Pagination({ links }: Props) {
    if (links.length <= 3) return null;

    return (
        <div className="flex flex-wrap items-center justify-end gap-3 mt-10 pr-2">
            {links.map((link, key) => {
                const isPrevious = link.label.includes('Previous');
                const isNext = link.label.includes('Next');
                
                let label = link.label;
                if (isPrevious) label = '« PREVIOUS';
                if (isNext) label = 'NEXT »';

                if (link.url === null) {
                    return (
                        <div
                            key={key}
                            className="px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest border border-gray-100 dark:border-gray-800/40 text-gray-300 dark:text-gray-600 bg-gray-50/30 dark:bg-gray-900/20 cursor-not-allowed opacity-50"
                            dangerouslySetInnerHTML={{ __html: label }}
                        />
                    );
                }

                const isActive = link.active;
                const isPageNumber = !isPrevious && !isNext;

                return (
                    <Link
                        key={key}
                        href={link.url}
                        className={`transition-all duration-300 flex items-center justify-center font-black uppercase tracking-widest ${
                            isPageNumber 
                                ? 'w-10 h-10 rounded-2xl text-xs shadow-sm' 
                                : 'px-6 py-2.5 rounded-2xl text-[10px]'
                        } ${
                            isActive
                                ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/40 transform scale-105 border-transparent'
                                : 'text-gray-400 hover:text-indigo-500 bg-white/50 dark:bg-[#0f111a]/40 border border-gray-100 dark:border-gray-800/60 hover:border-indigo-500/30 dark:hover:border-indigo-500/20 shadow-sm'
                        }`}
                        dangerouslySetInnerHTML={{ __html: label }}
                    />
                );
            })}
        </div>
    );
}
