<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Campaign extends Model
{
    protected $fillable = [
        'name', 'type', 'subject', 'content', 'status', 'scheduled_at', 'manual_contacts'
    ];

    public function contactLists()
    {
        return $this->belongsToMany(ContactList::class, 'campaign_contact_list');
    }

    public function logs()
    {
        return $this->hasMany(CampaignLog::class);
    }
}
