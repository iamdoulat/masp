<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;
use Tighten\Ziggy\Ziggy;
use App\Models\Setting;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        // Fetch all global settings from cache to share with layouts
        $settings = [];
        try {
            $settings = Setting::allCached();
        } catch (\Exception $e) {
            // DB might not be migrated yet
        }

        $impersonator = null;
        if ($request->session()->has('impersonator_id')) {
            $impersonatorUser = \App\Models\User::find($request->session()->get('impersonator_id'));
            if ($impersonatorUser) {
                $impersonator = [
                    'id' => $impersonatorUser->id,
                    'username' => $impersonatorUser->username,
                    'email' => $impersonatorUser->email,
                ];
            }
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user(),
                'impersonator' => $impersonator,
                'is_impersonating' => $impersonator !== null,
            ],
            'global_settings' => [
                'app_name' => $settings['app_name'] ?? 'MASM',
                'app_title' => $settings['app_title'] ?? 'Multi-Account Sharing & Management',
                'app_logo' => $settings['app_logo'] ?? null,
                'app_favicon' => $settings['app_favicon'] ?? null,
                // Payment method flags
                'payment_bank_enabled' => $settings['payment_bank_enabled'] ?? '0',
                'payment_offline_enabled' => $settings['payment_offline_enabled'] ?? '0',
                'payment_stripe_enabled' => $settings['payment_stripe_enabled'] ?? '0',
                'payment_paypal_enabled' => $settings['payment_paypal_enabled'] ?? '0',
                'payment_wise_enabled' => $settings['payment_wise_enabled'] ?? '0',
                'payment_payoneer_enabled' => $settings['payment_payoneer_enabled'] ?? '0',
            ],
            'ziggy' => fn() => [
                ...(new Ziggy)->toArray(),
                'location' => $request->url(),
            ],
        ];
    }
}
