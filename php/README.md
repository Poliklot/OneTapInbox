# PHP 8.1+ · Laravel

Кнопка уже есть в первом ответе сервера и работает без JavaScript. Адрес получателя остаётся на сервере. Поддерживаются русский и английский языки, переход в веб-почту и подсказка для неизвестного домена.

### Установка через Composer

В корне приложения подключите репозиторий и установите пакет.

```sh
composer config repositories.onetapinbox vcs https://github.com/Poliklot/OneTapInbox
composer require 'poliklot/onetapinbox:^0.6'
vendor/bin/onetapinbox-assets
```

Команда копирования использует public/ по умолчанию. Другой корень сайта можно передать первым аргументом. Повторяйте её при обновлении пакета. В публичную папку нужны только стили и иконки.

### PHP

```php
<?php
require __DIR__ . '/../vendor/autoload.php';
use OneTapInbox\Inbox;

// В <head> один раз
echo Inbox::stylesheet();

// После успешной отправки письма
echo Inbox::button($email, 'ru');
```

### Laravel Blade

```blade
@once
    @push('styles')
        {!! \OneTapInbox\Inbox::stylesheet() !!}
    @endpush
@endonce

{!! \OneTapInbox\Inbox::button($email, app()->getLocale()) !!}
```

В <head> макета нужен `@stack('styles')`. Оба метода возвращают только готовую разметку из каталога. Не добавляйте пользовательские строки в блоки вывода без экранирования.

### Кэширование

- Включите OPcache для PHP-FPM. PHP выберет фрагмент из констант по домену и языку. Redis и запись на диск не нужны.
- Для статики в /onetapinbox/ задайте `Cache-Control: public, max-age=31536000, immutable`, если кэш учитывает параметр версии `v`. Он зависит от содержимого каждого файла. При обновлении сбрасывайте OPcache, если проверка изменений отключена.
- Страницу восстановления пароля оставьте приватной (`Cache-Control: private, no-store`). Не кладите её в общий кэш. В браузер загружается только одна иконка.

### Разработка

В корне OneTapInbox запустите `npm ci`, затем `node scripts/catalog.mjs` после изменения каталога, стилей или логотипов. Для проверки выполните `node scripts/catalog.mjs --check`, `composer dump-autoload` и `composer test`. Node.js нужен только при генерации.
