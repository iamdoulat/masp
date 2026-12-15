<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SubscriptionPlan;
use App\Models\UserSubscription;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;

class SubscriptionController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->input('search');
        $status = $request->input('status');
        $perPage = $request->input('per_page', 10);

        $plans = SubscriptionPlan::orderBy('price')->get();
        
        $query = UserSubscription::with(['user', 'plan'])
            ->orderByDesc('created_at');

        // Apply Search Filter
        if ($search) {
            $query->whereHas('user', function ($q) use ($search) {
                $q->where('username', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // Apply Status Filter
        if ($status) {
            $query->where('status', $status);
        }

        $subscriptions = $query->paginate($perPage)->withQueryString();
        $services = \App\Models\Service::orderBy('name')->get(['id', 'name', 'icon', 'color']);

        return Inertia::render('Admin/Subscriptions', [
            'plans' => $plans,
            'subscriptions' => $subscriptions,
            'services' => $services,
            'filters' => $request->only(['search', 'status', 'per_page'])
        ]);
    }

    public function storePlan(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string',
            'price' => 'required|numeric|min:0',
            'max_services' => 'nullable|integer|min:1',
            'max_sessions' => 'nullable|integer|min:1',
            'description' => 'nullable|string',
            'is_active' => 'nullable|boolean',
            'allowed_services' => 'nullable|array',
        ]);

        SubscriptionPlan::create($validated);
        Cache::forget('masm_landing_data');
        return back()->with('success', 'Plan created');
    }

    public function updateStatus(Request $request, UserSubscription $subscription)
    {
        $validated = $request->validate([
            'status' => 'required|string|in:active,pending,cancelled,expired',
        ]);

        $status = $validated['status'];
        $data = ['status' => $status];

        // If approving, reset the dates to start from now
        if ($status === 'active') {
            $data['current_period_start'] = now();
            $data['current_period_end'] = now()->addMonth();
        }

        $subscription->update($data);
        return back()->with('success', 'Status updated successfully');
    }

    public function updateSubscription(Request $request, UserSubscription $subscription)
    {
        $validated = $request->validate([
            'plan_id' => 'required|exists:subscription_plans,id',
            'status' => 'required|string|in:active,pending,cancelled,expired',
        ]);

        $subscription->update($validated);
        return back()->with('success', 'Subscription updated successfully');
    }

    public function updatePlan(Request $request, SubscriptionPlan $plan)
    {
        $validated = $request->validate([
            'name' => 'required|string',
            'price' => 'required|numeric|min:0',
            'max_services' => 'nullable|integer|min:1',
            'max_sessions' => 'nullable|integer|min:1',
            'description' => 'nullable|string',
            'is_active' => 'nullable|boolean',
            'allowed_services' => 'nullable|array',
        ]);

        $plan->update($validated);
        Cache::forget('masm_landing_data');
        return back()->with('success', 'Plan updated');
    }

    public function destroyPlan(SubscriptionPlan $plan)
    {
        $plan->delete();
        Cache::forget('masm_landing_data');
        return back()->with('success', 'Plan deleted');
    }
}
