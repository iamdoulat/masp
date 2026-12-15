<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules;
use Inertia\Inertia;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->input('search');
        $role = $request->input('role');
        $status = $request->input('status');
        $perPage = $request->input('per_page', 10);

        $query = User::with('subscription.plan')
            ->orderByDesc('created_at');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('username', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($role) {
            $query->where('role', $role);
        }

        if ($status !== null && $status !== '') {
            $query->where('is_active', $status === 'active');
        }

        $users = $query->paginate($perPage)->withQueryString()->through(fn($u) => [
            'id' => $u->id,
            'email' => $u->email,
            'username' => $u->username,
            'role' => $u->role,
            'is_active' => $u->is_active,
            'created_at' => $u->created_at,
            'last_login' => $u->last_login,
            'device_id' => $u->device_id,
            'device_name' => $u->device_name,
            'device_lock_enabled' => $u->device_lock_enabled,
            'subscription' => $u->subscription ? [
                'id' => $u->subscription->id,
                'status' => $u->subscription->status,
                'plan' => $u->subscription->plan ? [
                    'id' => $u->subscription->plan->id,
                    'name' => $u->subscription->plan->name,
                ] : null,
            ] : null,
        ]);

        return Inertia::render('Admin/Users', [
            'users' => $users,
            'filters' => $request->only(['search', 'role', 'status', 'per_page'])
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email|max:255|unique:users',
            'password' => ['required', Rules\Password::defaults()],
            'username' => 'required|string|max:100',
            'role' => 'nullable|in:user,admin',
            'is_active' => 'nullable|boolean',
            'device_lock_enabled' => 'nullable|boolean',
        ]);

        User::create([
            'name' => $validated['username'],
            'email' => $validated['email'],
            'email_verified_at' => now(),
            'password' => $validated['password'],
            'username' => $validated['username'],
            'role' => $validated['role'] ?? 'user',
            'is_active' => $validated['is_active'] ?? true,
            'device_lock_enabled' => $validated['device_lock_enabled'] ?? true,
        ]);

        return back()->with('success', 'User created');
    }

    public function update(Request $request, User $user)
    {
        $validated = $request->validate([
            'email' => ['nullable', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'username' => 'nullable|string|max:100',
            'password' => ['nullable', Rules\Password::defaults()],
            'role' => 'nullable|in:user,admin',
            'is_active' => 'nullable|boolean',
            'device_lock_enabled' => 'nullable|boolean',
        ]);

        $data = [];
        if (!empty($validated['email'])) {
            $data['email'] = $validated['email'];
        }
        if (!empty($validated['username'])) {
            $data['username'] = $validated['username'];
        }
        if (!empty($validated['password'])) {
            $data['password'] = $validated['password'];
        }
        if (!empty($validated['role'])) {
            if ($user->id === $request->user()->id && $validated['role'] !== 'admin') {
                return back()->withErrors(['error' => 'Cannot demote your own admin account.']);
            }
            $data['role'] = $validated['role'];
        }
        if ($request->has('is_active')) {
            $isActive = $request->boolean('is_active');
            if ($user->id === $request->user()->id && !$isActive) {
                return back()->withErrors(['error' => 'Cannot deactivate your own account.']);
            }
            $data['is_active'] = $isActive;
        }
        if ($request->has('device_lock_enabled')) {
            $data['device_lock_enabled'] = $request->boolean('device_lock_enabled');
        }

        $user->update($data);

        if ((isset($data['is_active']) && !$data['is_active']) || isset($data['password'])) {
            $user->tokens()->delete();
            $user->serviceSessions()->where('status', 'active')->update(['status' => 'revoked']);
        }

        return back()->with('success', 'User updated');
    }

    public function destroy(Request $request, User $user)
    {
        if ($user->id === $request->user()->id) {
            return back()->withErrors(['error' => 'Cannot delete yourself']);
        }
        $user->tokens()->delete();
        $user->delete();
        return back()->with('success', 'User deleted');
    }

    public function clearDevice(User $user)
    {
        $user->update(['device_id' => null, 'device_name' => null]);
        return back()->with('success', 'Device lock cleared');
    }

    public function impersonate(Request $request, User $user)
    {
        $adminId = $request->user()->id;

        if ($user->id === $adminId) {
            return back()->withErrors(['error' => 'You cannot impersonate yourself']);
        }

        // Save original admin ID in session
        $request->session()->put('impersonator_id', $adminId);

        // Login as target user without password requirement
        auth()->login($user);

        return redirect()->route('dashboard')->with('success', "Now impersonating {$user->username}");
    }

    public function stopImpersonating(Request $request)
    {
        if (!$request->session()->has('impersonator_id')) {
            return redirect()->route('dashboard');
        }

        $adminId = $request->session()->get('impersonator_id');
        $admin = User::find($adminId);

        if (!$admin || !$admin->isAdmin()) {
            $request->session()->forget('impersonator_id');
            auth()->logout();
            return redirect()->route('login')->withErrors(['email' => 'Original admin account not found']);
        }

        // Clear impersonator session
        $request->session()->forget('impersonator_id');

        // Re-authenticate as original admin
        auth()->login($admin);

        return redirect()->route('admin.users.index')->with('success', 'Stopped impersonating user and returned to admin account');
    }
}
