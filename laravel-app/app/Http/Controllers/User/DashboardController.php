<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\ServiceSession;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        // Active sessions for the user
        $sessions = ServiceSession::with('account.service')
            ->where('user_id', $user->id)
            ->where('status', 'active')
            ->where('expires_at', '>', now())
            ->orderByDesc('created_at')
            ->get()
            ->map(fn($s) => [
                'id' => $s->id,
                'service' => $s->account?->service ? [
                    'name' => $s->account->service->name,
                    'icon' => $s->account->service->icon,
                    'domain' => $s->account->service->domain,
                    'color' => $s->account->service->color,
                ] : null,
                'created_at' => $s->created_at,
                'expires_at' => $s->expires_at,
            ]);

        // Subscription details
        $subscription = $user->subscription()->with('plan')->first();

        // Available Services (All active services, then check if unlocked)
        $allowedIds = $subscription?->plan?->allowed_services;

        // Calculate usage
        $activeServiceIds = ServiceSession::where('service_sessions.user_id', $user->id)
            ->where('service_sessions.status', 'active')
            ->where('service_sessions.expires_at', '>', now())
            ->where('service_sessions.last_pulse_at', '>', now()->subSeconds(120))
            ->join('accounts', 'service_sessions.account_id', '=', 'accounts.id')
            ->distinct()
            ->pluck('accounts.service_id')
            ->toArray();

        $servicesUsed = count($activeServiceIds);
        $sessionsUsed = count($sessions);

        $allServicesRaw = \App\Models\Service::where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'icon', 'domain', 'color', 'category']);

        $serviceIds = $allServicesRaw->pluck('id');
        $pulseThreshold = now()->subSeconds(120);

        $slotTotals = \App\Models\Account::whereIn('service_id', $serviceIds)
            ->where('status', 'active')
            ->whereNotNull('cookies_enc')
            ->where(function ($q) {
                $q->whereNull('cookies_expire_at')
                  ->orWhere('cookies_expire_at', '>', now());
            })
            ->selectRaw('service_id, COALESCE(SUM(max_users), 0) as total_slots')
            ->groupBy('service_id')
            ->pluck('total_slots', 'service_id');

        $activeCounts = ServiceSession::join('accounts', 'service_sessions.account_id', '=', 'accounts.id')
            ->whereIn('accounts.service_id', $serviceIds)
            ->where('service_sessions.status', 'active')
            ->where('service_sessions.expires_at', '>', now())
            ->where('service_sessions.last_pulse_at', '>', $pulseThreshold)
            ->selectRaw('accounts.service_id, COUNT(*) as active_count')
            ->groupBy('accounts.service_id')
            ->pluck('active_count', 'accounts.service_id');

        $allServices = $allServicesRaw->map(function ($svc) use ($allowedIds, $subscription, $slotTotals, $activeCounts) {
            $unlocked = false;
            if ($subscription && $subscription->status === 'active' && (!$subscription->current_period_end || !$subscription->current_period_end->isPast())) {
                if ($allowedIds === null || empty($allowedIds)) {
                    $unlocked = true;
                } else {
                    $unlocked = in_array((int) $svc->id, array_map('intval', $allowedIds), true);
                }
            }
            $svc->is_unlocked = $unlocked;

            $totalSlots = (int) ($slotTotals[$svc->id] ?? 0);
            $activeSessions = (int) ($activeCounts[$svc->id] ?? 0);
            $svc->total_slots = $totalSlots;
            $svc->active_sessions = $activeSessions;
            $svc->available = max(0, $totalSlots - $activeSessions);

            return $svc;
        });

        $latestExtension = \App\Models\Extension::where('is_active', true)->orderByDesc('created_at')->first();

        return Inertia::render('User/Dashboard', [
            'sessions' => $sessions,
            'subscription' => $subscription ? [
                'status' => $subscription->status,
                'plan' => $subscription->plan ? [
                    'name' => $subscription->plan->name,
                    'max_services' => $subscription->plan->max_services,
                    'max_sessions' => $subscription->plan->max_sessions,
                ] : null,
                'current_period_end' => $subscription->current_period_end,
            ] : null,
            'availableServices' => $allServices,
            'extensionVersion' => $latestExtension?->version ?? '1.1.0',
            'stats' => [
                'services' => [
                    'used' => $servicesUsed,
                    'allowed' => $subscription?->plan?->max_services ?? 0,
                ],
                'sessions' => [
                    'used' => $sessionsUsed,
                    'allowed' => $subscription?->plan?->max_sessions ?? 0,
                ]
            ]
        ]);
    }

    public function revokeSession(\App\Models\ServiceSession $session, Request $request)
    {
        // Ensure the session belongs to the user
        if ($session->user_id !== $request->user()->id) {
            return back()->with('error', 'Unauthorized action.');
        }

        $session->delete();
        return back()->with('success', 'Session ended successfully.');
    }

    public function revokeAll(Request $request)
    {
        ServiceSession::where('user_id', $request->user()->id)
            ->where('status', 'active')
            ->delete();

        return back()->with('success', 'All sessions ended successfully.');
    }
}
