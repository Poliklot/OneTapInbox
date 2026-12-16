import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { resolveMx } from 'dns/promises';
import type Redis from 'ioredis';
import { InjectMetric } from '@willsoto/nestjs-prometheus';
import { Counter } from 'prom-client';
import { ConfigService } from '@nestjs/config';

export type DeviceTarget = 'web' | 'ios' | 'android' | 'macos' | 'windows';

type TargetUrls = {
  web: string;
  ios: string | null;
  android: string | null;
  macos: string | null;
  windows: string | null;
};

type SelectedTargets = { web: string } & Partial<Record<Exclude<DeviceTarget, 'web'>, string>>;

type WidgetSuggestionRole = 'primary' | 'secondary' | 'alternative';

type WidgetSuggestionSource = 'detected' | 'related' | 'fallback';

type WidgetSuggestion = {
  role: WidgetSuggestionRole;
  source: WidgetSuggestionSource;
  providerId: string;
  name: string | null;
  webmailUrl: string | null;
  iconUrl: string | null;
  iconType: 'logo-only' | 'with-text' | null;
  targets: SelectedTargets;
  confidence: number;
};

type WidgetResponse = {
  email: string;
  domain: string | null;
  target: DeviceTarget;
  primary: WidgetSuggestion | null;
  secondary: WidgetSuggestion | null;
  alternatives: WidgetSuggestion[];
};

interface MailService {
  name: string;
  domains: string[];
  webUrl: string;
  icon: string;
  iconType: 'logo-only' | 'with-text';
  mx?: RegExp[];
  app?: {
    mobile?: {
      ios?: string,
      android?: string,
    },
    desktop?: {
      windows?: string,
      macOS?: string,
    }
  }
}

const PROVIDER_REGISTRY: Record<string, MailService> = {
  yandex: {
    name: 'Яндекс Почта',
    domains: [
      'yandex.ru',
      'yandex.com',
      'ya.ru',
      'yandex.ua',
      'yandex.by',
      'yandex.kz',
    ],
    webUrl: 'https://mail.yandex.ru/',
    icon: '/provider-icons/yandex.svg',
    iconType: 'logo-only',
    mx: [/mx\.yandex\.net$/i],
    app: {
      mobile: {
        ios: 'yandexmail://',
        android: 'yandexmail://',
      },
    },
  },
  gmail: {
    name: 'Gmail',
    domains: [
      'gmail.com',
      'googlemail.com',
    ],
    webUrl: 'https://mail.google.com/',
    icon: '/provider-icons/gmail.svg',
    iconType: 'logo-only',
    mx: [/google\.com$/i],
    app: {
      mobile: {
        ios: 'googlegmail://',
      },
    },
  },
  mailru: {
    name: 'Mail.ru Почта',
    domains: [
      'mail.ru',
      'bk.ru',
      'inbox.ru',
      'list.ru',
      'internet.ru',
    ],
    webUrl: 'https://e.mail.ru/',
    icon: '/provider-icons/mailru.svg',
    iconType: 'with-text',
    mx: [/mxs\.mail\.ru$/i],
    app: {
      mobile: {
        ios: 'mailrumail://',
        android: 'mailrumail-x-callback-alpha://',
      },
      desktop: {
        macOS: 'mailrumail://',
      },
    },
  },
  vk: {
    name: 'VK Почта',
    domains: [
      'vk.com',
      'vkmail.ru',
    ],
    webUrl: 'https://vk.mail.ru/inbox',
    icon: '/provider-icons/vk.svg',
    iconType: 'logo-only',
    app: {
      mobile: {
        ios: 'vkmail://',
        android: 'mail-mytracker-vk://',
      },
    },
  },
  outlook: {
    name: 'Outlook',
    domains: [
      'outlook.com',
      'hotmail.com',
      'live.com',
      'msn.com',
      'windowslive.com',
    ],
    webUrl: 'https://outlook.live.com/mail/',
    icon: '/provider-icons/outlook.svg',
    iconType: 'logo-only',
    mx: [/mail\.protection\.outlook\.com$/i],
    app: {
      mobile: {
        ios: 'ms-outlook://',
        android: 'ms-outlook://',
      },
      desktop: {
        windows: 'ms-outlook://',
        macOS: 'ms-outlook://',
      },
    },
  },
  icloud: {
    name: 'iCloud Mail',
    domains: [
      'icloud.com',
      'me.com',
      'mac.com',
    ],
    webUrl: 'https://www.icloud.com/mail',
    icon: '/provider-icons/icloud.svg',
    iconType: 'logo-only',
    mx: [/mail\.icloud\.com$/i],
    app: {
      mobile: {
        ios: 'message://',
      },
      desktop: {
        macOS: 'message://',
      },
    },
  },
  proton: {
    name: 'Proton Mail',
    domains: [
      'proton.me',
      'protonmail.com',
      'pm.me',
    ],
    webUrl: 'https://mail.proton.me/',
    icon: '/provider-icons/proton.svg',
    iconType: 'with-text',
    mx: [/protonmail\.(ch|com)$/i],
    app: {
      mobile: {
        ios: 'protonmail://',
      },
    },
  },
  zoho: {
    name: 'Zoho Mail',
    domains: [
      'zoho.com',
      'zohomail.eu',
      'zohomail.com',
    ],
    webUrl: 'https://mail.zoho.eu/',
    icon: '/provider-icons/zoho.svg',
    iconType: 'with-text',
    mx: [/mx\.zoho\.(com|eu)$/i],
    app: {
      mobile: {
        ios: 'zohomail://',
        android: 'zohomail://',
      },
    },
  },
  rambler: {
    name: 'Рамблер Почта',
    domains: [
      'rambler.ru',
      'lenta.ru',
      'autorambler.ru',
      'myrambler.ru',
      'ro.ru',
    ],
    webUrl: 'https://mail.rambler.ru/',
    icon: '/provider-icons/rambler.svg',
    iconType: 'with-text',
  },
  yahoo: {
    name: 'Yahoo Mail',
    domains: [
      'yahoo.com',
      'yahoo.fr',
      'yahoo.de',
      'yahoo.co.uk',
      'ymail.com',
      'rocketmail.com',
    ],
    webUrl: 'https://mail.yahoo.com/',
    icon: '/provider-icons/yahoo.svg',
    iconType: 'with-text',
    app: {
      mobile: {
        ios: 'ymail://',
      },
      desktop: {
        macOS: 'ymail://',
      },
    },
  },
  aol: {
    name: 'AOL Mail',
    domains: [
      'aol.com',
    ],
    webUrl: 'https://mail.aol.com/',
    icon: '/provider-icons/aol.svg',
    iconType: 'with-text',
  },
};

