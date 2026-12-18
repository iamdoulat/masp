import AdminLayout from '@/Layouts/AdminLayout';
import { Head, router } from '@inertiajs/react';
import { FormEvent, ReactNode, useState, useRef } from 'react';
import toast from 'react-hot-toast';
import axios from 'axios';

interface SettingItem { key: string; value: string; group: string; }

const TABS = ['General', 'Payment Methods', 'Email/SMTP', 'SMS', 'WhatsApp', 'Notifications'] as const;
type Tab = typeof TABS[number];

const NOTIFICATION_EVENTS = [
    {
        id: 'welcome',
        label: 'Welcome & Registration',
        icon: '🎉',
        description: 'Sent to users upon successful registration',
        vars: ['{username}', '{email}', '{app_name}', '{login_url}'],
        defaultSubject: 'Welcome to {app_name}!',
        defaultEmailBody: "Hello {username},\n\nWelcome to {app_name}! Your account has been created successfully. Log in at: {login_url}\n\nThank you!",
        defaultSmsBody: "Welcome to {app_name}, {username}! Log in at {login_url}",
        defaultWaBody: "Welcome to {app_name}, {username}! Log in at {login_url}",
        presets: [
            {
                name: '💼 Professional',
                subject: 'Welcome to {app_name} - Account Confirmation',
                emailBody: "Dear {username},\n\nThank you for creating an account with {app_name}.\n\nYou can access your dashboard here: {login_url}\n\nBest regards,\nThe {app_name} Team",
                smsBody: "Dear {username}, welcome to {app_name}. Access your account at {login_url}",
                waBody: "Dear {username}, welcome to {app_name}. Access your account at {login_url}",
            },
            {
                name: '🎈 Friendly & Warm',
                subject: "We're so glad you're here! 🎉 Welcome to {app_name}",
                emailBody: "Hi {username}! 👋\n\nWelcome to {app_name}! We are thrilled to have you join our community.\n\nReady to get started? Log in to your account: {login_url}\n\nCheers,\nYour friends at {app_name}",
                smsBody: "Hi {username}! 🎉 Welcome to {app_name}. Get started at {login_url}",
                waBody: "Hi {username}! 🎉 Welcome to {app_name}. Get started at {login_url}",
            },
            {
                name: '⚡ Direct & Concise',
                subject: '{app_name} Account Activated',
                emailBody: "Hello {username},\n\nYour {app_name} account is now active.\n\nLogin link: {login_url}",
                smsBody: "{app_name}: Account active for {username}. Login: {login_url}",
                waBody: "{app_name}: Account active for {username}. Login: {login_url}",
            }
        ]
    },
    {
        id: 'password_reset',
        label: 'Password Reset',
        icon: '🔐',
        description: 'Sent when a user requests a password reset',
        vars: ['{username}', '{reset_link}', '{app_name}'],
        defaultSubject: 'Password Reset Request - {app_name}',
        defaultEmailBody: "Hello {username},\n\nClick the link below to reset your password:\n\n{reset_link}\n\nIf you did not request this, please ignore this email.",
        defaultSmsBody: "Reset your {app_name} password here: {reset_link}",
        defaultWaBody: "Reset your {app_name} password here: {reset_link}",
        presets: [
            {
                name: '💼 Standard Security',
                subject: 'Password Reset Request - {app_name}',
                emailBody: "Hello {username},\n\nWe received a request to reset your password for your {app_name} account.\n\nReset link: {reset_link}\n\nThis link will expire soon. If you didn't request this, please secure your account immediately.",
                smsBody: "{app_name} Security: Reset your password at {reset_link}",
                waBody: "{app_name} Security: Reset your password at {reset_link}",
            },
            {
                name: '⚠️ High Security Alert',
                subject: 'Action Required: Reset your {app_name} password',
                emailBody: "Attention {username},\n\nA password reset request was initiated for your {app_name} account.\n\nClick here to reset: {reset_link}\n\nIf you did NOT request this, please contact support immediately.",
                smsBody: "ALERT: Password reset requested for {username}. Link: {reset_link}",
                waBody: "ALERT: Password reset requested for {username}. Link: {reset_link}",
            }
        ]
    },
    {
        id: 'purchase',
        label: 'Subscription Purchase Receipt',
        icon: '💳',
        description: 'Sent after a user successfully subscribes or purchases a plan',
        vars: ['{username}', '{plan_name}', '{amount}', '{expiry_date}', '{app_name}'],
        defaultSubject: 'Subscription Purchase Receipt - {app_name}',
        defaultEmailBody: "Hello {username},\n\nThank you for purchasing the {plan_name} plan for {amount}. Your subscription is active until {expiry_date}.",
        defaultSmsBody: "Payment received for {plan_name} ({amount}). Thank you for choosing {app_name}!",
        defaultWaBody: "Payment received for {plan_name} ({amount}). Thank you for choosing {app_name}!",
        presets: [
            {
                name: '💼 Formal Receipt',
                subject: 'Payment Confirmation & Receipt - {app_name}',
                emailBody: "Dear {username},\n\nThank you for your purchase.\n\nPlan: {plan_name}\nAmount Paid: {amount}\nValid Until: {expiry_date}\n\nYour invoice is now archived in your portal.\n\nRegards,\n{app_name} Billing",
                smsBody: "Payment confirmed: {plan_name} ({amount}). Valid until {expiry_date}. - {app_name}",
                waBody: "Payment confirmed: {plan_name} ({amount}). Valid until {expiry_date}. - {app_name}",
            },
            {
                name: '🚀 Celebratory VIP',
                subject: "You're All Set! 🚀 {plan_name} Plan Activated",
                emailBody: "Awesome news, {username}! 🎉\n\nYour payment of {amount} for {plan_name} was successful! You now have full access to all premium features until {expiry_date}.\n\nThank you for elevating your experience with {app_name}!",
                smsBody: "🎉 {plan_name} activated for {username}! Enjoy full access until {expiry_date}.",
                waBody: "🎉 {plan_name} activated for {username}! Enjoy full access until {expiry_date}.",
            }
        ]
    },
    {
        id: 'expiry',
        label: 'Subscription Expiry Notice',
        icon: '⏰',
        description: 'Sent before or when a user subscription is about to expire',
        vars: ['{username}', '{plan_name}', '{expiry_date}', '{app_name}'],
        defaultSubject: 'Subscription Expiry Notice - {app_name}',
        defaultEmailBody: "Hello {username},\n\nYour {plan_name} subscription will expire on {expiry_date}. Please renew to avoid losing access.",
        defaultSmsBody: "Notice: Your {app_name} {plan_name} subscription expires on {expiry_date}.",
        defaultWaBody: "Notice: Your {app_name} {plan_name} subscription expires on {expiry_date}.",
        presets: [
            {
                name: '💼 Standard Expiry',
                subject: 'Notice: Your {plan_name} Subscription Expiry',
                emailBody: "Hello {username},\n\nThis is a friendly reminder that your {plan_name} plan is set to expire on {expiry_date}.\n\nTo ensure uninterrupted service, please renew your subscription before the expiration date.",
                smsBody: "{app_name}: Your {plan_name} subscription expires on {expiry_date}. Please renew.",
                waBody: "{app_name}: Your {plan_name} subscription expires on {expiry_date}. Please renew.",
            },
            {
                name: '⚠️ Urgent Warning',
                subject: '⚠️ Action Required: {plan_name} Plan Expiring Soon',
                emailBody: "Attention {username},\n\nYour {plan_name} subscription will expire on {expiry_date}.\n\nIf not renewed, your account features will be downgraded. Log in now to renew your plan.",
                smsBody: "URGENT: Your {app_name} {plan_name} expires on {expiry_date}. Renew to avoid disruption.",
                waBody: "URGENT: Your {app_name} {plan_name} expires on {expiry_date}. Renew to avoid disruption.",
            }
        ]
    },
    {
        id: 'device_reset',
        label: 'Device Lock Reset Notice',
        icon: '📱',
        description: 'Sent when an admin clears a user\'s bound device lock',
        vars: ['{username}', '{app_name}', '{login_url}'],
        defaultSubject: 'Device Lock Reset Notification - {app_name}',
        defaultEmailBody: "Hello {username},\n\nYour bound device lock has been reset by an administrator. You may now log in from a new device.",
        defaultSmsBody: "{app_name}: Your device lock has been reset. You can now log in on a new device.",
        defaultWaBody: "{app_name}: Your device lock has been reset. You can now log in on a new device.",
        presets: [
            {
                name: '💼 Standard Notice',
                subject: 'Device Lock Reset Notification - {app_name}',
                emailBody: "Dear {username},\n\nYour device lock binding has been cleared by a system administrator.\n\nYou can now sign in from a new browser or device at: {login_url}\n\nRegards,\n{app_name} Support",
                smsBody: "{app_name}: Device lock cleared. Log in at {login_url}",
                waBody: "{app_name}: Device lock cleared. Log in at {login_url}",
            },
            {
                name: '🔐 Security Notice',
                subject: 'Security Alert: Bound Device Cleared for {username}',
                emailBody: "Hello {username},\n\nYour registered device lock on {app_name} was reset.\n\nIf you requested this change, you can now log in from your new device: {login_url}\n\nIf you did not request this, please contact administrator immediately.",
                smsBody: "Security Alert: {app_name} device binding reset. Login: {login_url}",
                waBody: "Security Alert: {app_name} device binding reset. Login: {login_url}",
            }
        ]
    },
];

