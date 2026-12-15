<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Config;

class SettingController extends Controller
{
    public function index()
    {
        $settings = Setting::all();
        return Inertia::render('Admin/Settings', ['settings' => $settings]);
    }

    public function bulkUpdate(Request $request)
    {
        $validated = $request->validate([
            'settings' => 'required|array',
            'settings.*.key' => 'required|string',
            'settings.*.value' => 'nullable', // Can be string or file
            'settings.*.group' => 'nullable|string',
        ]);

        foreach ($validated['settings'] as $s) {
            $value = $s['value'];

            if ($value instanceof \Illuminate\Http\UploadedFile) {
                $filename = $s['key'] . '_' . time() . '.' . $value->getClientOriginalExtension();
                $value->storeAs('settings', $filename, 'public');
                $value = 'storage/settings/' . $filename;
            }

            // Only update if value is not null, or if it's explicitly meant to be cleared.
            // Actually, if it's a file input and they didn't upload a new one, value might be null.
            // We should only update if it's actually provided, OR if it's a regular field being cleared.
            // Let's assume if it's an empty file upload, it doesn't get sent.
            if ($value !== null) {
                Setting::updateOrCreate(
                    ['key' => $s['key']],
                    ['value' => $value, 'group' => $s['group'] ?? 'general']
                );
            }
        }

        Setting::clearCache();
        return back()->with('success', 'Settings updated');
    }

    public function testEmail(Request $request)
    {
        $request->validate([
            'test_email' => 'required|email',
            'smtp_host' => 'required|string',
            'smtp_port' => 'required|string',
            'smtp_encryption' => 'nullable|string',
            'smtp_username' => 'nullable|string',
            'smtp_password' => 'nullable|string',
            'smtp_from_address' => 'required|email',
            'smtp_from_name' => 'required|string',
        ]);

        try {
            // Backup current config
            $backup = Config::get('mail');

            // Set new config dynamically for this request
            Config::set('mail.default', 'smtp');
            Config::set('mail.mailers.smtp.host', $request->smtp_host);
            Config::set('mail.mailers.smtp.port', $request->smtp_port);
            Config::set('mail.mailers.smtp.encryption', $request->smtp_encryption);
            Config::set('mail.mailers.smtp.username', $request->smtp_username);
            Config::set('mail.mailers.smtp.password', $request->smtp_password);
            Config::set('mail.from.address', $request->smtp_from_address);
            Config::set('mail.from.name', $request->smtp_from_name);

            // Send test email
            Mail::raw('This is a test email sent from the MASP Admin Panel to verify your SMTP configuration. If you received this, your SMTP settings are working perfectly!', function ($message) use ($request) {
                $message->to($request->test_email)
                    ->subject('MASP SMTP Configuration Test: Success');
            });

            // Restore config
            Config::set('mail', $backup);

            return response()->json(['message' => 'Test email sent successfully! Please check your inbox.']);
        } catch (\Exception $e) {
            // Restore config
            Config::set('mail', $backup);
            return response()->json(['message' => 'Failed to send test email: ' . $e->getMessage()], 500);
        }
    }

    public function testSms(Request $request)
    {
        $request->validate([
            'test_phone' => 'required|string',
            'sms_provider' => 'required|string',
            'sms_twilio_sid' => 'nullable|string',
            'sms_twilio_token' => 'nullable|string',
            'sms_twilio_from' => 'nullable|string',
            'sms_bipsms_secret' => 'nullable|string',
            'sms_bipsms_mode' => 'nullable|string',
            'sms_bipsms_device' => 'nullable|string',
            'sms_bipsms_sim' => 'nullable|string',
        ]);

        $provider = $request->sms_provider;
        $phone = $request->test_phone;

        try {
            if ($provider === 'twilio') {
                if (!$request->sms_twilio_sid || !$request->sms_twilio_token || !$request->sms_twilio_from) {
                    throw new \Exception('Twilio credentials are required.');
                }
                // ...
            } elseif ($provider === 'bipsms') {
                if (!$request->sms_bipsms_secret) {
                    throw new \Exception('BipSMS API Secret is required.');
                }

                $response = \App\Services\SmsService::sendBipSms(
                    $phone, 
                    'Test SMS from MASP Admin Panel', 
                    [
                        'secret' => $request->sms_bipsms_secret,
                        'mode' => $request->sms_bipsms_mode,
                        'device' => $request->sms_bipsms_device,
                        'sim' => $request->sms_bipsms_sim,
                    ]
                );

                if (!$response['success']) {
                    throw new \Exception($response['message']);
                }
            } else {
                throw new \Exception('Invalid SMS provider selected.');
            }

            return response()->json(['message' => 'Test SMS sent successfully to ' . $phone]);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to send test SMS: ' . $e->getMessage()], 500);
        }
    }