type DomainLookupEntry = {
  providerId: string;
  name: string;
  webmailUrl: string;
  iconUrl: string;
  iconType: 'logo-only' | 'with-text';
};

const DOMAIN_LOOKUP = Object.entries(PROVIDER_REGISTRY).reduce<Record<string, DomainLookupEntry>>(
  (acc, [providerId, config]) => {
    config.domains.forEach((domain) => {
      acc[domain] = {
        providerId,
        name: config.name,
        webmailUrl: config.webUrl,
        iconUrl: config.icon,
        iconType: config.iconType,
      };
    });
    return acc;
  },
  {}
);

type MxRule = {
  test: RegExp;
  providerId: string;
  name: string;
  webmailUrl: string;
  iconUrl: string;
  iconType: 'logo-only' | 'with-text';
};

const MX_LOOKUP: MxRule[] = Object.entries(PROVIDER_REGISTRY).flatMap(([providerId, config]) => {
  if (!config.mx?.length) return [];
  return config.mx.map((test) => ({
    test,
    providerId,
    name: config.name,
    webmailUrl: config.webUrl,
    iconUrl: config.icon,
    iconType: config.iconType,
  }));
});

const RELATED_PROVIDER_ORDER: Record<string, string[]> = {
  vk: ['mailru', 'gmail', 'outlook'],
  mailru: ['vk', 'gmail', 'outlook'],
  gmail: ['outlook', 'icloud', 'yandex'],
  outlook: ['gmail', 'icloud', 'mailru'],
  yandex: ['gmail', 'outlook', 'mailru'],
};

const DEFAULT_PROVIDER_ORDER = ['gmail', 'outlook', 'mailru', 'vk', 'yandex', 'icloud'];

@Injectable()
export class ProviderService {
  constructor(
    @Inject('REDIS') private redis: Redis,
    private configService: ConfigService,
    @InjectMetric('provider_detect_total') private total: Counter<string>,
    @InjectMetric('provider_detect_errors_total') private errors: Counter<string>,
  ) {}

