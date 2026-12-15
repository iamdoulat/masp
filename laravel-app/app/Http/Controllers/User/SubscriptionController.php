<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\SubscriptionPlan;
use App\Models\UserSubscription;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SubscriptionController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $plans = SubscriptionPlan::where('is_active', true)->orderBy('price')->get();
        $currentSubscription = $user->subscription()->with('plan')->first();

        return Inertia::render('User/Subscriptions', [
            'plans' => $plans,
            'currentSubscription' => $currentSubscription ? [
                'status' => $currentSubscription->status,
                'payment_method' => $currentSubscription->payment_method,
                'plan' => $currentSubscription->plan ? [
                    'id' => $currentSubscription->plan->id,
                    'name' => $currentSubscription->plan->name,
                    'price' => $currentSubscription->plan->price,
                ] : null,
                'current_period_end' => $currentSubscription->current_period_end,
            ] : null,
        ]);
    }

    public function subscribe(Request $request)
    {
        $request->validate([
            'plan_id' => 'required|exists:subscription_plans,id',
            'payment_method' => 'required|string|in:free,stripe,paypal,bank,offline,wise,payoneer',
        ]);

        $user = $request->user();
        $plan = SubscriptionPlan::where('id', $request->plan_id)
            ->where('is_active', true)
            ->firstOrFail();

        $isFreePlan = (float) $plan->price <= 0;

        if ($request->payment_method === 'free' && !$isFreePlan) {
            return back()->withErrors([
                'payment_method' => 'Free checkout is only available for zero-price plans.',
            ]);
        }

        // Only zero-price plans may auto-activate without verified payment gateway webhooks.
        // Paid checkouts stay pending until verified by a payment callback or admin approval.
        $status = $isFreePlan ? 'active' : 'pending';

        UserSubscription::updateOrCreate(
            ['user_id' => $user->id],
            [
                'plan_id' => $plan->id,
                'status' => $status,
                'payment_method' => $request->payment_method,
                'current_period_start' => now(),
                'current_period_end' => now()->addMonth(),
            ]
        );

        $message = $status === 'active'
            ? 'Successfully subscribed to plan!'
            : 'Subscription request submitted and is pending verification.';

        return back()->with('success', $message);
    }

    public function cancel(Request $request)
    {
        $user = $request->user();
        $subscription = $user->subscription()->first();

        if ($subscription) {
            $subscription->update(['status' => 'cancelled']);
            return back()->with('success', 'Subscription cancelled successfully.');
        }

        return back()->with('error', 'No active subscription found.');
    }
}
