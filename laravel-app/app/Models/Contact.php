<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Contact extends Model
{
    protected $fillable = [
        'first_name', 'last_name', 'email', 'mobile', 
        'company_name', 'designation', 'address', 'country', 'status'
    ];
    public function contactLists()
    {
        return $this->belongsToMany(ContactList::class, 'contact_list_contact');
    }
}
