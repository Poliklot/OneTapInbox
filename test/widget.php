<?php
declare(strict_types=1);

use OneTapInbox\Catalog;
use OneTapInbox\Inbox;

require __DIR__ . '/../vendor/autoload.php';

function check(bool $ok, string $message): void
{
    if (!$ok) {
        throw new RuntimeException($message);
    }
}

check(str_contains(Inbox::stylesheet(), '/onetapinbox/widget.css?v='), 'Stylesheet');
foreach (Catalog::DOMAINS as $domain => $index) {
    foreach (['en', 'ru-RU'] as $locale => $lang) {
        $html = Inbox::button(' secret+one@' . strtoupper($domain) . ' ', $lang);
        check($html === Catalog::BUTTONS[$index][$locale], $domain);
        check($html === Inbox::button('other@' . $domain, $lang), 'Personal data');
        check(!str_contains($html, '@') && !str_contains($html, '<script'), 'Unexpected content');
        check(substr_count($html, '<img ') === 1 && str_contains($html, 'src="/onetapinbox/icons/'), 'Logo');
        check(str_contains($html, 'href="https://') && str_contains($html, 'noopener noreferrer'), 'Link');
    }
}
foreach (['', 'a@@gmail.com', 'a@unknown.example', 'a@gmail.com/evil', 'a b@gmail.com'] as $bad) {
    check(Inbox::button($bad) === 'Check your inbox or spam folder.', 'Fallback');
}
check(str_contains(Inbox::button('a@gmail.com', 'ru'), 'Открыть Gmail'), 'Translation');
check(str_contains(Inbox::button('a@gmail.com'), 'https://mail.google.com/mail/#inbox'), 'Gmail');
echo count(Catalog::DOMAINS) . " domains checked in English and Russian.\n";
