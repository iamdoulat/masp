<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\ContactList;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ContactController extends Controller
{
    public function index(Request $request)
    {
        $query = Contact::query();

        if ($request->search) {
            $query->where(function($q) use ($request) {
                $q->where('first_name', 'like', "%{$request->search}%")
                  ->orWhere('last_name', 'like', "%{$request->search}%")
                  ->orWhere('email', 'like', "%{$request->search}%")
                  ->orWhere('mobile', 'like', "%{$request->search}%")
                  ->orWhere('company_name', 'like', "%{$request->search}%");
            });
        }

        $rows = $request->rows ?? 10;
        $contacts = $query->with('contactLists')->orderBy('created_at', 'desc')->paginate($rows)->withQueryString();
        $contactLists = ContactList::select('id', 'name')->get();

        return Inertia::render('Admin/Marketing/Contacts', [
            'contacts' => $contacts,
            'contactLists' => $contactLists,
            'filters' => $request->only(['search', 'rows'])
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name' => 'nullable|string|max:255',
            'email' => 'nullable|email|unique:contacts,email,' . $request->id,
            'mobile' => 'required|string|unique:contacts,mobile,' . $request->id,
            'company_name' => 'nullable|string|max:255',
            'designation' => 'nullable|string|max:255',
            'address' => 'nullable|string',
            'country' => 'nullable|string|max:255',
            'status' => 'required|in:confirmed,unconfirmed,unsubscribed,bounced,complaint',
        ]);

        if ($request->id) {
            $contact = Contact::findOrFail($request->id);
            $contact->update($validated);
        } else {
            $contact = Contact::create($validated);
        }

        if ($request->has('contact_list_ids')) {
            $contact->contactLists()->sync($request->contact_list_ids);
        }

        return redirect()->back()->with('message', 'Contact saved successfully!');
    }

    public function destroy($id)
    {
        Contact::destroy($id);
        return redirect()->back()->with('message', 'Contact deleted successfully!');
    }
}
