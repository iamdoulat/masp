<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Account extends Model
{
    protected $fillable = [
        'service_id',
        'email',
        'password_enc',
        'cookies_enc',
        'status',
        'max_users',
        'cookies_updated_at',
        'cookies_expire_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'cookies_updated_at' => 'datetime',
            'cookies_expire_at' => 'datetime',
        ];
    }

    public function service()
    {
        return $this->belongsTo(Service::class);
    }

    public function serviceSessions()
    {
        return $this->hasMany(ServiceSession::class);
    }

    public static function extractEarliestExpiry($cookiesJson)
    {
        if (empty($cookiesJson)) return null;
        
        // Handle double-encoded JSON strings
        $cookies = $cookiesJson;
        if (is_string($cookies)) {
            $cookies = json_decode($cookies, true);
            // If still a string after first decode, it was double-encoded
            if (is_string($cookies)) {
                $cookies = json_decode($cookies, true);
            }
        }
        
        // Handle {"cookies": [...]} or {"data": {"cookies": [...]}}
        if (is_array($cookies) && isset($cookies['cookies'])) $cookies = $cookies['cookies'];
        if (is_array($cookies) && isset($cookies['data']['cookies'])) $cookies = $cookies['data']['cookies'];

        if (!is_array($cookies) || empty($cookies)) {
            return null;
        }

        $earliest = null;
        foreach ($cookies as $cookie) {
            if (!is_array($cookie)) continue;

            $expiry = $cookie['expirationDate'] ?? $cookie['expiry'] ?? $cookie['expires'] 
                    ?? $cookie['expire'] ?? $cookie['Expires'] ?? $cookie['EXPIRES'] ?? null;
            
            if ($expiry) {
                $timestamp = null;
                if (is_numeric($expiry)) {
                    $numVal = (float)$expiry;
                    if ($numVal > 100000000000) $numVal = $numVal / 1000;
                    $timestamp = (int)$numVal;
                } else {
                    $timestamp = strtotime($expiry);
                }

                if ($timestamp && $timestamp > time()) {
                    $dt = date('Y-m-d H:i:s', $timestamp);
                    if (!$earliest || $dt < $earliest) {
                        $earliest = $dt;
                    }
                }
            }
        }

        return $earliest;
    }

    public function activeSessionCount(): int
    {
        return $this->serviceSessions()
            ->where('status', 'active')
            ->where('expires_at', '>', now())
            ->where('last_pulse_at', '>', now()->subMinutes(2))
            ->count();
    }
}
