import '../css/app.css';
import './bootstrap';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Toaster } from 'react-hot-toast';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.tsx`,
            import.meta.glob('./Pages/**/*.tsx'),
        ),
    setup({ el, App, props }) {
        if (import.meta.env.SSR) {
            hydrateRoot(el, <App {...props} />);
            return;
        }

        createRoot(el).render(
            <>
                <Toaster
                    position="top-right"
                    toastOptions={{
                        className: 'dark:bg-gray-900 dark:text-white dark:border-gray-800 border bg-white text-gray-900 rounded-xl shadow-xl',
                        style: {
                            borderRadius: '12px',
                            background: 'var(--bg-glass)',
                            backdropFilter: 'blur(20px)',
                            border: '1px solid var(--border-glass)',
                        }
                    }}
                />
                <App {...props} />
            </>
        );
    },
    progress: {
        color: '#4B5563',
    },
});
