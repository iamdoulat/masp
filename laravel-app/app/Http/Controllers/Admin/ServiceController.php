<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Service;
use App\Models\ServiceSession;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Inertia\Inertia;

class ServiceController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->input('search');
        $perPage = $request->input('per_page', 10);

        $query = Service::withCount(['accounts']);

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('domain', 'like', "%{$search}%")
                  ->orWhere('category', 'like', "%{$search}%");
            });
        }

        $paginated = $query->latest()->paginate($perPage)->withQueryString();
        $serviceIds = $paginated->getCollection()->pluck('id');

        $slotTotals = Account::whereIn('service_id', $serviceIds)
            ->selectRaw('service_id, COALESCE(SUM(max_users), 0) as total_slots')
            ->groupBy('service_id')
            ->pluck('total_slots', 'service_id');

        $pulseThreshold = now()->subMinutes(2);
        $activeCounts = ServiceSession::join('accounts', 'service_sessions.account_id', '=', 'accounts.id')
            ->whereIn('accounts.service_id', $serviceIds)
            ->where('service_sessions.status', 'active')
            ->where('service_sessions.expires_at', '>', now())
            ->where('service_sessions.last_pulse_at', '>', $pulseThreshold)
            ->selectRaw('accounts.service_id, COUNT(*) as active_count')
            ->groupBy('accounts.service_id')
            ->pluck('active_count', 'accounts.service_id');

        $services = $paginated->through(function ($svc) use ($slotTotals, $activeCounts) {
            $totalSlots = (int) ($slotTotals[$svc->id] ?? 0);
            $activeSessions = (int) ($activeCounts[$svc->id] ?? 0);
            return [
                'id' => $svc->id,
                'name' => $svc->name,
                'icon' => $svc->icon,
                'login_url' => $svc->login_url,
                'domain' => $svc->domain,
                'category' => $svc->category,
                'color' => $svc->color,
                'is_active' => $svc->is_active,
                'totalSlots' => $totalSlots,
                'activeSessions' => $activeSessions,
                'available' => max(0, $totalSlots - $activeSessions),
            ];
        });

        return Inertia::render('Admin/Services', [
            'services' => $services,
            'filters' => $request->only(['search', 'per_page'])
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'icon' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:2048',
            'login_url' => 'required|url:http,https|max:500',
            'domain' => 'required|string|max:255',
            'category' => 'nullable|string|max:50',
            'color' => 'nullable|string|max:7',
        ]);

        if ($request->hasFile('icon')) {
            $file = $request->file('icon');
            $filename = Str::uuid() . '.' . $file->extension();
            $file->move(public_path('uploads/image'), $filename);
            $validated['icon'] = '/uploads/image/' . $filename;
        }

        Service::create($validated);
        Cache::forget('masm_landing_data');
        return back()->with('success', 'Service created');
    }

    public function update(Request $request, Service $service)
    {
        $validated = $request->validate([
            'name' => 'nullable|string|max:100',
            'icon' => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:2048',
            'login_url' => 'nullable|url:http,https|max:500',
            'domain' => 'nullable|string|max:255',
            'category' => 'nullable|string|max:50',
            'color' => 'nullable|string|max:7',
            'is_active' => 'nullable|boolean',
        ]);

        if ($request->hasFile('icon')) {
            // Delete old icon if exists
            if ($service->icon && File::exists(public_path($service->icon))) {
                File::delete(public_path($service->icon));
            }

            $file = $request->file('icon');
            $filename = Str::uuid() . '.' . $file->extension();
            $file->move(public_path('uploads/image'), $filename);
            $validated['icon'] = '/uploads/image/' . $filename;
        }

        if ($request->has('is_active')) {
            $validated['is_active'] = $request->boolean('is_active');
        }

        $service->update(array_filter($validated, fn($v) => $v !== null));
        Cache::forget('masm_landing_data');
        return back()->with('success', 'Service updated');
    }

    public function destroy(Service $service)
    {
        if ($service->icon && File::exists(public_path($service->icon))) {
            File::delete(public_path($service->icon));
        }
        $service->delete();
        Cache::forget('masm_landing_data');
        return back()->with('success', 'Service deleted');
    }
}
