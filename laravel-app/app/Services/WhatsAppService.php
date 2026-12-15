<?php

namespace App\Services;

class WhatsAppService
{
    /**
     * Send a WhatsApp message dynamically via configured provider (Meta Cloud API or BipSMS).
     *
     * @param string $recipient Phone number
     * @param string $message Message body
     * @param array $options Additional options
     * @return array
     */
    public static function send($recipient, $message, $options = [])
    {
        $provider = $options['provider'] ?? \App\Models\Setting::getVal('whatsapp_provider') ?? 'meta';

        if ($provider === 'meta') {
            return self::sendMeta($recipient, $message, $options);
        }

        return self::sendBipSms($recipient, $message, 'text', $options);
    }

    /**
     * Send a WhatsApp message via Meta Cloud API.
     *
     * @param string $recipient Phone number with country code
     * @param string $message Message body text
     * @param array $options (meta_token, meta_phone_id, template, language, etc.)
     * @return array
     */
    public static function sendMeta($recipient, $message, $options = [])
    {
        $token = $options['meta_token'] ?? \App\Models\Setting::getVal('whatsapp_meta_token');
        $phoneId = $options['meta_phone_id'] ?? \App\Models\Setting::getVal('whatsapp_meta_phone_id');
        $template = $options['template'] ?? \App\Models\Setting::getVal('whatsapp_meta_template');
        $language = $options['language'] ?? 'en_US';

        if (empty($token) || empty($phoneId) || !preg_match('/^[a-zA-Z0-9_-]+$/', (string) $phoneId)) {
            return [
                'success' => false,
                'message' => 'Meta API credentials missing or invalid (Access Token or Phone Number ID).'
            ];
        }

        // Format recipient to E.164 digits only
        $recipientFormatted = preg_replace('/[^0-9]/', '', $recipient);

        $url = "https://graph.facebook.com/v18.0/{$phoneId}/messages";

        // Build Meta Cloud API payload (Template or Text message)
        if (!empty($template)) {
            $payload = [
                'messaging_product' => 'whatsapp',
                'to' => $recipientFormatted,
                'type' => 'template',
                'template' => [
                    'name' => $template,
                    'language' => [
                        'code' => $language
                    ]
                ]
            ];
        } else {
            $payload = [
                'messaging_product' => 'whatsapp',
                'recipient_type' => 'individual',
                'to' => $recipientFormatted,
                'type' => 'text',
                'text' => [
                    'preview_url' => false,
                    'body' => $message
                ]
            ];
        }

        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $url);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            "Authorization: Bearer {$token}",
            "Content-Type: application/json"
        ]);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
        curl_setopt($ch, CURLOPT_TIMEOUT, 20);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        unset($ch);

        if ($error) {
            return [
                'success' => false,
                'message' => "cURL Error: " . $error
            ];
        }

        $result = json_decode($response, true);

        if ($httpCode === 200 || $httpCode === 201) {
            return [
                'success' => true,
                'message' => 'Meta WhatsApp message sent successfully!',
                'data' => $result
            ];
        }

        $errMsg = $result['error']['message'] ?? ("API Error: HTTP Code " . $httpCode);
        return [
            'success' => false,
            'message' => "Meta API Error: " . $errMsg,
            'data' => $result
        ];
    }

    /**
     * Send a WhatsApp message via BipSMS.
     *
     * @param string $recipient Phone number
     * @param string $message Message body
     * @param string $type Message type (text, media, document)
     * @param array $options Additional options (secret, account, etc.)
     * @return array
     */
    public static function sendBipSms($recipient, $message, $type = 'text', $options = [])
    {
        $url = "https://app.bipsms.com/api/send/whatsapp";
        
        $data = [
            "secret" => $options['secret'] ?? \App\Models\Setting::getVal('whatsapp_bipsms_secret'),
            "account" => $options['account'] ?? \App\Models\Setting::getVal('whatsapp_bipsms_account'),
            "recipient" => $recipient,
            "type" => $type,
            "message" => $message
        ];

        // Ensure recipient is formatted correctly (strip non-numeric except +)
        $data['recipient'] = preg_replace('/[^0-9+]/', '', $data['recipient']);

        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $url);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $data);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
        curl_setopt($ch, CURLOPT_TIMEOUT, 20);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        unset($ch);

        if ($error) {
            return [
                'success' => false,
                'message' => "cURL Error: " . $error
            ];
        }

        $result = json_decode($response, true);

        if ($httpCode === 200 && (isset($result['status']) && $result['status'] == 200)) {
            return [
                'success' => true,
                'message' => $result['message'] ?? 'WhatsApp message sent!',
                'data' => $result['data'] ?? []
            ];
        }

        return [
            'success' => false,
            'message' => $result['message'] ?? "API Error: HTTP Code " . $httpCode . ", Response: " . $response,
            'data' => $result
        ];
    }
}
