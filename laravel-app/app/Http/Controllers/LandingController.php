<?php

namespace App\Http\Controllers;

use App\Models\Extension;
use App\Models\Service;
use App\Models\ServiceSession;
use App\Models\SubscriptionPlan;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

class LandingController extends Controller
{
    public function index()
    {
        $cached = [
            'services' => [],
            'plans' => [],
            'metrics' => [
                'services_count' => 0,
                'active_sessions' => 0,
                'users_count' => 0,
                'extension_version' => '1.1.0',
            ],
        ];

        try {
            $cached = Cache::remember('masm_landing_data', 60, function () {
                $services = Service::where('is_active', true)
                    ->orderBy('name')
                    ->take(8)
                    ->get(['id', 'name', 'icon', 'domain', 'category', 'color'])
                    ->toArray();

                $plans = SubscriptionPlan::where('is_active', true)
                    ->orderBy('price')
                    ->take(3)
                    ->get(['id', 'name', 'price', 'max_services', 'max_sessions', 'description'])
                    ->toArray();

                $latestExtension = Extension::where('is_active', true)
                    ->orderByDesc('created_at')
                    ->first();

                return [
                    'services' => $services,
                    'plans' => $plans,
                    'metrics' => [
                        'services_count' => Service::where('is_active', true)->count(),
                        'active_sessions' => ServiceSession::where('status', 'active')->where('expires_at', '>', now())->count(),
                        'users_count' => User::where('is_active', true)->count(),
                        'extension_version' => $latestExtension?->version ?? '1.1.0',
                    ],
                ];
            });
        } catch (\Throwable $e) {
            // Gracefully fall back if DB tables are empty or unavailable
        }

        return Inertia::render('Welcome', [
            'canLogin' => Route::has('login'),
            'canRegister' => Route::has('register'),
            'services' => $cached['services'],
            'plans' => $cached['plans'],
            'metrics' => $cached['metrics'],
        ]);
    }

    public function submitContact(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|min:2|max:120',
            'email' => 'required|email|max:190',
            'subject' => 'nullable|string|max:190',
            'message' => 'required|string|min:10|max:3000',
        ]);

        DB::table('contact_messages')->insert([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'subject' => $validated['subject'] ?? 'General Inquiry',
            'message' => $validated['message'],
            'ip_address' => $request->ip(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        if ($request->expectsJson() && !$request->header('X-Inertia')) {
            return response()->json([
                'success' => true,
                'message' => 'Thank you! Your message has been received. Our team will respond shortly.',
            ]);
        }

        return back()->with('success', 'Thank you! Your message has been received.');
    }

    public function subscribeNewsletter(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email|max:190',
        ]);

        DB::table('newsletter_subscribers')->updateOrInsert(
            ['email' => strtolower($validated['email'])],
            [
                'ip_address' => $request->ip(),
                'subscribed_at' => now(),
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        if ($request->expectsJson() && !$request->header('X-Inertia')) {
            return response()->json([
                'success' => true,
                'message' => 'Subscribed! You will receive MASM updates and release notes.',
            ]);
        }

        return back()->with('success', 'Subscribed! You are on the MASM updates list.');
    }
}
