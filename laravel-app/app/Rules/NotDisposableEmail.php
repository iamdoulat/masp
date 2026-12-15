<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class NotDisposableEmail implements ValidationRule
{
    /**
     * Common temporary / disposable email provider domains.
     */
    private const DISPOSABLE_DOMAINS = [
        '10minutemail.com',
        '10minutemail.net',
        '10minutemail.org',
        '1secmail.com',
        '1secmail.net',
        '1secmail.org',
        '20minutemail.com',
        '33mail.com',
        'anonymbox.com',
        'burnermail.io',
        'byom.de',
        'crazymailing.com',
        'discard.email',
        'discardmail.com',
        'dispostable.com',
        'dropmail.me',
        'emailfake.com',
        'emailondeck.com',
        'fakeinbox.com',
        'fakemail.net',
        'generator.email',
        'getairmail.com',
        'getnada.com',
        'grr.la',
        'guerrillamail.biz',
        'guerrillamail.com',
        'guerrillamail.de',
        'guerrillamail.info',
        'guerrillamail.net',
        'guerrillamail.org',
        'harakirimail.com',
        'inboxbear.com',
        'incognitomail.org',
        'jetable.org',
        'linshi-email.com',
        'luxusmail.org',
        'mailcatch.com',
        'maildrop.cc',
        'mailinator.com',
        'mailinator.net',
        'mailinator.org',
        'mailnesia.com',
        'mailsac.com',
        'mailtemp.net',
        'mintemail.com',
        'moakt.com',
        'mohmal.com',
        'mytemp.email',
        'nada.email',
        'nowmymail.com',
        'sharklasers.com',
        'spam4.me',
        'spambox.us',
        'spamgourmet.com',
        'temp-mail.io',
        'temp-mail.org',
        'temp-mail.ru',
        'tempail.com',
        'tempinbox.com',
        'tempmail.com',
        'tempmail.de',
        'tempmail.net',
        'tempmail.org',
        'tempmailaddress.com',
        'tempmailo.com',
        'tempr.email',
        'throwawaymail.com',
        'tmail.ws',
        'tmpmail.net',
        'tmpmail.org',
        'trash-mail.com',
        'trashmail.at',
        'trashmail.com',
        'trashmail.de',
        'trashmail.me',
        'trashmail.net',
        'trashmail.org',
        'wegwerfemail.de',
        'yopmail.com',
        'yopmail.fr',
        'yopmail.net',
        'zetmail.com',
    ];

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (!is_string($value) || !str_contains($value, '@')) {
            return;
        }

        $domain = strtolower(trim(substr(strrchr($value, '@'), 1)));
        if ($domain === '') {
            return;
        }

        foreach (self::DISPOSABLE_DOMAINS as $blocked) {
            if ($domain === $blocked || str_ends_with($domain, '.' . $blocked)) {
                $fail('Temp email not allowing. Please use a permanent email address.');
                return;
            }
        }
    }
}
