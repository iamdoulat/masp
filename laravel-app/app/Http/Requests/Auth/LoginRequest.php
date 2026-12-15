<?php

namespace App\Http\Requests\Auth;

use Illuminate\Auth\Events\Lockout;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoginRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'device_id' => ['nullable', 'string'],
        ];
    }

    /**
     * Attempt to authenticate the request's credentials.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function authenticate(): void
    {
        $this->ensureIsNotRateLimited();

        $user = \App\Models\User::where('email', $this->email)->first();

        if (! Auth::attempt(array_merge($this->only('email', 'password'), ['is_active' => true]), $this->boolean('remember'))) {
            RateLimiter::hit($this->throttleKey());

            throw ValidationException::withMessages([
                'email' => trans('auth.failed'),
            ]);
        }

        $authenticatedUser = Auth::user();
        if ($authenticatedUser && !$authenticatedUser->hasVerifiedEmail()) {
            Auth::logout();

            throw ValidationException::withMessages([
                'email' => 'Your email address is not verified. Please click the activation link sent to your email.',
            ]);
        }

        // Device Binding Logic (Applies only to non-admin regular users)
        $deviceId = $this->input('device_id');
        if ($user && $deviceId && !$user->isAdmin()) {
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
                Auth::logout();
                throw ValidationException::withMessages([
                    'email' => 'This account is bound to another device. Please contact an admin to reset your device lock.',
                ]);
            }
        }

        RateLimiter::clear($this->throttleKey());
    }

    /**
     * Ensure the login request is not rate limited.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function ensureIsNotRateLimited(): void
    {
        if (! RateLimiter::tooManyAttempts($this->throttleKey(), 5)) {
            return;
        }

        event(new Lockout($this));

        $seconds = RateLimiter::availableIn($this->throttleKey());

        throw ValidationException::withMessages([
            'email' => trans('auth.throttle', [
                'seconds' => $seconds,
                'minutes' => ceil($seconds / 60),
            ]),
        ]);
    }

    /**
     * Get the rate limiting throttle key for the request.
     */
    public function throttleKey(): string
    {
        return Str::transliterate(Str::lower($this->string('email')).'|'.$this->ip());
    }
}
