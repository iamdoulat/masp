<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\ServiceSession;
use App\Models\Account;
use App\Models\Service;
use App\Models\Extension;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;

class SessionController extends Controller
{
    private const PULSE_TIMEOUT = 120; // 2 minutes

    public function getServices(Request $request)
    {
        $user = $request->user();
        $subscription = $user->subscription()->with('plan')->first();

        $allowedIds = $subscription?->plan?->allowed_services;

        $servicesRaw = Service::where('is_active', true)
            ->when($allowedIds, fn($q) => $q->whereIn('id', array_map('intval', $allowedIds)))
            ->orderBy('name')
            ->get();

        $serviceIds = $servicesRaw->pluck('id');
        $pulseThreshold = now()->subSeconds(self::PULSE_TIMEOUT);

        $slotTotals = Account::whereIn('service_id', $serviceIds)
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

        $services = $servicesRaw->map(function (\App\Models\Service $svc) use ($slotTotals, $activeCounts) {
            $totalSlots = (int) ($slotTotals[$svc->id] ?? 0);
            $activeSessions = (int) ($activeCounts[$svc->id] ?? 0);

            return [
                'id' => $svc->id,
                'name' => $svc->name,
                'icon' => $svc->icon,
                'domain' => $svc->domain,
                'color' => $svc->color,
                'total_slots' => $totalSlots,
                'active_sessions' => $activeSessions,
                'available' => max(0, $totalSlots - $activeSessions),
            ];
        });

        return response()->json(['services' => $services]);
    }

    public function getSession(Request $request)
    {
        $request->validate(['service_id' => 'required|integer|exists:services,id']);
        $user = $request->user();
        $serviceId = (int) $request->service_id;
        $pulseThreshold = now()->subSeconds(self::PULSE_TIMEOUT);

        // Check service activation
        $service = Service::findOrFail($serviceId);
        if (!$service->is_active) {
            return response()->json(['error' => 'This service is currently disabled by administrator'], 403);
        }

        // Check if user already has a valid, non-expired active session for this service
        $existing = ServiceSession::where('user_id', $user->id)
            ->where('status', 'active')
            ->where('expires_at', '>', now())
            ->where('last_pulse_at', '>', $pulseThreshold)
            ->whereHas('account', fn($q) => $q->where('service_id', $serviceId)->where('status', 'active'))
            ->with(['account.service'])
            ->first();

        if ($existing) {
            if (!$existing->account->cookies_enc) {
                return response()->json(['error' => 'Active session found but cookies are missing. Please contact support.'], 500);
            }

            return response()->json([
                'session' => [
                    'id' => $existing->id,
                    'service' => $existing->account->service->name,
                    'domain' => $existing->account->service->domain,
                    'login_url' => $existing->account->service->login_url,
                    'cookies' => Crypt::decryptString($existing->account->cookies_enc),
                    'expires_at' => $existing->expires_at
                ]
            ]);
        }

        // Check plan limits and active subscription period
        $subscription = $user->subscription()->with('plan')->first();
        if (!$subscription || $subscription->status !== 'active' || ($subscription->current_period_end && $subscription->current_period_end->isPast())) {
            return response()->json(['error' => 'No active subscription'], 403);
        }

        // Check if service is allowed in plan (normalize IDs to integers)
        $allowedServices = $subscription->plan->allowed_services;
        if ($allowedServices !== null && !empty($allowedServices)) {
            $normalizedAllowed = array_map('intval', $allowedServices);
            if (!in_array($serviceId, $normalizedAllowed, true)) {
                return response()->json(['error' => 'This service is not included in your current plan'], 403);
            }
        }

        $result = DB::transaction(function () use ($user, $serviceId, $subscription, $pulseThreshold, $request) {
            $activeSessionsCount = ServiceSession::where('user_id', $user->id)
                ->where('status', 'active')
                ->where('expires_at', '>', now())
                ->where('last_pulse_at', '>', $pulseThreshold)
                ->lockForUpdate()
                ->count();

            if ($activeSessionsCount >= $subscription->plan->max_sessions) {
                return ['error' => 'Plan limit reached: max parallel sessions', 'status' => 403];
            }

            $accounts = Account::where('service_id', $serviceId)
                ->where('status', 'active')
                ->whereNotNull('cookies_enc')
                ->where(function ($q) {
                    $q->whereNull('cookies_expire_at')
                      ->orWhere('cookies_expire_at', '>', now());
                })
                ->lockForUpdate()
                ->get();

            $availableAccount = null;
            foreach ($accounts as $acc) {
                $usage = ServiceSession::where('account_id', $acc->id)
                    ->where('status', 'active')
                    ->where('expires_at', '>', now())
                    ->where('last_pulse_at', '>', $pulseThreshold)
                    ->count();

                if ($usage < $acc->max_users) {
                    $availableAccount = $acc;
                    break;
                }
            }

            if (!$availableAccount) {
                return ['error' => 'No available accounts with cookies for this service', 'status' => 503];
            }

            $expiresAt = now()->addHours(4);
            $session = ServiceSession::create([
                'user_id' => $user->id,
                'account_id' => $availableAccount->id,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'status' => 'active',
                'last_pulse_at' => now(),
                'expires_at' => $expiresAt
            ]);

            return [
                'session' => [
                    'id' => $session->id,
                    'service' => $availableAccount->service->name,
                    'domain' => $availableAccount->service->domain,
                    'login_url' => $availableAccount->service->login_url,
                    'cookies' => Crypt::decryptString($availableAccount->cookies_enc),
                    'expires_at' => $expiresAt
                ]
            ];
        });

        if (isset($result['error'])) {
            return response()->json(['error' => $result['error']], $result['status']);
        }

        return response()->json($result);
    }

    public function getActive(Request $request)
    {
        $pulseThreshold = now()->subSeconds(self::PULSE_TIMEOUT);
        $sessions = ServiceSession::where('user_id', $request->user()->id)
            ->where('status', 'active')
            ->where('expires_at', '>', now())
            ->where('last_pulse_at', '>', $pulseThreshold)
            ->with('account.service')
            ->get()
            ->map(fn($s) => [
                'id' => $s->id,
                'service' => [
                    'name' => $s->account->service->name ?? 'Unknown',
                    'icon' => $s->account->service->icon ?? null,
                    'color' => $s->account->service->color ?? '#6366f1',
                ],
                'domain' => $s->account->service->domain,
                'login_url' => $s->account->service->login_url,
                'created_at' => $s->created_at,
                'expires_at' => $s->expires_at
            ]);

        return response()->json(['sessions' => $sessions]);
    }

    public function release($id, Request $request)
    {
        $session = ServiceSession::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->where('status', 'active')
            ->firstOrFail();
        $session->update(['status' => 'revoked']);
        return response()->json(['message' => 'Session released']);
    }

    public function pulse($id, Request $request)
    {
        $session = ServiceSession::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->where('status', 'active')
            ->where('expires_at', '>', now())
            ->firstOrFail();
        $session->update(['last_pulse_at' => now()]);
        return response()->json(['success' => true]);
    }



    public function checkExtensionVersion()
    {
        $ext = Extension::where('is_active', true)->orderByDesc('created_at')->first();
        return response()->json([
            'latest_version' => $ext ? $ext->version : '1.0.0',
            'download_url' => url('/extension/download')
        ]);
    }
}