  private buildIconUrl(iconPath: string | null): string | null {
    if (!iconPath) return null;

    if (iconPath.startsWith('http')) {
      return iconPath;
    }

    const cleanPath = iconPath.startsWith('/') ? iconPath.slice(1) : iconPath;
    const assetsBase = this.configService.get<string>('ASSETS_BASE_URL')?.replace(/\/+$/u, '');
    if (assetsBase) {
      return `${assetsBase}/${cleanPath}`;
    }

    const domainRoot = this.configService
      .get<string>('ASSETS_BASE_URL', 'http://localhost:3000')
      .replace(/\/+$/u, '');

    return `${domainRoot}/${cleanPath}`;
  }

  private normalize(email: string) {
    const at = email.lastIndexOf('@');
    if (at < 1) throw new BadRequestException('invalid_email');
    return email.slice(at + 1).trim().toLowerCase();
  }

  private buildTargets(
    providerId: string,
    fallbackWebUrl: string | null,
    fallbackMailto: string,
  ): TargetUrls {
    const config = PROVIDER_REGISTRY[providerId];

    const targets: TargetUrls = {
      web: config?.webUrl ?? fallbackWebUrl ?? fallbackMailto,
      ios: config?.app?.mobile?.ios ?? null,
      android: config?.app?.mobile?.android ?? null,
      macos: config?.app?.desktop?.macOS ?? null,
      windows: config?.app?.desktop?.windows ?? null,
    };

    return targets;
  }

  private selectTargets(targets: TargetUrls, target: DeviceTarget): SelectedTargets {
    const response: SelectedTargets = { web: targets.web };

    if (target !== 'web') {
      const targetUrl = targets[target];
      if (targetUrl) {
        response[target as Exclude<DeviceTarget, 'web'>] = targetUrl;
      }
    }

    return response;
  }

  private resolveRelatedProviders(providerId: string): string[] {
    const rawOrder = RELATED_PROVIDER_ORDER[providerId] ?? DEFAULT_PROVIDER_ORDER;
    return rawOrder.filter((id) => PROVIDER_REGISTRY[id]);
  }

  private buildWidgetSuggestion(
    providerId: string,
    role: WidgetSuggestionRole,
    source: WidgetSuggestionSource,
    target: DeviceTarget,
    email: string,
    confidence: number,
    fallbackWebUrl?: string | null,
  ): WidgetSuggestion | null {
    const config = PROVIDER_REGISTRY[providerId];
    if (!config) return null;

    const targets = this.buildTargets(providerId, fallbackWebUrl ?? config.webUrl, `mailto:${email.trim()}`);

    return {
      role,
      source,
      providerId,
      name: config.name ?? null,
      webmailUrl: config.webUrl ?? fallbackWebUrl ?? null,
      iconUrl: this.buildIconUrl(config.icon),
      iconType: config.iconType ?? null,
      targets: this.selectTargets(targets, target),
      confidence,
    };
  }

  private buildDetectedWidgetSuggestion(result: any, role: WidgetSuggestionRole): WidgetSuggestion {
    return {
      role,
      source: 'detected',
      providerId: result.providerId,
      name: result.name,
      webmailUrl: result.webmailUrl,
      iconUrl: result.iconUrl,
      iconType: result.iconType ?? null,
      targets: result.targets,
      confidence: result.confidence,
    };
  }

