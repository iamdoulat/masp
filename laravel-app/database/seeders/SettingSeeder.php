<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Setting;

class SettingSeeder extends Seeder
{
    public function run(): void
    {
        $defaults = [
            'notification_welcome_email_enabled' => '1',
            'notification_welcome_sms_enabled' => '0',
            'notification_welcome_whatsapp_enabled' => '0',
            'notification_welcome_email_subject' => 'Welcome to {app_name}!',
            'notification_welcome_email_body' => "Hello {username},\n\nWelcome to {app_name}! Your account has been created successfully. Log in at: {login_url}\n\nThank you!",
            'notification_welcome_sms_body' => 'Welcome to {app_name}, {username}! Log in at {login_url}',
            'notification_welcome_whatsapp_body' => 'Welcome to {app_name}, {username}! Log in at {login_url}',

            'notification_password_reset_email_enabled' => '1',
            'notification_password_reset_sms_enabled' => '0',
            'notification_password_reset_whatsapp_enabled' => '0',
            'notification_password_reset_email_subject' => 'Password Reset Request - {app_name}',
            'notification_password_reset_email_body' => "Hello {username},\n\nClick the link below to reset your password:\n\n{reset_link}\n\nIf you did not request this, please ignore this email.",
            'notification_password_reset_sms_body' => 'Reset your {app_name} password here: {reset_link}',
            'notification_password_reset_whatsapp_body' => 'Reset your {app_name} password here: {reset_link}',

            'notification_purchase_email_enabled' => '1',
            'notification_purchase_sms_enabled' => '0',
            'notification_purchase_whatsapp_enabled' => '0',
            'notification_purchase_email_subject' => 'Subscription Purchase Receipt - {app_name}',
            'notification_purchase_email_body' => "Hello {username},\n\nThank you for purchasing the {plan_name} plan for {amount}. Your subscription is active until {expiry_date}.",
            'notification_purchase_sms_body' => 'Payment received for {plan_name} ({amount}). Thank you for choosing {app_name}!',
            'notification_purchase_whatsapp_body' => 'Payment received for {plan_name} ({amount}). Thank you for choosing {app_name}!',

            'notification_expiry_email_enabled' => '1',
            'notification_expiry_sms_enabled' => '0',
            'notification_expiry_whatsapp_enabled' => '0',
            'notification_expiry_email_subject' => 'Subscription Expiry Notice - {app_name}',
            'notification_expiry_email_body' => "Hello {username},\n\nYour {plan_name} subscription will expire on {expiry_date}. Please renew to avoid losing access.",
            'notification_expiry_sms_body' => 'Notice: Your {app_name} {plan_name} subscription expires on {expiry_date}.',
            'notification_expiry_whatsapp_body' => 'Notice: Your {app_name} {plan_name} subscription expires on {expiry_date}.',

            'notification_device_reset_email_enabled' => '1',
            'notification_device_reset_sms_enabled' => '0',
            'notification_device_reset_whatsapp_enabled' => '0',
            'notification_device_reset_email_subject' => 'Device Lock Reset Notification - {app_name}',
            'notification_device_reset_email_body' => "Hello {username},\n\nYour bound device lock has been reset by an administrator. You may now log in from a new device.",
            'notification_device_reset_sms_body' => '{app_name}: Your device lock has been reset. You can now log in on a new device.',
            'notification_device_reset_whatsapp_body' => '{app_name}: Your device lock has been reset. You can now log in on a new device.',
        ];

        foreach ($defaults as $key => $val) {
            Setting::firstOrCreate(
                ['key' => $key],
                ['value' => $val, 'group' => 'notifications']
            );
        }
    }
}
