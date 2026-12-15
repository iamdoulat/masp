<?php

namespace App\Jobs;

use App\Models\Campaign;
use App\Models\CampaignLog;
use App\Models\Contact;
use App\Services\SmsService;
use App\Services\WhatsAppService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class ProcessCampaignJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;
    public int $timeout = 300;

    public function __construct(public int $campaignId)
    {
    }

    public function handle(): void
    {
        $campaign = Campaign::with('contactLists')->find($this->campaignId);
        if (!$campaign) {
            return;
        }

        $contactListIds = $campaign->contactLists->pluck('id');
        $contactListContacts = $contactListIds->isNotEmpty()
            ? Contact::whereHas('contactLists', fn($q) => $q->whereIn('contact_list_id', $contactListIds))->get()
            : collect();

        $manualContacts = collect();
        if ($campaign->manual_contacts) {
            $entries = array_filter(array_map('trim', explode(',', $campaign->manual_contacts)));
            foreach ($entries as $entry) {
                if (filter_var($entry, FILTER_VALIDATE_EMAIL)) {
                    $manualContacts->push((object)['email' => $entry, 'mobile' => null, 'id' => null]);
                } else {
                    $manualContacts->push((object)['email' => null, 'mobile' => $entry, 'id' => null]);
                }
            }
        }

        $allContacts = $contactListContacts->concat($manualContacts);
        if ($allContacts->isEmpty()) {
            $campaign->update(['status' => 'failed']);
            return;
        }

        foreach ($allContacts as $contact) {
            $target = $campaign->type === 'email' ? ($contact->email ?? null) : ($contact->mobile ?? null);
            if (!$target) {
                continue;
            }

            $response = ['success' => false, 'message' => 'Invalid campaign type'];

            try {
                if ($campaign->type === 'whatsapp') {
                    $response = WhatsAppService::send($target, $campaign->content);
                } elseif ($campaign->type === 'sms') {
                    $response = SmsService::sendBipSms($target, $campaign->content);
                } elseif ($campaign->type === 'email') {
                    $subject = $campaign->subject ?: $campaign->name;
                    Mail::raw($campaign->content, function ($message) use ($target, $subject) {
                        $message->to($target)->subject($subject);
                    });
                    $response = ['success' => true, 'message' => 'Email sent'];
                }
            } catch (\Throwable $e) {
                Log::error("Campaign {$campaign->id} delivery failed for {$target}: " . $e->getMessage());
                $response = ['success' => false, 'message' => $e->getMessage()];
            }

            CampaignLog::create([
                'campaign_id' => $campaign->id,
                'contact_id' => $contact->id,
                'status' => $response['success'] ? 'delivered' : 'failed',
                'error_message' => $response['success'] ? null : ($response['message'] ?? 'Unknown Error'),
            ]);
        }

        $campaign->update(['status' => 'completed']);
    }
}
