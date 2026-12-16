export const providers = [
  {
    id: "yandex",
    name: "Яндекс Почта",
    domains: [
      "yandex.ru",
      "yandex.com",
      "ya.ru",
      "yandex.ua",
      "yandex.by",
      "yandex.kz",
    ],
    webUrl: "https://mail.yandex.ru/",
    apps: {
      ios: "yandexmail://",
      android:
        "intent://mail/#Intent;scheme=yandexmail;package=ru.yandex.mail;end",
    },
  },
  {
    id: "gmail",
    name: "Gmail",
    domains: ["gmail.com", "googlemail.com"],
    webUrl: "https://mail.google.com/",
    apps: {
      ios: "googlegmail://",
      android:
        "intent://inbox/#Intent;scheme=googlegmail;package=com.google.android.gm;end",
    },
  },
  {
    id: "mailru",
    name: "Mail.ru Почта",
    domains: ["mail.ru", "bk.ru", "inbox.ru", "list.ru", "internet.ru"],
    webUrl: "https://e.mail.ru/",
    apps: {
      ios: "mailrumail://",
      android:
        "intent://mail/#Intent;scheme=mailru;package=ru.mail.mailapp;end",
      macos: "mailrumail://",
    },
  },
  {
    id: "vk",
    name: "VK Почта",
    domains: ["vk.com", "vkmail.ru"],
    webUrl: "https://vk.mail.ru/inbox",
    apps: {
      ios: "vkmail://",
    },
  },
  {
    id: "outlook",
    name: "Outlook",
    domains: [
      "outlook.com",
      "hotmail.com",
      "live.com",
      "msn.com",
      "windowslive.com",
    ],
    webUrl: "https://outlook.live.com/mail/",
    apps: {
      ios: "ms-outlook://",
      android:
        "intent://mail/#Intent;scheme=ms-outlook;package=com.microsoft.office.outlook;end",
      windows: "ms-outlook://",
      macos: "ms-outlook://",
    },
  },
  {
    id: "icloud",
    name: "iCloud Mail",
    domains: ["icloud.com", "me.com", "mac.com"],
    webUrl: "https://www.icloud.com/mail",
    apps: {
      ios: "message://",
      macos: "message://",
    },
  },
  {
    id: "proton",
    name: "Proton Mail",
    domains: ["proton.me", "protonmail.com", "pm.me"],
    webUrl: "https://mail.proton.me/",
    apps: {
      ios: "protonmail://",
      android:
        "intent://mail.proton.me/#Intent;scheme=https;package=ch.protonmail.android;end",
    },
  },
  {
    id: "zoho",
    name: "Zoho Mail",
    domains: ["zoho.com", "zohomail.eu", "zohomail.com", "zoho.eu"],
    webUrl: "https://mail.zoho.com/",
    apps: {
      ios: "zohomail://",
      android: "zohomail://",
    },
  },
  {
    id: "rambler",
    name: "Рамблер Почта",
    domains: [
      "rambler.ru",
      "lenta.ru",
      "autorambler.ru",
      "myrambler.ru",
      "ro.ru",
    ],
    webUrl: "https://mail.rambler.ru/",
    apps: {},
  },
  {
    id: "yahoo",
    name: "Yahoo Mail",
    domains: [
      "yahoo.com",
      "yahoo.fr",
      "yahoo.de",
      "yahoo.co.uk",
      "ymail.com",
      "rocketmail.com",
    ],
    webUrl: "https://mail.yahoo.com/",
    apps: {
      ios: "ymail://",
      android:
        "intent://mail/#Intent;scheme=ymail;package=com.yahoo.mobile.client.android.mail;end",
      macos: "ymail://",
    },
  },
  {
    id: "aol",
    name: "AOL Mail",
    domains: ["aol.com"],
    webUrl: "https://mail.aol.com/",
    apps: {},
  },
];