const PAYMENT_METHODS = [
    { id: 'offline', label: 'Offline / Manual', icon: '💵', description: 'Accept payments manually (cash, bank transfer, etc.)' },
    { id: 'paypal', label: 'PayPal', icon: '🅿️', description: 'Accept payments via PayPal' },
    { id: 'stripe', label: 'Stripe', icon: '💳', description: 'Accept credit/debit card payments' },
    { id: 'wise', label: 'Wise', icon: '🌐', description: 'Accept international transfers via Wise' },
    { id: 'payoneer', label: 'Payoneer', icon: '🏦', description: 'Accept payments via Payoneer' },
    { id: 'bank', label: 'Bank Transfer', icon: '🏧', description: 'Direct bank transfer payments' },
];

const SMTP_FIELDS = [
    { key: 'smtp_host', label: 'SMTP Host', placeholder: 'smtp.gmail.com', type: 'text' },
    { key: 'smtp_port', label: 'SMTP Port', placeholder: '587', type: 'text' },
    { key: 'smtp_encryption', label: 'Encryption', placeholder: 'tls', type: 'select', options: ['tls', 'ssl', 'none'] },
    { key: 'smtp_username', label: 'Username', placeholder: 'your@email.com', type: 'text' },
    { key: 'smtp_password', label: 'Password', placeholder: '••••••••', type: 'password' },
    { key: 'smtp_from_address', label: 'From Address', placeholder: 'noreply@masp.com', type: 'text' },
    { key: 'smtp_from_name', label: 'From Name', placeholder: 'MASP', type: 'text' },
];

const GENERAL_FIELDS = [
    { key: 'app_name', label: 'App Name', placeholder: 'MASP' },
    { key: 'app_title', label: 'App Title', placeholder: 'Premium Multi-Streaming Platform' },
    { key: 'app_email', label: 'Contact Email', placeholder: 'contact@example.com' },
    { key: 'app_mobile', label: 'Contact Mobile', placeholder: '+1 234 567 890' },
    { key: 'app_version', label: 'Version Control', placeholder: '1.0.0' },
];

