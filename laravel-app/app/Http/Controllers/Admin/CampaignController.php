<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessCampaignJob;
use App\Models\Campaign;
use App\Models\CampaignLog;
use App\Models\Contact;
use App\Models\ContactList;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class CampaignController extends Controller
{
    public function index()
    {
        $campaigns = Campaign::withCount(['logs as total_sent' => function($query) {
            $query->whereIn('status', ['sent', 'delivered', 'opened', 'clicked']);
        }])
        ->withCount(['logs as delivered_count' => function($query) {
            $query->where('status', 'delivered');
        }])
        ->orderBy('created_at', 'desc')
        ->get();

        $stats = [
            'total_campaigns' => $campaigns->count(),
            'total_sent' => CampaignLog::whereIn('status', ['sent', 'delivered', 'opened', 'clicked'])->count(),
            'type_distribution' => [
                ['name' => 'Email', 'value' => $campaigns->where('type', 'email')->count()],
                ['name' => 'WhatsApp', 'value' => $campaigns->where('type', 'whatsapp')->count()],
                ['name' => 'SMS', 'value' => $campaigns->where('type', 'sms')->count()],
            ]
        ];

        $contactLists = ContactList::select('id', 'name')->get();

        return Inertia::render('Admin/Marketing/Campaigns', [
            'campaigns' => $campaigns,
            'stats' => $stats,
            'contactLists' => $contactLists
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'id' => 'nullable|exists:campaigns,id',
            'name' => 'required|string|max:255',
            'type' => 'required|in:email,whatsapp,sms',
            'subject' => 'nullable|string|max:255',
            'content' => 'required|string',
            'scheduled_at' => 'nullable|date',
            'manual_contacts' => 'nullable|string',
            'contact_list_ids' => 'nullable|array',
            'is_draft' => 'boolean',
        ]);

        $data = \Illuminate\Support\Arr::except($validated, ['id', 'contact_list_ids', 'is_draft']);
        $data['status'] = !empty($validated['is_draft']) ? 'draft' : 'scheduled';

        if ($request->id) {
            $campaign = Campaign::findOrFail($request->id);
            $campaign->update($data);
        } else {
            $campaign = Campaign::create($data);
        }

        if ($request->has('contact_list_ids')) {
            $campaign->contactLists()->sync($request->contact_list_ids);
        }

        return redirect()->back()->with('message', $data['status'] === 'draft' ? 'Campaign saved as draft!' : 'Campaign scheduled successfully!');
    }

    public function test(Request $request)
    {
        $request->validate([
            'type' => 'required|in:email,whatsapp,sms',
            'content' => 'required|string',
            'target' => 'required|string',
        ]);

        $success = false;
        $message = "Test failed";

        if ($request->type === 'whatsapp') {
            $response = \App\Services\WhatsAppService::send($request->target, $request->content);
            $success = $response['success'];
            $message = $response['message'] ?? ($success ? "WhatsApp test sent!" : "WhatsApp test failed");
        } elseif ($request->type === 'sms') {
            $response = \App\Services\SmsService::sendBipSms($request->target, $request->content);
            $success = $response['success'];
            $message = $response['message'] ?? ($success ? "SMS test sent!" : "SMS test failed");
        } elseif ($request->type === 'email') {
            // Mock email
            $success = true;
            $message = "Email test sent (mock)!";
        }

        return redirect()->back()->with($success ? 'message' : 'error', $message);
    }

    public function show($id)
    {
        $campaign = Campaign::with(['logs.contact'])->findOrFail($id);
        
        $dailyStats = CampaignLog::where('campaign_id', $id)
            ->select(DB::raw('DATE(created_at) as date'), DB::raw('count(*) as count'))
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        $statusStats = CampaignLog::where('campaign_id', $id)
            ->select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->get();

        return Inertia::render('Admin/Marketing/CampaignDetails', [
            'campaign' => $campaign,
            'dailyStats' => $dailyStats,
            'statusStats' => $statusStats
        ]);
    }

    public function send($id)
    {
        $campaign = Campaign::with('contactLists')->findOrFail($id);

        if ($campaign->status === 'sending' || $campaign->status === 'completed') {
            return redirect()->back()->with('error', 'Campaign is already ' . $campaign->status);
        }

        $hasListContacts = $campaign->contactLists->isNotEmpty()
            && Contact::whereHas('contactLists', fn($q) => $q->whereIn('contact_list_id', $campaign->contactLists->pluck('id')))->exists();
        $hasManualContacts = !empty(trim((string) $campaign->manual_contacts));

        if (!$hasListContacts && !$hasManualContacts) {
            $campaign->update(['status' => 'failed']);
            return redirect()->back()->with('error', 'No contacts found for this campaign.');
        }

        $campaign->update(['status' => 'sending']);
        ProcessCampaignJob::dispatch($campaign->id);

        $queuedMsg = config('queue.default') === 'sync'
            ? 'Campaign processed successfully.'
            : 'Campaign queued for background delivery!';

        return redirect()->back()->with('message', $queuedMsg);
    }
}
