<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="scroll-smooth">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="masp-url" content="{{ url('/') }}">
        <meta name="description" content="MASM — Multi-Account Sharing & Management platform. Securely share premium web accounts via encrypted 1-click browser sessions without exposing passwords.">

        <title inertia>{{ config('app.name', 'MASM') }}</title>

        <!-- Favicon -->
        @php
            $customFavicon = $page['props']['global_settings']['app_favicon'] ?? null;
        @endphp
        @if ($customFavicon)
            <link rel="icon" href="{{ asset($customFavicon) }}" />
        @else
            <link rel="icon" type="image/svg+xml" href="{{ asset('favicon.svg') }}" />
        @endif

        <!-- Fonts -->
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=plus-jakarta-sans:400,500,600,700,800|figtree:400,500,600&display=swap" rel="stylesheet" />

        <!-- Theme Pre-paint Initialization -->
        <script>
            (function () {
                try {
                    var theme = localStorage.getItem('theme') || 'dark';
                    document.documentElement.classList.toggle('dark', theme === 'dark');
                } catch (e) {
                    document.documentElement.classList.add('dark');
                }
            })();
        </script>

        <!-- Scripts -->
        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/Pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