const SOCIAL_FIELDS = [
    { key: 'social_facebook', label: 'Facebook URL', placeholder: 'https://facebook.com/...' },
    { key: 'social_twitter', label: 'Twitter URL', placeholder: 'https://twitter.com/...' },
    { key: 'social_instagram', label: 'Instagram URL', placeholder: 'https://instagram.com/...' },
    { key: 'social_linkedin', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/...' },
];

const SMS_PROVIDERS = [
    { id: 'twilio', label: 'Twilio' },
    { id: 'bipsms', label: 'BipSMS' },
];

const WHATSAPP_PROVIDERS = [
    { id: 'meta', label: 'Meta' },
    { id: 'bipsms', label: 'BipSMS' },
];

export default function Settings({ settings }: { settings: SettingItem[] }) {
    const [activeTab, setActiveTab] = useState<Tab>('General');
    const [saving, setSaving] = useState(false);

    // Helper to get setting value by key
    const getVal = (key: string) => settings.find(s => s.key === key)?.value || '';

    // General config state
    const [general, setGeneral] = useState<Record<string, string>>(() => {
        const map: Record<string, string> = {};
        [...GENERAL_FIELDS, ...SOCIAL_FIELDS, { key: 'app_address' }].forEach(f => {
            map[f.key] = getVal(f.key) || '';
        });
        return map;
    });

    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [faviconFile, setFaviconFile] = useState<File | null>(null);

    // Payment method toggles
    const [paymentEnabled, setPaymentEnabled] = useState<Record<string, boolean>>(() => {
        const map: Record<string, boolean> = {};
        PAYMENT_METHODS.forEach(m => { map[m.id] = getVal(`payment_${m.id}_enabled`) === '1'; });
        return map;
    });

    // Payment method details
    const [paymentDetails, setPaymentDetails] = useState<Record<string, string>>(() => {
        const map: Record<string, string> = {};
        PAYMENT_METHODS.forEach(m => { map[m.id] = getVal(`payment_${m.id}_details`) || ''; });
        return map;
    });

    // SMTP state
    const [smtp, setSmtp] = useState<Record<string, string>>(() => {
        const map: Record<string, string> = {};
        SMTP_FIELDS.forEach(f => { map[f.key] = getVal(f.key) || ''; });
        return map;
    });

    // SMS State
    const [sms, setSms] = useState<Record<string, string>>(() => {
        return {
            provider: getVal('sms_provider') || 'twilio',
            twilio_sid: getVal('sms_twilio_sid') || '',
            twilio_token: getVal('sms_twilio_token') || '',
            twilio_from: getVal('sms_twilio_from') || '',
            bipsms_secret: getVal('sms_bipsms_secret') || '',
            bipsms_mode: getVal('sms_bipsms_mode') || 'devices',
            bipsms_device: getVal('sms_bipsms_device') || '',
            bipsms_sim: getVal('sms_bipsms_sim') || '1',
        };
    });

    // WhatsApp State
    const [whatsapp, setWhatsapp] = useState<Record<string, string>>(() => {
        return {
            provider: getVal('whatsapp_provider') || 'meta',
            meta_token: getVal('whatsapp_meta_token') || '',
            meta_phone_id: getVal('whatsapp_meta_phone_id') || '',
            meta_waba_id: getVal('whatsapp_meta_waba_id') || '',
            meta_template: getVal('whatsapp_meta_template') || '',
            bipsms_secret: getVal('whatsapp_bipsms_secret') || '',
            bipsms_account: getVal('whatsapp_bipsms_account') || '',
        };
    });

    // Notifications State
    const [notifications, setNotifications] = useState<Record<string, string>>(() => {
        const map: Record<string, string> = {};
        NOTIFICATION_EVENTS.forEach(ev => {
            map[`${ev.id}_email_enabled`] = getVal(`notification_${ev.id}_email_enabled`) ?? '1';
            map[`${ev.id}_sms_enabled`] = getVal(`notification_${ev.id}_sms_enabled`) ?? '0';
            map[`${ev.id}_whatsapp_enabled`] = getVal(`notification_${ev.id}_whatsapp_enabled`) ?? '0';

            map[`${ev.id}_email_subject`] = getVal(`notification_${ev.id}_email_subject`) || ev.defaultSubject;
            map[`${ev.id}_email_body`] = getVal(`notification_${ev.id}_email_body`) || ev.defaultEmailBody;
            map[`${ev.id}_sms_body`] = getVal(`notification_${ev.id}_sms_body`) || ev.defaultSmsBody;
            map[`${ev.id}_whatsapp_body`] = getVal(`notification_${ev.id}_whatsapp_body`) || ev.defaultWaBody;
        });
        return map;
    });

    const [testNotifEmail, setTestNotifEmail] = useState('');
    const [testNotifPhone, setTestNotifPhone] = useState('');
    const [testingNotif, setTestingNotif] = useState<string | null>(null);

    const handleTestNotification = async (eventId: string) => {
        setTestingNotif(eventId);
        try {
            const res = await axios.post('/admin/settings/test-notification', {
                event: eventId,
                test_email: testNotifEmail || undefined,
                test_phone: testNotifPhone || undefined,
            });
            toast.success(res.data.message || `Test notification sent for [${eventId}]!`);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to trigger test notification.');
        } finally {
            setTestingNotif(null);
        }
    };

    const handleApplyPreset = (eventId: string, preset: { name: string; subject: string; emailBody: string; smsBody: string; waBody: string }) => {
        setNotifications(prev => ({
            ...prev,
            [`${eventId}_email_subject`]: preset.subject,
            [`${eventId}_email_body`]: preset.emailBody,
            [`${eventId}_sms_body`]: preset.smsBody,
            [`${eventId}_whatsapp_body`]: preset.waBody,
        }));
        toast.success(`Applied '${preset.name}' template preset! Click 'Save All Settings' to persist.`);
    };

    const [templatesList, setTemplatesList] = useState<{ name: string; language: string; status: string; category?: string }[]>(() => {
        try {
            const cached = getVal('whatsapp_meta_templates_cache');
            return cached ? JSON.parse(cached) : [];
        } catch (e) {
            return [];
        }
    });
    const [loadingTemplates, setLoadingTemplates] = useState(false);

    const handleFetchWhatsappTemplates = async () => {
        if (!whatsapp.meta_token) {
            toast.error('Please enter Meta Access Token first');
            return;
        }
        setLoadingTemplates(true);
        try {
            const res = await axios.post('/admin/settings/fetch-whatsapp-templates', {
                whatsapp_meta_token: whatsapp.meta_token,
                whatsapp_meta_phone_id: whatsapp.meta_phone_id,
                whatsapp_meta_waba_id: whatsapp.meta_waba_id,
            });
            if (res.data.success) {
                const list = res.data.templates || [];
                setTemplatesList(list);
                if (res.data.waba_id && !whatsapp.meta_waba_id) {
                    setWhatsapp(prev => ({ ...prev, meta_waba_id: res.data.waba_id }));
                }
                toast.success(res.data.message || 'Templates loaded successfully!');
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to fetch Meta WhatsApp templates');
        } finally {
            setLoadingTemplates(false);
        }
    };

    const logoInputRef = useRef<HTMLInputElement>(null);
    const faviconInputRef = useRef<HTMLInputElement>(null);

    const [testEmail, setTestEmail] = useState('');
    const [testingEmail, setTestingEmail] = useState(false);

    const handleTestEmail = async () => {
        if (!testEmail) return;
        setTestingEmail(true);

        const payload = {
            test_email: testEmail,
            smtp_host: smtp.smtp_host,
            smtp_port: smtp.smtp_port,
            smtp_encryption: smtp.smtp_encryption,
            smtp_username: smtp.smtp_username,
            smtp_password: smtp.smtp_password,
            smtp_from_address: smtp.smtp_from_address,
            smtp_from_name: smtp.smtp_from_name,
        };

        try {
            const res = await axios.post('/admin/settings/test-email', payload);
            toast.success(res.data.message || 'Test email sent successfully!');
            setTestEmail('');
        } catch (error: any) {
            const msg = error.response?.data?.message || 'Failed to send test email.';
            toast.error(msg);
        } finally {
            setTestingEmail(false);
        }
    };

    const [testPhoneSms, setTestPhoneSms] = useState('');
    const [testingSms, setTestingSms] = useState(false);

    const handleTestSms = async () => {
        if (!testPhoneSms) return;
        setTestingSms(true);
        try {
            const payload = {
                test_phone: testPhoneSms,
                sms_provider: sms.provider,
                sms_twilio_sid: sms.twilio_sid,
                sms_twilio_token: sms.twilio_token,
                sms_twilio_from: sms.twilio_from,
                sms_bipsms_secret: sms.bipsms_secret,
                sms_bipsms_mode: sms.bipsms_mode,
                sms_bipsms_device: sms.bipsms_device,
                sms_bipsms_sim: sms.bipsms_sim,
            };
            const res = await axios.post('/admin/settings/test-sms', payload);
            toast.success(res.data.message || 'Test SMS sent successfully!');
            setTestPhoneSms('');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to send test SMS.');
        } finally {
            setTestingSms(false);
        }
    };

    const [testPhoneWa, setTestPhoneWa] = useState('');
    const [testingWa, setTestingWa] = useState(false);

    const handleTestWhatsapp = async () => {
        if (!testPhoneWa) return;
        setTestingWa(true);
        try {
            const payload = {
                test_phone: testPhoneWa,
                whatsapp_provider: whatsapp.provider,
                whatsapp_meta_token: whatsapp.meta_token,
                whatsapp_meta_phone_id: whatsapp.meta_phone_id,
                whatsapp_bipsms_secret: whatsapp.bipsms_secret,
                whatsapp_bipsms_account: whatsapp.bipsms_account,
            };
            const res = await axios.post('/admin/settings/test-whatsapp', payload);
            toast.success(res.data.message || 'Test WhatsApp message sent successfully!');
            setTestPhoneWa('');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to send test WhatsApp message.');
        } finally {
            setTestingWa(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (file: File | null) => void, key?: string) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            setter(file);
            if (key) {
                window.dispatchEvent(new CustomEvent('setting-updated', { detail: { key, value: file } }));
            }
        }
    };

    const handleGeneralChange = (key: string, value: string) => {
        setGeneral(prev => ({ ...prev, [key]: value }));
        window.dispatchEvent(new CustomEvent('setting-updated', { detail: { key, value } }));
    };

    const saveSettings = (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);

        const allSettings: { key: string; value: string | File; group: string }[] = [];

        // General
        Object.entries(general).forEach(([key, value]) => {
            if (value !== undefined) allSettings.push({ key, value, group: 'general' });
        });

        if (logoFile) allSettings.push({ key: 'app_logo', value: logoFile, group: 'general' });
        if (faviconFile) allSettings.push({ key: 'app_favicon', value: faviconFile, group: 'general' });

        // Payment methods
        PAYMENT_METHODS.forEach(m => {
            allSettings.push({ key: `payment_${m.id}_enabled`, value: paymentEnabled[m.id] ? '1' : '0', group: 'payment' });
            if (paymentDetails[m.id]) {
                allSettings.push({ key: `payment_${m.id}_details`, value: paymentDetails[m.id], group: 'payment' });
            }
        });

        // SMTP
        SMTP_FIELDS.forEach(f => {
            if (smtp[f.key]) {
                allSettings.push({ key: f.key, value: smtp[f.key], group: 'smtp' });
            }
        });

        // SMS
        Object.entries(sms).forEach(([key, value]) => {
            if (value !== undefined) allSettings.push({ key: `sms_${key}`, value, group: 'sms' });
        });

        // WhatsApp
        Object.entries(whatsapp).forEach(([key, value]) => {
            if (value !== undefined) allSettings.push({ key: `whatsapp_${key}`, value, group: 'whatsapp' });
        });
        if (templatesList.length > 0) {
            allSettings.push({ key: 'whatsapp_meta_templates_cache', value: JSON.stringify(templatesList), group: 'whatsapp' });
        }

        // Notifications
        Object.entries(notifications).forEach(([key, value]) => {
            if (value !== undefined) allSettings.push({ key: `notification_${key}`, value, group: 'notifications' });
        });

        router.post('/admin/settings/bulk', { settings: allSettings }, {
            forceFormData: true, // Needed for file uploads in the array
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Settings saved successfully');
                setSaving(false);
                setLogoFile(null);
                setFaviconFile(null);
                if (logoInputRef.current) logoInputRef.current.value = '';
                if (faviconInputRef.current) faviconInputRef.current.value = '';
            },
            onError: () => { toast.error('Failed to save settings'); setSaving(false); },
        });
    };

    return (
        <>
            <Head title="Settings" />
            <form onSubmit={saveSettings} className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">System Settings</h1>
                        <p className="text-gray-500 dark:text-gray-400 text-sm italic">Configure platform, payments, and email.</p>
                    </div>
                    <button type="submit" disabled={saving}
                        className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold disabled:opacity-50 transition-all shadow-lg shadow-indigo-500/20 active:scale-95">
                        {saving ? 'Saving...' : 'Save All Changes'}
                    </button>
                </div>

                {/* Tabs */}
                <div className="border-b border-gray-200 dark:border-gray-800 mb-6">
                    <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                        {TABS.map(tab => (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => setActiveTab(tab)}
                                className={`
                                    whitespace-nowrap pb-4 px-1 border-b-2 font-bold text-sm transition-colors
                                    ${activeTab === tab
                                        ? 'border-indigo-600 dark:border-indigo-500 text-indigo-600 dark:text-indigo-400'
                                        : 'border-transparent text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                                    }
                                `}
                            >
                                {tab}
                            </button>
                        ))}
                    </nav>
                </div>

                {/* General Tab */}
                {activeTab === 'General' && (
                    <div className="space-y-6">
                        {/* Branding & Identity */}
                        <div className="rounded-xl bg-white dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800/50 p-6 backdrop-blur-sm shadow-sm dark:shadow-none">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Branding & Identity</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Text Fields */}
                                <div className="space-y-4">
                                    {GENERAL_FIELDS.map(f => (
                                        <div key={f.key}>
                                            <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">{f.label}</label>
                                            <input type="text" value={general[f.key] || ''} onChange={e => handleGeneralChange(f.key, e.target.value)}
                                                placeholder={f.placeholder}
                                                className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                        </div>
                                    ))}
                                </div>
                                {/* Files & Address */}
                                <div className="space-y-4">
                                    <div className="flex gap-6">
                                        <div className="flex-1">
                                            <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">App Logo</label>
                                            {getVal('app_logo') && !logoFile && (
                                                <img src={`/${getVal('app_logo')}`} alt="Logo" className="h-12 object-contain mb-3 p-2 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg shadow-sm" />
                                            )}
                                            <input type="file" accept="image/*" ref={logoInputRef} onChange={e => handleFileChange(e, setLogoFile, 'app_logo')}
                                                className="w-full text-sm text-gray-500 dark:text-gray-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-gray-100 dark:file:bg-gray-800 file:text-gray-700 dark:file:text-white hover:file:bg-gray-200 dark:hover:file:bg-gray-700" />
                                        </div>
                                        <div className="flex-1">
                                            <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Favicon</label>
                                            {getVal('app_favicon') && !faviconFile && (
                                                <img src={`/${getVal('app_favicon')}`} alt="Favicon" className="h-10 w-10 object-contain mb-3 p-1 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg shadow-sm" />
                                            )}
                                            <input type="file" accept="image/x-icon,image/png" ref={faviconInputRef} onChange={e => handleFileChange(e, setFaviconFile, 'app_favicon')}
                                                className="w-full text-sm text-gray-500 dark:text-gray-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-gray-100 dark:file:bg-gray-800 file:text-gray-700 dark:file:text-white hover:file:bg-gray-200 dark:hover:file:bg-gray-700" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Physical Address</label>
                                        <textarea value={general['app_address'] || ''} onChange={e => handleGeneralChange('app_address', e.target.value)}
                                            placeholder="123 Platform Way..." rows={4}
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none shadow-sm dark:shadow-none" />
                                    </div>
                                </div>
                            </div>
                        </div>

                         {/* Social Media */}
                        <div className="rounded-xl bg-white dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800/50 p-6 backdrop-blur-sm shadow-sm dark:shadow-none">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Social Media Accounts</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {SOCIAL_FIELDS.map(f => (
                                    <div key={f.key}>
                                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">{f.label}</label>
                                        <input type="text" value={general[f.key] || ''} onChange={e => handleGeneralChange(f.key, e.target.value)}
                                            placeholder={f.placeholder}
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Payment Methods Tab */}
                {activeTab === 'Payment Methods' && (
                    <div className="rounded-xl bg-white dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800/50 p-6 backdrop-blur-sm shadow-sm dark:shadow-none">
                        <div className="mb-6">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Payment Methods</h2>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 italic">Enable and configure accepted payment methods for live transactions.</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {PAYMENT_METHODS.map(method => (
                                <div key={method.id}
                                    className={`rounded-xl border p-5 transition-all duration-200 ${paymentEnabled[method.id] ? 'bg-indigo-50/50 dark:bg-gray-800/40 border-indigo-500/30 shadow-lg' : 'bg-gray-50/30 dark:bg-gray-950/30 border-gray-100 dark:border-gray-800/50'}`}>
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl">{method.icon}</span>
                                            <div>
                                                <h3 className={`font-bold text-sm ${paymentEnabled[method.id] ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-gray-500'}`}>{method.label}</h3>
                                                <p className="text-[11px] text-gray-500 dark:text-gray-600">{method.description}</p>
                                            </div>
                                        </div>
                                        <button type="button" onClick={() => setPaymentEnabled({ ...paymentEnabled, [method.id]: !paymentEnabled[method.id] })}
                                            className={`relative w-11 h-6 rounded-full transition-all duration-200 ${paymentEnabled[method.id] ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-gray-700'}`}>
                                            <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${paymentEnabled[method.id] ? 'translate-x-5' : 'translate-x-0'}`} />
                                        </button>
                                    </div>

                                    {paymentEnabled[method.id] && (
                                        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-800/50">
                                            <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1 block">
                                                {method.id === 'bank' ? 'Bank Details (Account Name, Number, IBAN, Swift, etc.)' :
                                                    method.id === 'offline' ? 'Instructions for manual payments' :
                                                        method.id === 'paypal' ? 'PayPal API Client ID / Secret' :
                                                            method.id === 'stripe' ? 'Stripe Secret / Publishable Key' :
                                                                method.id === 'wise' ? 'Wise API Token or Account Details' :
                                                                    'Account Email or ID'}
                                            </label>
                                            <textarea
                                                value={paymentDetails[method.id]}
                                                onChange={e => setPaymentDetails({ ...paymentDetails, [method.id]: e.target.value })}
                                                rows={3}
                                                placeholder="Enter API keys, credentials, or instructions..."
                                                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-900 dark:text-white text-sm focus:border-indigo-500 outline-none transition-colors resize-none font-mono shadow-sm dark:shadow-none"
                                            />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Email/SMTP Tab */}
                {activeTab === 'Email/SMTP' && (
                    <div className="rounded-xl bg-white dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800/50 p-6 backdrop-blur-sm shadow-sm dark:shadow-none">
                        <div className="mb-6">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">SMTP Configuration</h2>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 italic">Configure email settings for transactional notifications (password resets, receipts, alerts).</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {SMTP_FIELDS.map(field => (
                                <div key={field.key} className={field.key === 'smtp_host' ? 'md:col-span-2' : ''}>
                                    <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">{field.label}</label>
                                    {field.type === 'select' ? (
                                        <select
                                            value={smtp[field.key] || ''}
                                            onChange={e => setSmtp({ ...smtp, [field.key]: e.target.value })}
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none">
                                            <option value="">Select...</option>
                                            {field.options?.map(opt => <option key={opt} value={opt}>{opt.toUpperCase()}</option>)}
                                        </select>
                                    ) : (
                                        <input
                                            type={field.type}
                                            value={smtp[field.key] || ''}
                                            onChange={e => setSmtp({ ...smtp, [field.key]: e.target.value })}
                                            placeholder={field.placeholder}
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none"
                                        />
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Quick Presets */}
                        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800/50">
                            <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Quick Presets</p>
                            <div className="flex flex-wrap gap-2">
                                {[
                                    { name: 'Gmail', host: 'smtp.gmail.com', port: '587', enc: 'tls' },
                                    { name: 'Outlook', host: 'smtp-mail.outlook.com', port: '587', enc: 'tls' },
                                    { name: 'Yahoo', host: 'smtp.mail.yahoo.com', port: '587', enc: 'tls' },
                                    { name: 'Mailgun', host: 'smtp.mailgun.org', port: '587', enc: 'tls' },
                                ].map(preset => (
                                    <button key={preset.name} type="button"
                                        onClick={() => setSmtp({ ...smtp, smtp_host: preset.host, smtp_port: preset.port, smtp_encryption: preset.enc })}
                                        className="px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700/50 text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-white hover:border-indigo-500/30 text-xs font-bold transition-all shadow-sm">
                                        {preset.name}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Test Email Section */}
                        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800/50">
                            <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Test Email Delivery</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 block italic">You can test the above SMTP configuration before saving it.</p>
                            <div className="flex flex-col md:flex-row gap-3">
                                <input
                                    type="email"
                                    value={testEmail}
                                    onChange={e => setTestEmail(e.target.value)}
                                    placeholder="Enter test email address..."
                                    className="flex-1 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none"
                                />
                                <button
                                    type="button"
                                    onClick={handleTestEmail}
                                    disabled={testingEmail || !testEmail}
                                    className="px-6 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-white text-sm font-bold disabled:opacity-50 transition-all shadow-lg active:scale-95 whitespace-nowrap"
                                >
                                    {testingEmail ? 'Sending...' : 'Send Test'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* SMS Tab */}
                {activeTab === 'SMS' && (
                    <div className="rounded-xl bg-white dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800/50 p-6 backdrop-blur-sm shadow-sm dark:shadow-none">
                        <div className="mb-6">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">SMS Configuration</h2>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 italic">Configure SMS settings for mobile verification and alerts.</p>
                        </div>
                        <div className="space-y-6">
                            <div>
                                <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Active Provider</label>
                                <select
                                    value={sms.provider}
                                    onChange={e => setSms({ ...sms, provider: e.target.value })}
                                    className="w-full md:w-1/2 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none">
                                    {SMS_PROVIDERS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                                </select>
                            </div>

                            {sms.provider === 'twilio' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-100 dark:border-gray-800/50">
                                    <div className="md:col-span-2">
                                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Twilio Account SID</label>
                                        <input type="text" value={sms.twilio_sid} onChange={e => setSms({ ...sms, twilio_sid: e.target.value })} placeholder="AC..."
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Twilio Auth Token</label>
                                        <input type="password" value={sms.twilio_token} onChange={e => setSms({ ...sms, twilio_token: e.target.value })} placeholder="••••••••"
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Twilio From Number</label>
                                        <input type="text" value={sms.twilio_from} onChange={e => setSms({ ...sms, twilio_from: e.target.value })} placeholder="+1234567890"
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                    </div>
                                </div>
                            )}

                            {sms.provider === 'bipsms' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-100 dark:border-gray-800/50">
                                    <div className="md:col-span-2">
                                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">BipSMS API Secret</label>
                                        <input type="text" value={sms.bipsms_secret} onChange={e => setSms({ ...sms, bipsms_secret: e.target.value })} placeholder="Enter API Secret"
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Mode</label>
                                        <select value={sms.bipsms_mode} onChange={e => setSms({ ...sms, bipsms_mode: e.target.value })}
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none">
                                            <option value="devices">Android Devices</option>
                                            <option value="credits">Credits / Gateway</option>
                                        </select>
                                    </div>
                                    {sms.bipsms_mode === 'devices' && (
                                        <>
                                            <div>
                                                <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Device Unique ID</label>
                                                <input type="text" value={sms.bipsms_device} onChange={e => setSms({ ...sms, bipsms_device: e.target.value })} placeholder="Device ID"
                                                    className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">SIM Slot</label>
                                                <select value={sms.bipsms_sim} onChange={e => setSms({ ...sms, bipsms_sim: e.target.value })}
                                                    className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none">
                                                    <option value="1">SIM 1</option>
                                                    <option value="2">SIM 2</option>
                                                </select>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}

                            {/* Test SMS Section */}
                            <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800/50">
                                <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Test SMS Delivery</p>
                                <div className="flex flex-col md:flex-row gap-3">
                                    <input type="text" value={testPhoneSms} onChange={e => setTestPhoneSms(e.target.value)} placeholder="Phone with country code (e.g. +123...)"
                                        className="flex-1 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                    <button type="button" onClick={handleTestSms} disabled={testingSms || !testPhoneSms}
                                        className="px-6 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-white text-sm font-bold disabled:opacity-50 transition-all shadow-lg active:scale-95 whitespace-nowrap">
                                        {testingSms ? 'Sending...' : 'Send Test'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* WhatsApp Tab */}
                {activeTab === 'WhatsApp' && (
                    <div className="rounded-xl bg-white dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800/50 p-6 backdrop-blur-sm shadow-sm dark:shadow-none">
                        <div className="mb-6">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">WhatsApp Configuration</h2>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 italic">Configure WhatsApp settings for messaging and alerts.</p>
                        </div>
                        <div className="space-y-6">
                            <div>
                                <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Active Provider</label>
                                <select
                                    value={whatsapp.provider}
                                    onChange={e => setWhatsapp({ ...whatsapp, provider: e.target.value })}
                                    className="w-full md:w-1/2 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none">
                                    {WHATSAPP_PROVIDERS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                                </select>
                            </div>

                            {whatsapp.provider === 'meta' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-100 dark:border-gray-800/50">
                                    <div className="md:col-span-2">
                                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Meta Access Token</label>
                                        <textarea value={whatsapp.meta_token} onChange={e => setWhatsapp({ ...whatsapp, meta_token: e.target.value })} rows={2} placeholder="EAA..."
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none shadow-sm dark:shadow-none" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Phone Number ID</label>
                                        <input type="text" value={whatsapp.meta_phone_id} onChange={e => setWhatsapp({ ...whatsapp, meta_phone_id: e.target.value })} placeholder="e.g. 1234567890"
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">WhatsApp Business Account ID (WABA ID)</label>
                                        <input type="text" value={whatsapp.meta_waba_id || ''} onChange={e => setWhatsapp({ ...whatsapp, meta_waba_id: e.target.value })} placeholder="e.g. 10987654321 (auto-detectable)"
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                    </div>

                                    {/* Message Templates Section */}
                                    <div className="md:col-span-2 pt-3 border-t border-gray-100 dark:border-gray-800/50">
                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                            <div>
                                                <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">Message Templates</label>
                                                <p className="text-[11px] text-gray-400 dark:text-gray-500">Sync approved Meta message templates for broadcasts & alerts.</p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={handleFetchWhatsappTemplates}
                                                disabled={loadingTemplates || !whatsapp.meta_token}
                                                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 active:scale-95 cursor-pointer"
                                            >
                                                {loadingTemplates ? (
                                                    <>
                                                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                        <span>Fetching Meta Templates...</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <span>🔄</span>
                                                        <span>Load Templates from Meta</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase block mb-1">Select Default Template</label>
                                                <select
                                                    value={whatsapp.meta_template || ''}
                                                    onChange={e => setWhatsapp({ ...whatsapp, meta_template: e.target.value })}
                                                    className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none"
                                                >
                                                    <option value="">-- Select Meta Message Template --</option>
                                                    {templatesList.map(t => (
                                                        <option key={t.name} value={t.name}>
                                                            {t.name} ({t.language}) [{t.status}]
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase block mb-1">Or Type Name Manually</label>
                                                <input
                                                    type="text"
                                                    value={whatsapp.meta_template || ''}
                                                    onChange={e => setWhatsapp({ ...whatsapp, meta_template: e.target.value })}
                                                    placeholder="e.g. hello_world"
                                                    className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none"
                                                />
                                            </div>
                                        </div>
                                        {templatesList.length > 0 && (
                                            <div className="mt-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium flex items-center justify-between">
                                                <span>✓ <strong>{templatesList.length}</strong> template(s) loaded from Meta. Active Template: <strong className="font-bold underline">{whatsapp.meta_template || 'None selected'}</strong></span>
                                                <span className="text-[10px] uppercase font-bold opacity-80">Synced</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {whatsapp.provider === 'bipsms' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-100 dark:border-gray-800/50">
                                    <div className="md:col-span-2">
                                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">BipSMS API Secret</label>
                                        <input type="text" value={whatsapp.bipsms_secret} onChange={e => setWhatsapp({ ...whatsapp, bipsms_secret: e.target.value })} placeholder="Enter API Secret"
                                            className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">BipSMS WhatsApp Account ID</label>
                                        <input type="text" value={whatsapp.bipsms_account} onChange={e => setWhatsapp({ ...whatsapp, bipsms_account: e.target.value })} placeholder="Enter Account ID"
                                            className="w-full md:w-1/2 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                    </div>
                                </div>
                            )}

                            {/* Test WhatsApp Section */}
                            <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800/50">
                                <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Test WhatsApp Delivery</p>
                                <div className="flex flex-col md:flex-row gap-3">
                                    <input type="text" value={testPhoneWa} onChange={e => setTestPhoneWa(e.target.value)} placeholder="Phone with country code (e.g. +123...)"
                                        className="flex-1 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm dark:shadow-none" />
                                    <button type="button" onClick={handleTestWhatsapp} disabled={testingWa || !testPhoneWa}
                                        className="px-6 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-white text-sm font-bold disabled:opacity-50 transition-all shadow-lg active:scale-95 whitespace-nowrap">
                                        {testingWa ? 'Sending...' : 'Send Test'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Notifications Tab */}
                {activeTab === 'Notifications' && (
                    <div className="space-y-6">
                        <div className="rounded-xl bg-white dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800/50 p-6 backdrop-blur-sm shadow-sm dark:shadow-none">
                            <div className="mb-6">
                                <h2 className="text-lg font-bold text-gray-900 dark:text-white">System Notification Control & Templates</h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 italic">
                                    Configure Email, SMS, and WhatsApp notification templates and channel toggles for system events.
                                </p>
                            </div>

                            {/* Global Test Inputs */}
                            <div className="p-4 rounded-xl bg-gray-50/50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-700/50 mb-6">
                                <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Test Recipient Overrides</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <input
                                        type="email"
                                        value={testNotifEmail}
                                        onChange={e => setTestNotifEmail(e.target.value)}
                                        placeholder="Test Email (e.g. your@email.com)"
                                        className="px-4 py-2 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                                    />
                                    <input
                                        type="text"
                                        value={testNotifPhone}
                                        onChange={e => setTestNotifPhone(e.target.value)}
                                        placeholder="Test Phone with country code (e.g. +1234567890)"
                                        className="px-4 py-2 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                                    />
                                </div>
                            </div>

                            {/* Event Cards */}
                            <div className="space-y-6">
                                {NOTIFICATION_EVENTS.map(ev => (
                                    <div key={ev.id} className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
                                        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800/50">
                                            <div className="flex items-center gap-3">
                                                <span className="text-2xl">{ev.icon}</span>
                                                <div>
                                                    <h3 className="font-bold text-sm text-gray-900 dark:text-white">{ev.label}</h3>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">{ev.description}</p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleTestNotification(ev.id)}
                                                disabled={testingNotif === ev.id}
                                                className="px-4 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2"
                                            >
                                                {testingNotif === ev.id ? 'Sending Test...' : '🚀 Test Notification'}
                                            </button>
                                        </div>

                                        {/* Pre-defined Templates Box */}
                                        {ev.presets && ev.presets.length > 0 && (
                                            <div className="p-3.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                                                        <span>📋</span> Pre-defined Template Box
                                                    </span>
                                                    <span className="text-[10px] text-indigo-500 dark:text-indigo-400">Click a preset to quickly apply notification text</span>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    {ev.presets.map((preset, idx) => (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            onClick={() => handleApplyPreset(ev.id, preset)}
                                                            className="px-3 py-1.5 rounded-lg bg-white dark:bg-gray-800 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-600 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition-all shadow-sm active:scale-95 flex items-center gap-1.5 cursor-pointer"
                                                        >
                                                            <span>{preset.name}</span>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Channel Toggles */}
                                        <div>
                                            <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 block">Enabled Delivery Channels</label>
                                            <div className="flex flex-wrap items-center gap-6">
                                                {[
                                                    { key: 'email', label: '📧 Email' },
                                                    { key: 'sms', label: '💬 SMS' },
                                                    { key: 'whatsapp', label: '📲 WhatsApp' }
                                                ].map(ch => {
                                                    const isChecked = notifications[`${ev.id}_${ch.key}_enabled`] === '1';
                                                    return (
                                                        <label key={ch.key} className="flex items-center gap-2 cursor-pointer select-none">
                                                            <input
                                                                type="checkbox"
                                                                checked={isChecked}
                                                                onChange={e => setNotifications({ ...notifications, [`${ev.id}_${ch.key}_enabled`]: e.target.checked ? '1' : '0' })}
                                                                className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                                                            />
                                                            <span className={`text-xs font-bold ${isChecked ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400'}`}>{ch.label}</span>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Dynamic Variables Legend */}
                                        <div className="flex flex-wrap items-center gap-2 pt-1">
                                            <span className="text-[10px] font-bold text-gray-400 uppercase">Available Variables:</span>
                                            {ev.vars.map(v => (
                                                <span key={v} className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-[10px] font-mono font-bold border border-indigo-200 dark:border-indigo-800/50">
                                                    {v}
                                                </span>
                                            ))}
                                        </div>

                                        {/* Email Template Controls */}
                                        {notifications[`${ev.id}_email_enabled`] === '1' && (
                                            <div className="space-y-3 pt-3 border-t border-gray-100 dark:border-gray-800/50">
                                                <div>
                                                    <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 block">Email Subject</label>
                                                    <input
                                                        type="text"
                                                        value={notifications[`${ev.id}_email_subject`] || ''}
                                                        onChange={e => setNotifications({ ...notifications, [`${ev.id}_email_subject`]: e.target.value })}
                                                        className="w-full px-4 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-xs font-medium outline-none"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 block">Email Body Template</label>
                                                    <textarea
                                                        value={notifications[`${ev.id}_email_body`] || ''}
                                                        onChange={e => setNotifications({ ...notifications, [`${ev.id}_email_body`]: e.target.value })}
                                                        rows={3}
                                                        className="w-full px-4 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-xs font-mono outline-none resize-none"
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {/* SMS Template Controls */}
                                        {notifications[`${ev.id}_sms_enabled`] === '1' && (
                                            <div className="pt-2">
                                                <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 block">SMS Message Body</label>
                                                <textarea
                                                    value={notifications[`${ev.id}_sms_body`] || ''}
                                                    onChange={e => setNotifications({ ...notifications, [`${ev.id}_sms_body`]: e.target.value })}
                                                    rows={2}
                                                    className="w-full px-4 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-xs font-mono outline-none resize-none"
                                                />
                                            </div>
                                        )}

                                        {/* WhatsApp Template Controls */}
                                        {notifications[`${ev.id}_whatsapp_enabled`] === '1' && (
                                            <div className="pt-2">
                                                <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 block">WhatsApp Message Body / Meta Template Text</label>
                                                <textarea
                                                    value={notifications[`${ev.id}_whatsapp_body`] || ''}
                                                    onChange={e => setNotifications({ ...notifications, [`${ev.id}_whatsapp_body`]: e.target.value })}
                                                    rows={2}
                                                    className="w-full px-4 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-xs font-mono outline-none resize-none"
                                                />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </form>
        </>
    );
}

Settings.layout = (page: ReactNode) => <AdminLayout>{page}</AdminLayout>;
