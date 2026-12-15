<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Models\Account;
use App\Models\User;
use App\Models\ServiceSession;
use App\Models\SubscriptionPlan;
use App\Models\UserSubscription;
use App\Models\Setting;
use App\Models\Extension;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $pulseThreshold = now()->subMinutes(2);
        $thirtyDaysAgo = now()->subDays(30);

        // Active subscriptions & revenue (single eager-loaded query)
        $activeSubs = UserSubscription::with('plan')->where('status', 'active')->get();
        $monthlyRevenue = $activeSubs->sum(fn($s) => $s->plan?->price ?? 0);

        // Subscription distribution
        $subDist = $activeSubs->groupBy(fn($s) => $s->plan?->name ?? 'None')
            ->map(fn($g) => ['name' => $g->first()->plan?->name ?? 'None', 'value' => $g->count()])
            ->values();

        // User growth
        $userGrowth = User::where('created_at', '>', $thirtyDaysAgo)
            ->selectRaw('DATE(created_at) as date, COUNT(*) as count')
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        // Global counts
        $totalUsers = User::count();
        $totalAccounts = Account::count();
        $totalServices = Service::count();
        $activeSessions = ServiceSession::where('status', 'active')
            ->where('expires_at', '>', now())
            ->where('last_pulse_at', '>', $pulseThreshold)
            ->count();

        // Operational health metrics
        $pendingSubscriptions = UserSubscription::where('status', 'pending')->count();
        $expiringAccounts = Account::where('status', 'active')
            ->whereNotNull('cookies_expire_at')
            ->where('cookies_expire_at', '<=', now()->addDays(3))
            ->count();
        $queuedJobs = DB::table('jobs')->count();
        $failedJobs = DB::table('failed_jobs')->count();
        $latestExtension = Extension::where('is_active', true)->orderByDesc('created_at')->first();

        // Popular services
        $sevenDaysAgo = now()->subDays(7);
        $popularServices = ServiceSession::where('service_sessions.created_at', '>', $sevenDaysAgo)
            ->join('accounts', 'service_sessions.account_id', '=', 'accounts.id')
            ->join('services', 'accounts.service_id', '=', 'services.id')
            ->selectRaw('services.name, COUNT(*) as value')
            ->groupBy('services.name')
            ->orderByDesc('value')
            ->limit(5)
            ->get();

        // Recent users
        $recentUsers = User::with('subscription.plan')
            ->orderByDesc('created_at')
            ->limit(5)
            ->get()
            ->map(fn($u) => [
                'id' => $u->id,
                'username' => $u->username ?: $u->name,
                'email' => $u->email,
                'created_at' => $u->created_at,
                'plan' => $u->subscription?->plan?->name ?? 'None',
            ]);

        // Monthly revenue chart (last 6 months) computed in memory without extra queries
        $financialChart = collect();
        for ($i = 5; $i >= 0; $i--) {
            $month = now()->subMonths($i);
            $monthEnd = $month->copy()->endOfMonth();
            $rev = $activeSubs
                ->filter(fn($s) => $s->created_at && $s->created_at->lte($monthEnd))
                ->sum(fn($s) => $s->plan?->price ?? 0);

            $financialChart->push([
                'month' => $month->format('M'),
                'revenue' => round($rev, 2),
                'expenses' => round($rev * 0.3, 2),
            ]);
        }

        return Inertia::render('Admin/Dashboard', [
            'revenue' => ['monthly' => $monthlyRevenue, 'yearly' => $monthlyRevenue * 12],
            'userGrowth' => $userGrowth,
            'subscriptionDistribution' => $subDist,
            'popularServices' => $popularServices,
            'recentUsers' => $recentUsers,
            'global' => compact('totalUsers', 'totalAccounts', 'totalServices', 'activeSessions'),
            'financialChart' => $financialChart,
            'health' => [
                'pendingSubscriptions' => $pendingSubscriptions,
                'expiringAccounts' => $expiringAccounts,
                'queuedJobs' => $queuedJobs,
                'failedJobs' => $failedJobs,
                'extensionVersion' => $latestExtension?->version ?? '1.1.0',
                'queueDriver' => config('queue.default'),
                'cacheDriver' => config('cache.default'),
                'phpVersion' => PHP_VERSION,
                'generatedAt' => now()->toIso8601String(),
            ],
        ]);
    }
}
