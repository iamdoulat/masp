<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ServiceSession extends Model
{
    protected $table = 'service_sessions';

    protected $fillable = [
        'user_id',
        'account_id',
        'cookie_set_enc',
        'ip_address',
        'user_agent',
        'status',
        'last_pulse_at',
        'expires_at',
    ];

    protected function casts(): array
    {
        return [
            'last_pulse_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function account()
    {
        return $this->belongsTo(Account::class);
    }
}
