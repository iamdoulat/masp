<?php

namespace App\Services;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

class NotificationService
{
    /**
     * Send a system notification event to a user across enabled channels.
     *
     * @param string $event (welcome, password_reset, purchase, expiry, device_reset)
     * @param User $user Target user
     * @param array $variables Variable replacement key-value map (e.g. ['reset_link' => '...', 'plan_name' => '...'])
     * @return array Status results per channel
     */
    public static function send($event, User $user, array $variables = [])
    {
        $appName = Setting::getVal('app_name', 'MASP');
        $defaultVariables = [
            'username' => $user->username ?? $user->name ?? 'User',
            'email' => $user->email ?? '',
            'mobile' => $user->mobile ?? '',
            'app_name' => $appName,
            'login_url' => url('/login'),
        ];

        $mergedVariables = array_merge($defaultVariables, $variables);

        $results = [
            'email' => null,
            'sms' => null,
            'whatsapp' => null,
        ];

        // 1. Email Notification
        if (Setting::getVal("notification_{$event}_email_enabled") === '1') {
            $subject = Setting::getVal("notification_{$event}_email_subject", self::getDefaultSubject($event));
            $body = Setting::getVal("notification_{$event}_email_body", self::getDefaultEmailBody($event));

            $subject = self::replaceVariables($subject, $mergedVariables);
            $body = self::replaceVariables($body, $mergedVariables);

            try {
                if (!empty($user->email)) {
                    Mail::raw($body, function ($message) use ($user, $subject, $appName) {
                        $fromAddress = Setting::getVal('smtp_from_address', config('mail.from.address'));
                        $fromName = Setting::getVal('smtp_from_name', $appName);
                        if ($fromAddress) {
                            $message->from($fromAddress, $fromName);
                        }
                        $message->to($user->email)->subject($subject);
                    });
                    $results['email'] = ['success' => true, 'message' => 'Email sent'];
                }
            } catch (\Exception $e) {
                Log::error("Failed to send {$event} email to {$user->email}: " . $e->getMessage());
                $results['email'] = ['success' => false, 'message' => $e->getMessage()];
            }
        }

        // 2. SMS Notification
        if (Setting::getVal("notification_{$event}_sms_enabled") === '1') {
            $smsBody = Setting::getVal("notification_{$event}_sms_body", self::getDefaultSmsBody($event));
            $smsBody = self::replaceVariables($smsBody, $mergedVariables);

            if (!empty($user->mobile)) {
                $results['sms'] = SmsService::send($user->mobile, $smsBody);
            }
        }

        // 3. WhatsApp Notification
        if (Setting::getVal("notification_{$event}_whatsapp_enabled") === '1') {
            $waBody = Setting::getVal("notification_{$event}_whatsapp_body", self::getDefaultWhatsappBody($event));
            $waBody = self::replaceVariables($waBody, $mergedVariables);

            if (!empty($user->mobile)) {
                $results['whatsapp'] = WhatsAppService::send($user->mobile, $waBody);
            }
        }

        return $results;
    }

    /**
     * Replace template variables {var_name} with actual values.
     */
    protected static function replaceVariables($text, array $variables)
    {
        foreach ($variables as $key => $val) {
            $text = str_replace('{' . $key . '}', (string)$val, $text);
        }
        return $text;
    }

    protected static function getDefaultSubject($event)
    {
        return match ($event) {
            'welcome' => 'Welcome to {app_name}!',
            'password_reset' => 'Password Reset Request - {app_name}',
            'purchase' => 'Subscription Purchase Receipt - {app_name}',
            'expiry' => 'Subscription Expiry Notice - {app_name}',
            'device_reset' => 'Device Lock Reset Notification - {app_name}',
            default => 'Notification from {app_name}',
        };
    }

    protected static function getDefaultEmailBody($event)
    {
        return match ($event) {
            'welcome' => "Hello {username},\n\nWelcome to {app_name}! Your account has been successfully created. You can log in anytime at: {login_url}\n\nThank you!",
            'password_reset' => "Hello {username},\n\nWe received a request to reset your password. Click the link below to reset your password:\n\n{reset_link}\n\nIf you did not request this, please ignore this email.",
            'purchase' => "Hello {username},\n\nThank you for purchasing the {plan_name} plan for {amount}. Your subscription is now active until {expiry_date}.\n\nThank you for choosing {app_name}!",
            'expiry' => "Hello {username},\n\nYour {plan_name} subscription will expire on {expiry_date}. Please renew your plan to maintain uninterrupted service.",
            'device_reset' => "Hello {username},\n\nYour bound device lock has been reset by an administrator. You may now log in from a new device.\n\nLogin URL: {login_url}",
            default => "Hello {username},\n\nYou have a new notification from {app_name}.",
        };
    }

    protected static function getDefaultSmsBody($event)
    {
        return match ($event) {
            'welcome' => "Welcome to {app_name}, {username}! Login at {login_url}",
            'password_reset' => "Reset your {app_name} password here: {reset_link}",
            'purchase' => "Payment received for {plan_name} ({amount}). Thank you for choosing {app_name}!",
            'expiry' => "Notice: Your {app_name} {plan_name} subscription expires on {expiry_date}.",
            'device_reset' => "{app_name}: Your device lock has been reset. You can now log in on a new device.",
            default => "Notification from {app_name} for {username}.",
        };
    }

    protected static function getDefaultWhatsappBody($event)
    {
        return self::getDefaultSmsBody($event);
    }
}
