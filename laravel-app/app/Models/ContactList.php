<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ContactList extends Model
{
    protected $fillable = [
        'name', 'description', 'contacts_count', 'confirmed_count', 
        'unconfirmed_count', 'unsubscribed_count', 'bounced_count', 'complaint_count'
    ];

    public function contacts()
    {
        return $this->belongsToMany(Contact::class, 'contact_list_contact');
    }
}
