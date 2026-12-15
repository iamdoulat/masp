<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactList;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ContactListController extends Controller
{
    public function index(Request $request)
    {
        $contactLists = ContactList::withCount([
            'contacts',
            'contacts as confirmed_count' => fn($query) => $query->where('contacts.status', 'confirmed'),
            'contacts as unconfirmed_count' => fn($query) => $query->where('contacts.status', 'unconfirmed'),
            'contacts as unsubscribed_count' => fn($query) => $query->where('contacts.status', 'unsubscribed'),
            'contacts as bounced_count' => fn($query) => $query->where('contacts.status', 'bounced'),
            'contacts as complaint_count' => fn($query) => $query->where('contacts.status', 'complaint'),
        ])->orderBy('created_at', 'desc')->get();

        return Inertia::render('Admin/Marketing/ContactLists', [
            'contactLists' => $contactLists
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'id' => 'nullable|exists:contact_lists,id',
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
        ]);

        if ($request->id) {
            ContactList::findOrFail($request->id)->update($validated);
        } else {
            ContactList::create($validated);
        }

        return redirect()->back()->with('message', 'Contact list saved successfully!');
    }

    public function destroy($id)
    {
        ContactList::destroy($id);
        return redirect()->back()->with('message', 'Contact list deleted successfully!');
    }
}