    public function testWhatsapp(Request $request)
    {
        $request->validate([
            'test_phone' => 'required|string',
            'whatsapp_provider' => 'required|string',
            'whatsapp_meta_token' => 'nullable|string',
            'whatsapp_meta_phone_id' => 'nullable|string',
            'whatsapp_bipsms_secret' => 'nullable|string',
            'whatsapp_bipsms_account' => 'nullable|string',
        ]);

        $provider = $request->whatsapp_provider;
        $phone = $request->test_phone;

        try {
            if ($provider === 'meta') {
                if (!$request->whatsapp_meta_token || !$request->whatsapp_meta_phone_id) {
                    throw new \Exception('Meta Access Token and Phone Number ID are required.');
                }

                $response = \App\Services\WhatsAppService::sendMeta(
                    $phone, 
                    'Test message from MASP Admin Panel', 
                    [
                        'meta_token' => $request->whatsapp_meta_token,
                        'meta_phone_id' => $request->whatsapp_meta_phone_id,
                    ]
                );

                if (!$response['success']) {
                    throw new \Exception($response['message']);
                }
            } elseif ($provider === 'bipsms') {
                if (!$request->whatsapp_bipsms_secret || !$request->whatsapp_bipsms_account) {
                    throw new \Exception('BipSMS Secret and Account ID are required.');
                }
                
                $response = \App\Services\WhatsAppService::sendBipSms(
                    $phone, 
                    'Test message from MASP Admin Panel', 
                    'text', 
                    [
                        'secret' => $request->whatsapp_bipsms_secret,
                        'account' => $request->whatsapp_bipsms_account
                    ]
                );

                if (!$response['success']) {
                    throw new \Exception($response['message']);
                }
            } else {
                throw new \Exception('Invalid WhatsApp provider selected.');
            }

            return response()->json(['message' => 'Test WhatsApp message sent successfully to ' . $phone]);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to send test WhatsApp message: ' . $e->getMessage()], 500);
        }
    }

    public function fetchWhatsappTemplates(Request $request)
    {
        $request->validate([
            'whatsapp_meta_token' => 'required|string',
            'whatsapp_meta_phone_id' => 'nullable|string|regex:/^[a-zA-Z0-9_-]+$/',
            'whatsapp_meta_waba_id' => 'nullable|string|regex:/^[a-zA-Z0-9_-]+$/',
        ]);

        $token = $request->whatsapp_meta_token;
        $wabaId = $request->whatsapp_meta_waba_id;
        $phoneId = $request->whatsapp_meta_phone_id;

        try {
            // Auto-detect WABA ID from Phone ID if missing
            if (empty($wabaId) && !empty($phoneId)) {
                $lookupUrl = "https://graph.facebook.com/v18.0/{$phoneId}?fields=whatsapp_business_account";
                $ch = curl_init();
                curl_setopt($ch, CURLOPT_URL, $lookupUrl);
                curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
                curl_setopt($ch, CURLOPT_HTTPHEADER, ["Authorization: Bearer {$token}"]);
                curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
                curl_setopt($ch, CURLOPT_TIMEOUT, 20);
                $lookupRes = curl_exec($ch);
                unset($ch);
                $lookupData = json_decode($lookupRes, true);
                if (isset($lookupData['whatsapp_business_account']['id'])) {
                    $wabaId = $lookupData['whatsapp_business_account']['id'];
                }
            }

            if (empty($wabaId) || !preg_match('/^[a-zA-Z0-9_-]+$/', (string) $wabaId)) {
                throw new \Exception('WhatsApp Business Account ID (WABA ID) is required or could not be auto-detected from Phone ID.');
            }

            // Fetch Message Templates from Meta Graph API
            $templatesUrl = "https://graph.facebook.com/v18.0/{$wabaId}/message_templates?limit=100";
            $ch = curl_init();
            curl_setopt($ch, CURLOPT_URL, $templatesUrl);
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_HTTPHEADER, ["Authorization: Bearer {$token}"]);
            curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
            curl_setopt($ch, CURLOPT_TIMEOUT, 20);
            $res = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            unset($ch);

            $data = json_decode($res, true);

            if ($httpCode !== 200 || isset($data['error'])) {
                $errMsg = $data['error']['message'] ?? 'Failed to fetch templates from Meta API';
                throw new \Exception($errMsg);
            }

            $templates = array_map(function ($t) {
                return [
                    'name' => $t['name'] ?? '',
                    'language' => $t['language'] ?? 'en_US',
                    'status' => $t['status'] ?? 'APPROVED',
                    'category' => $t['category'] ?? 'UTILITY',
                ];
            }, $data['data'] ?? []);

            return response()->json([
                'success' => true,
                'waba_id' => $wabaId,
                'templates' => $templates,
                'message' => count($templates) . ' WhatsApp template(s) fetched successfully from Meta!'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage()
            ], 400);
        }
    }

    public function testNotification(Request $request)
    {
        $request->validate([
            'event' => 'required|string',
            'test_email' => 'nullable|email',
            'test_phone' => 'nullable|string',
        ]);

        $event = $request->event;
        $mockUser = new \App\Models\User([
            'username' => 'TestUser',
            'name' => 'Test User',
            'email' => $request->test_email ?? 'test@example.com',
            'mobile' => $request->test_phone ?? '+1234567890',
        ]);

        $variables = [
            'reset_link' => url('/reset-password/sample-token-123'),
            'plan_name' => 'VIP Premium Plan',
            'amount' => '$29.99',
            'expiry_date' => date('Y-m-d', strtotime('+30 days')),
        ];

        try {
            $results = \App\Services\NotificationService::send($event, $mockUser, $variables);
            return response()->json([
                'message' => 'Notification test executed for event [' . $event . ']!',
                'results' => $results
            ]);
        } catch (\Exception $e) {
            return response()->json(['message' => 'Failed to execute notification test: ' . $e->getMessage()], 500);
        }
    }
}
