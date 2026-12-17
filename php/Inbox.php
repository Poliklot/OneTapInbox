<?php
declare(strict_types=1);

namespace OneTapInbox;

final class Inbox
{
    public static function stylesheet(): string
    {
        return '<link rel="stylesheet" href="' . Catalog::CSS . '">';
    }

    /** Return a static fragment only. Never interpolate a recipient into HTML. */
    public static function button(string $email, string $lang = 'en'): string
    {
        $locale = preg_match('/^ru(?:-|$)/i', $lang) ? 1 : 0;
        $domain = preg_match('/^[^@\s]+@([^@\s]+)$/uD', trim($email), $parts)
            ? strtolower($parts[1])
            : '';
        $index = Catalog::DOMAINS[$domain] ?? null;

        return $index === null
            ? Catalog::UNKNOWN[$locale]
            : Catalog::BUTTONS[$index][$locale];
    }
}
