<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use App\Models\User;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
            'device_id' => 'required|string'
        ]);

        // Rate Limiting (5 attempts per minute per email + IP)
        $throttleKey = Str::transliterate(Str::lower($request->input('email')) . '|' . $request->ip());

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            return response()->json([
                'success' => false,
                'message' => "Too many login attempts. Please try again in {$seconds} seconds."
            ], 429);
        }

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            RateLimiter::hit($throttleKey, 60);
            return response()->json([
                'success' => false,
                'message' => 'Invalid login credentials.'
            ], 401);
        }

        if (!$user->is_active) {
            RateLimiter::hit($throttleKey, 60);
            return response()->json([
                'success' => false,
                'message' => 'Your account has been disabled. Please contact support.'
            ], 403);
        }

        if (!$user->hasVerifiedEmail()) {
            RateLimiter::hit($throttleKey, 60);
            return response()->json([
                'success' => false,
                'message' => 'Your email address is not verified. Please click the activation link sent to your email.'
            ], 403);
        }

        // Device Binding Logic (Applies only to non-admin regular users)
        $deviceId = $request->input('device_id');
        if (!$user->isAdmin()) {
            if (empty($user->device_id)) {
                // Parse User Agent
                $userAgent = request()->userAgent() ?? 'Unknown Device';
                $os = 'Unknown OS';
                if (preg_match('/windows|win32/i', $userAgent)) $os = 'Windows';
                elseif (preg_match('/macintosh|mac os x/i', $userAgent)) $os = 'Mac';
                elseif (preg_match('/linux/i', $userAgent)) $os = 'Linux';
                elseif (preg_match('/android/i', $userAgent)) $os = 'Android';
                elseif (preg_match('/iphone|ipad|ipod/i', $userAgent)) $os = 'iOS';

                $browser = 'Unknown Browser';
                if (preg_match('/MSIE|Trident/i', $userAgent)) $browser = 'Internet Explorer';
                elseif (preg_match('/Edg/i', $userAgent)) $browser = 'Edge';
                elseif (preg_match('/OPR|Opera/i', $userAgent)) $browser = 'Opera';
                elseif (preg_match('/Chrome/i', $userAgent)) $browser = 'Chrome';
                elseif (preg_match('/Firefox/i', $userAgent)) $browser = 'Firefox';
                elseif (preg_match('/Safari/i', $userAgent)) $browser = 'Safari';

                $user->device_id = $deviceId;
                $user->device_name = "{$os} - {$browser}";
                $user->save();
            } elseif ($user->device_lock_enabled && $user->device_id !== $deviceId) {
                // Device mismatch
                RateLimiter::hit($throttleKey, 60);
                return response()->json([
                    'success' => false,
                    'message' => 'This account is bound to another device. Please contact an admin.'
                ], 403);
            }
        }

        // Clear rate limiter on successful authentication
        RateLimiter::clear($throttleKey);

        // Delete previous generic API tokens for this device
        $user->tokens()->where('name', 'extension-token')->delete();

        return response()->json([
            'success' => true,
            'token' => $user->createToken('extension-token')->plainTextToken,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username ?? $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ]
        ]);
    }

    public function logout(Request $request)
    {
        $token = $request->user()?->currentAccessToken();
        if ($token && method_exists($token, 'delete')) {
            $token->delete();
        }
        return response()->json(['success' => true]);
    }
}
