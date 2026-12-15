<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Service;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Inertia\Inertia;

class AccountController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->input('search');
        $serviceId = $request->input('service_id');
        $status = $request->input('status');
        $perPage = $request->input('per_page', 10);

        $query = Account::with('service');

        if ($search) {
            $query->where('email', 'like', "%{$search}%");
        }
        if ($serviceId) {
            $query->where('service_id', $serviceId);
        }
        if ($status) {
            $query->where('status', $status);
        }

        $pulseThreshold = now()->subMinutes(2);
        $accounts = $query->withCount(['serviceSessions as active_sessions_count' => function ($q) use ($pulseThreshold) {
                $q->where('status', 'active')
                  ->where('expires_at', '>', now())
                  ->where('last_pulse_at', '>', $pulseThreshold);
            }])
            ->orderByDesc('created_at')
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn($acc) => [
                'id' => $acc->id,
                'email' => $acc->email,
                'status' => $acc->status,
                'max_users' => $acc->max_users,
                'notes' => $acc->notes,
                'cookies_updated_at' => $acc->cookies_updated_at,
                'cookies_expire_at' => $acc->cookies_expire_at,
                'hasCookies' => !empty($acc->cookies_enc),
                'activeSessions' => $acc->active_sessions_count,
                'service' => $acc->service ? [
                    'id' => $acc->service->id,
                    'name' => $acc->service->name,
                    'icon' => $acc->service->icon,
                ] : null,
                'created_at' => $acc->created_at,
            ]);

        $services = Service::orderBy('name')->get(['id', 'name', 'icon']);

        return Inertia::render('Admin/Accounts', [
            'accounts' => $accounts,
            'services' => $services,
            'filters' => $request->only(['search', 'service_id', 'status', 'per_page'])
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'service_id' => 'required|exists:services,id',
            'email' => 'required|email',
            'password' => 'required|string',
            'max_users' => 'nullable|integer|min:1',
            'notes' => 'nullable|string',
        ]);

        Account::create([
            'service_id' => $validated['service_id'],
            'email' => $validated['email'],
            'password_enc' => Crypt::encryptString($validated['password']),
            'max_users' => $validated['max_users'] ?? 1,
            'notes' => $validated['notes'] ?? '',
            'status' => 'active',
        ]);

        return back()->with('success', 'Account created');
    }

    public function update(Request $request, Account $account)
    {
        $validated = $request->validate([
            'email' => 'nullable|email|max:255',
            'password' => 'nullable|string',
            'max_users' => 'nullable|integer|min:1|max:500',
            'status' => 'nullable|in:active,inactive,banned,expired',
            'notes' => 'nullable|string|max:2000',
            'cookies' => 'nullable',
        ]);

        $data = [];
        if (!empty($validated['email'])) {
            $data['email'] = $validated['email'];
        }
        if (!empty($validated['password'])) {
            $data['password_enc'] = Crypt::encryptString($validated['password']);
        }
        if ($request->has('max_users') && $validated['max_users'] !== null) {
            $data['max_users'] = $validated['max_users'];
        }
        if (!empty($validated['status'])) {
            $data['status'] = $validated['status'];
        }
        if ($request->has('notes')) {
            $data['notes'] = $validated['notes'] ?? '';
        }
        if ($request->input('cookies')) {
            $cookiesRaw = $request->input('cookies');
            $cookiesJson = is_string($cookiesRaw) ? $cookiesRaw : json_encode($cookiesRaw);
            $data['cookies_enc'] = Crypt::encryptString($cookiesJson);
            $data['cookies_expire_at'] = Account::extractEarliestExpiry($cookiesJson);
            $data['cookies_updated_at'] = now();
        }

        $account->update($data);
        return back()->with('success', 'Account updated');
    }

    public function destroy(Account $account)
    {
        $account->delete();
        return back()->with('success', 'Account deleted');
    }

    public function clearCookies(Account $account)
    {
        $account->update([
            'cookies_enc' => null,
            'cookies_expire_at' => null,
            'cookies_updated_at' => null,
        ]);
        return back()->with('success', 'Cookies cleared');
    }
}