  async detect(email: string, target: DeviceTarget = 'web') {
    try {
      const originalEmail = email.trim();
      const mailto = `mailto:${originalEmail}`;
      const domain = this.normalize(originalEmail);

      const domainInfo = DOMAIN_LOOKUP[domain];

      if (domainInfo) {
        const r = {
          providerId: domainInfo.providerId,
          name: domainInfo.name,
          webmailUrl: domainInfo.webmailUrl,
          iconUrl: this.buildIconUrl(domainInfo.iconUrl),
          iconType: domainInfo.iconType,
          method: 'public-domain' as const,
          confidence: 1,
          domain,
          mxEvidence: [] as string[],
        };
        const targets = this.buildTargets(r.providerId, r.webmailUrl, mailto);
        this.total.inc({ method: r.method, provider: r.providerId });
        return {
          ...r,
          target,
          targets: this.selectTargets(targets, target),
        };
      }

      const cacheKey = `mx:${domain}`;
      const cached = await this.redis.get(cacheKey);
      let hosts: string[] | null = cached ? JSON.parse(cached) : null;

      if (!hosts) {
        const mx = await resolveMx(domain).catch(() => []);
        hosts = mx.sort((a: any, b: any) => a.priority - b.priority).map((r: any) => r.exchange.toLowerCase());
        await this.redis.set(cacheKey, JSON.stringify(hosts), 'EX', 60 * 60 * 24); // 24h
      }

      const hit = MX_LOOKUP.find((r) => hosts!.some((h) => r.test.test(h)));
      if (hit) {
        const result = {
          providerId: hit.providerId,
          name: hit.name,
          webmailUrl: hit.webmailUrl,
          iconUrl: this.buildIconUrl(hit.iconUrl),
          iconType: hit.iconType,
          method: 'mx-lookup' as const,
          confidence: 0.95,
          domain,
          mxEvidence: hosts!,
        };
        const targets = this.buildTargets(result.providerId, result.webmailUrl, mailto);
        this.total.inc({ method: result.method, provider: result.providerId });
        return {
          ...result,
          target,
          targets: this.selectTargets(targets, target),
        };
      }

      const unknown = {
        providerId: 'unknown',
        name: null,
        webmailUrl: null,
        iconUrl: null,
        method: 'mx-lookup' as const,
        confidence: 0,
        domain,
        mxEvidence: hosts || [],
      };
      const targets = this.buildTargets(unknown.providerId, unknown.webmailUrl, mailto);
      this.total.inc({ method: unknown.method, provider: 'unknown' });
      return {
        ...unknown,
        target,
        targets: this.selectTargets(targets, target),
      };
    } catch (e: any) {
      const reason =
        e instanceof BadRequestException ? 'invalid_email' : e?.message || 'unknown';
      this.errors.inc({ reason });
      throw e;
    }
  }

  async detectWidget(email: string, target: DeviceTarget = 'web'): Promise<WidgetResponse> {
    const result = await this.detect(email, target);
    const relatedProviders = this.resolveRelatedProviders(result.providerId);
    const providerConfig = PROVIDER_REGISTRY[result.providerId];
    const hasOfficialClient = Boolean(providerConfig?.app);

    const seen = new Set<string>();
    let primary: WidgetSuggestion | null = null;
    let secondary: WidgetSuggestion | null = null;
    const alternatives: WidgetSuggestion[] = [];

    if (result.providerId !== 'unknown' && hasOfficialClient) {
      primary = this.buildDetectedWidgetSuggestion(result, 'primary');
      seen.add(result.providerId);

      const secondaryId = relatedProviders.find((p) => !seen.has(p));
      if (secondaryId) {
        const suggestion = this.buildWidgetSuggestion(
          secondaryId,
          'secondary',
          'related',
          target,
          email,
          Math.min(0.9, result.confidence || 0.8),
        );
        if (suggestion) {
          secondary = suggestion;
          seen.add(secondary.providerId);
        }
      }

      relatedProviders.forEach((providerId) => {
        if (seen.has(providerId)) return;
        const suggestion = this.buildWidgetSuggestion(
          providerId,
          'alternative',
          'related',
          target,
          email,
          0.6,
        );
        if (suggestion) {
          alternatives.push(suggestion);
          seen.add(providerId);
        }
      });
    } else if (result.providerId !== 'unknown') {
      const pool = [result.providerId, ...relatedProviders];
      for (const providerId of pool) {
        if (alternatives.length >= 3) break;
        if (seen.has(providerId)) continue;
        seen.add(providerId);

        if (providerId === result.providerId) {
          alternatives.push(this.buildDetectedWidgetSuggestion(result, 'alternative'));
          continue;
        }

        const suggestion = this.buildWidgetSuggestion(
          providerId,
          'alternative',
          'related',
          target,
          email,
          0.45,
        );
        if (suggestion) alternatives.push(suggestion);
      }
    } else {
      for (const providerId of DEFAULT_PROVIDER_ORDER) {
        if (alternatives.length >= 3) break;
        if (seen.has(providerId)) continue;
        const suggestion = this.buildWidgetSuggestion(
          providerId,
          'alternative',
          'fallback',
          target,
          email,
          0.35,
        );
        if (suggestion) {
          alternatives.push(suggestion);
          seen.add(providerId);
        }
      }
    }

    return {
      email: email.trim(),
      domain: result.domain ?? null,
      target,
      primary,
      secondary,
      alternatives,
    };
  }
}
