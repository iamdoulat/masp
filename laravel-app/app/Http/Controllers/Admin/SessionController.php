<?php

namespace App\Http\Controllers\Admin;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\ServiceSession;
use Inertia\Inertia;

class SessionController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->input('search');
        $status = $request->input('status');
        $perPage = $request->input('per_page', 10);

        $query = ServiceSession::with(['user', 'account.service'])
            ->orderByDesc('created_at');

        // Apply Search Filter
        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->whereHas('user', function ($qu) use ($search) {
                    $qu->where('username', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                })->orWhereHas('account.service', function ($qs) use ($search) {
                    $qs->where('name', 'like', "%{$search}%");
                });
            });
        }

        // Apply Status Filter
        if ($status) {
            $query->where('status', $status);
        }

        $sessions = $query->paginate($perPage)
            ->withQueryString()
            ->through(function ($s) {
                $pulseThreshold = now()->subSeconds(120);
                $isLive = $s->status === 'active' && $s->last_pulse_at && $s->last_pulse_at > $pulseThreshold;
                
                return [
                    'id' => $s->id,
                    'user' => $s->user ? ['id' => $s->user->id, 'username' => $s->user->username, 'email' => $s->user->email] : null,
                    'service' => $s->account?->service ? ['name' => $s->account->service->name, 'icon' => $s->account->service->icon] : null,
                    'status' => $s->status,
                    'is_live' => $isLive,
                    'ip_address' => $s->ip_address,
                    'created_at' => $s->created_at,
                    'expires_at' => $s->expires_at,
                    'last_pulse_at' => $s->last_pulse_at,
                ];
            });

        return Inertia::render('Admin/Sessions', [
            'sessions' => $sessions,
            'filters' => $request->only(['search', 'status', 'per_page'])
        ]);
    }

    public function destroy(ServiceSession $session)
    {
        $session->delete();
        return back()->with('success', 'Session revoked');
    }

    public function destroyAll()
    {
        $count = ServiceSession::where('status', 'active')->count();
        ServiceSession::where('status', 'active')->delete();
        return back()->with('success', "All {$count} active sessions released");
    }

    public function destroyInactive()
    {
        $count = ServiceSession::where('status', '!=', 'active')->count();
        ServiceSession::where('status', '!=', 'active')->delete();
        return back()->with('success', "Cleared {$count} inactive session logs");
    }
}
