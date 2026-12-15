<?php

namespace App\Services;

class SmsService
{
    /**
     * Send an SMS dynamically via configured provider.
     *
     * @param string $phone Recipient phone number
     * @param string $message Message content
     * @param array $options
     * @return array
     */
    public static function send($phone, $message, $options = [])
    {
        $provider = $options['provider'] ?? \App\Models\Setting::getVal('sms_provider', 'twilio');

        if ($provider === 'bipsms') {
            return self::sendBipSms($phone, $message, $options);
        }

        // Default BipSMS / Twilio fallback
        return self::sendBipSms($phone, $message, $options);
    }

    /**
     * Send an SMS via BipSMS.
     *
     * @param string $phone Recipient phone number
     * @param string $message Message content
     * @param array $options Additional options (secret, mode, device, sim)
     * @return array
     */
    public static function sendBipSms($phone, $message, $options = [])
    {
        $url = "https://app.bipsms.com/api/send/sms";
        
        $data = [
            "secret" => $options['secret'] ?? \App\Models\Setting::getVal('sms_bipsms_secret'),
            "mode" => $options['mode'] ?? \App\Models\Setting::getVal('sms_bipsms_mode', 'devices'),
            "phone" => $phone,
            "message" => $message
        ];

        if ($data['mode'] === 'devices') {
            $data['device'] = $options['device'] ?? \App\Models\Setting::getVal('sms_bipsms_device');
            $data['sim'] = $options['sim'] ?? \App\Models\Setting::getVal('sms_bipsms_sim', 1);
        }

        // Ensure phone is formatted correctly
        $data['phone'] = preg_replace('/[^0-9+]/', '', $data['phone']);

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
                'message' => $result['message'] ?? 'SMS sent!',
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
