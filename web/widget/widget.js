const DOMAIN_PROVIDER = {
  'gmail.com': 'gmail',
  'googlemail.com': 'gmail',
  'yandex.ru': 'yandex',
  'yandex.com': 'yandex',
  'ya.ru': 'yandex',
  'mail.ru': 'mailru',
  'bk.ru': 'mailru',
  'inbox.ru': 'mailru',
  'list.ru': 'mailru',
  'outlook.com': 'outlook',
  'hotmail.com': 'outlook',
  'live.com': 'outlook',
  'icloud.com': 'icloud',
  'me.com': 'icloud',
  'mac.com': 'icloud',
  'proton.me': 'proton',
  'protonmail.com': 'proton',
  'zoho.com': 'zoho',
  'zoho.eu': 'zoho',
  'rambler.ru': 'rambler',
};

const PROVIDERS = {
  gmail: {
    id: 'gmail',
    name: 'Gmail',
    links: {
      web: 'https://mail.google.com/',
      apps: 'https://mail.google.com/downloads/',
      help: 'https://support.google.com/mail/?hl=ru#topic=7062762',
    },
    icon: browserIcon,
  },
  yandex: {
    id: 'yandex',
    name: 'Яндекс Почта',
    links: {
      web: 'https://mail.yandex.ru/',
      apps: 'https://360.yandex.ru/mail/app',
      help: 'https://yandex.ru/support/mail/missing-letters.html',
    },
    icon: browserIcon,
  },
  mailru: {
    id: 'mailru',
    name: 'VK Mail',
    links: {
      web: 'https://e.mail.ru/',
      apps: 'https://mail.ru/android',
      help: 'https://help.mail.ru/mail-help',
    },
    icon: browserIcon,
  },
  outlook: {
    id: 'outlook',
    name: 'Outlook',
    links: {
      web: 'https://outlook.live.com/mail/',
      apps: 'https://www.microsoft.com/ru-ru/microsoft-365/outlook/email-and-calendar-software-outlook',
      help: 'https://support.microsoft.com/ru-ru/office/outlook-%D0%B4%D0%BB%D1%8F-%D0%B2%D0%B5%D0%B1%D0%B0-640aef6b-394a-4d89-8953-3391af8a42f0',
    },
    icon: browserIcon,
  },
  icloud: {
    id: 'icloud',
    name: 'iCloud Mail',
    links: {
      web: 'https://www.icloud.com/mail',
      apps: 'https://support.apple.com/ru-ru/HT201320',
      help: 'https://support.apple.com/ru-ru/HT203528',
    },
    icon: browserIcon,
  },
  proton: {
    id: 'proton',
    name: 'Proton Mail',
    links: {
      web: 'https://mail.proton.me/',
      apps: 'https://proton.me/mail/download',
      help: 'https://proton.me/support/topic/mail',
    },
    icon: browserIcon,
  },
  zoho: {
    id: 'zoho',
    name: 'Zoho Mail',
    links: {
      web: 'https://mail.zoho.com/',
      apps: 'https://www.zoho.com/mail/mobile/',
      help: 'https://www.zoho.com/mail/help/',
    },
    icon: browserIcon,
  },
  rambler: {
    id: 'rambler',
    name: 'Rambler Почта',
    links: {
      web: 'https://mail.rambler.ru/',
      apps: 'https://www.rambler.ru/app/mail/',
      help: 'https://help.rambler.ru/hc/sections/200785989',
    },
    icon: browserIcon,
  },
};

const DEFAULT_STRINGS = {
  title: 'Проверьте почту',
  description: (email) =>
    `На адрес <span class="ij-widget-email-highlight">${escapeHtml(email)}</span> отправлено письмо с дальнейшими инструкциями.`,
  providerDetected: (name) => `Мы определили вашу почту — ${escapeHtml(name)}.`,
  providerUnknown:
    'Не удалось определить почтовый сервис автоматически, но вы всё равно можете открыть или скопировать адрес.',
  primaryAction: 'Перейти в свою почту',
  hint:
    'Письмо может появиться не сразу. Проверьте папку «Спам» и промоакции, если письмо не приходит в течение нескольких минут.',
  modalTitle: (name) => `Перейти в почту ${escapeHtml(name)}`,
  modalTitleUnknown: 'Как открыть почту',
  modalSubtitle: 'Выберите, как хотите открыть почту:',
  browserAction: 'В браузере',
  browserHint: (name) => `Откроем ${escapeHtml(name)} в новой вкладке.`,
  appAction: 'В приложении',
  appHint: 'Откроем страницу с приложениями и инструкциями.',
  otherAction: 'Скопировать адрес',
  otherHint: 'Скопировать email, чтобы открыть почту в другом сервисе.',
  copySuccess: 'Email скопирован в буфер обмена.',
  copyError: 'Не удалось скопировать email. Попробуйте вручную.',
  close: 'Закрыть',
};

export function createInboxWidget(options) {
  if (!options || !options.target) {
    throw new Error('createInboxWidget: target is required');
  }

  const config = {
    target: options.target,
    email: options.email || '',
    strings: { ...DEFAULT_STRINGS, ...(options.strings || {}) },
  };

  const instance = new InboxWidget(config);
  instance.mount();
  return instance;
}

class InboxWidget {
  constructor(config) {
    this.target = config.target;
    this.strings = config.strings;
    this.state = {
      email: config.email,
      provider: null,
    };
    this.statusTimer = null;
  }

  mount() {
    this.target.innerHTML = '';
    this.root = document.createElement('div');
    this.root.className = 'ij-widget';
    this.root.innerHTML = this.renderTemplate();
    this.target.appendChild(this.root);

    this.refs = {
      provider: this.root.querySelector('.ij-widget-provider'),
      description: this.root.querySelector('.ij-widget-description'),
      primary: this.root.querySelector('.ij-widget-primary'),
      hint: this.root.querySelector('.ij-widget-hint'),
      status: this.root.querySelector('.ij-widget-status'),
      modal: this.root.querySelector('.ij-widget-modal'),
      modalTitle: this.root.querySelector('.ij-widget-modal-title'),
      modalSubtitle: this.root.querySelector('.ij-widget-modal-subtitle'),
      modalActions: this.root.querySelector('.ij-widget-modal-actions'),
      modalClose: this.root.querySelector('.ij-widget-modal-close'),
      modalBackdrop: this.root.querySelector('.ij-widget-modal-backdrop'),
    };

    this.refs.primary.addEventListener('click', () => this.handlePrimary());
    this.refs.modalClose.addEventListener('click', () => this.closeModal());
    this.refs.modalBackdrop.addEventListener('click', () => this.closeModal());

    this.updateEmail(this.state.email);
  }

  renderTemplate() {
    return `
      <div class="ij-widget-card">
        <div class="ij-widget-icon" aria-hidden="true">${envelopeIcon()}</div>
        <div class="ij-widget-body">
          <h3 class="ij-widget-title">${escapeHtml(this.resolveString('title'))}</h3>
          <p class="ij-widget-description"></p>
          <div class="ij-widget-provider" hidden></div>
          <div class="ij-widget-actions">
            <button type="button" class="ij-widget-primary">${escapeHtml(this.resolveString('primaryAction'))}</button>
          </div>
          <p class="ij-widget-hint">${escapeHtmlText(this.resolveString('hint'))}</p>
          <div class="ij-widget-status" hidden></div>
        </div>
      </div>
      <div class="ij-widget-modal" data-open="false" role="dialog" aria-modal="true" aria-hidden="true">
        <div class="ij-widget-modal-backdrop"></div>
        <div class="ij-widget-modal-window">
          <div class="ij-widget-modal-header">
            <h4 class="ij-widget-modal-title"></h4>
            <button type="button" class="ij-widget-modal-close" aria-label="${escapeHtml(this.resolveString('close'))}">${closeIcon()}</button>
          </div>
          <p class="ij-widget-modal-subtitle"></p>
          <div class="ij-widget-modal-actions"></div>
        </div>
      </div>
    `;
  }

  resolveString(key, ...args) {
    const value = this.strings[key];
    if (typeof value === 'function') return value(...args);
    return value == null ? '' : String(value);
  }

  updateEmail(email) {
    this.state.email = email || '';
    this.state.provider = detectProvider(email || '');
    this.root.dataset.provider = this.state.provider ? this.state.provider.id : 'unknown';
    this.renderState();
  }

  renderState() {
    const { description, provider, hint, status } = this.refs;
    const email = this.state.email;

    if (email) {
      description.innerHTML = this.resolveString('description', email);
    } else {
      description.innerHTML = '';
    }

    const providerInfo = this.state.provider;
    if (providerInfo) {
      provider.textContent = this.resolveString('providerDetected', providerInfo.name);
      provider.dataset.variant = 'detected';
      provider.hidden = false;
    } else if (email) {
      provider.textContent = this.resolveString('providerUnknown');
      provider.dataset.variant = 'unknown';
      provider.hidden = false;
    } else {
      provider.hidden = true;
    }

    hint.innerHTML = escapeHtmlText(this.resolveString('hint'));
    status.hidden = true;
    status.textContent = '';
  }

  handlePrimary() {
    if (!this.state.email) return;
    if (!this.state.provider) {
      this.openMailto();
      return;
    }
    this.openModal();
  }

  openMailto() {
    const email = this.state.email;
    if (!email) return;
    const mailto = `mailto:${encodeURIComponent(email)}`;
    window.location.href = mailto;
    this.showStatus('info', this.resolveString('providerUnknown'));
  }

  openModal() {
    const provider = this.state.provider;
    const modal = this.refs.modal;
    const title = provider
      ? this.resolveString('modalTitle', provider.name)
      : this.resolveString('modalTitleUnknown');
    this.refs.modalTitle.textContent = title;
    this.refs.modalSubtitle.textContent = this.resolveString('modalSubtitle');
    this.refs.modalActions.innerHTML = '';

    const actions = buildActions(this.state.email, provider, this.strings);
    actions.forEach((action) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ij-widget-modal-action';
      button.innerHTML = `
        <span class="ij-widget-modal-action-icon">${action.icon()}</span>
        <span class="ij-widget-modal-action-content">
          <span class="ij-widget-modal-action-title">${escapeHtml(action.title)}</span>
          <span class="ij-widget-modal-action-hint">${escapeHtml(action.hint)}</span>
        </span>
      `;
      button.addEventListener('click', () => {
        this.handleAction(action);
      });
      this.refs.modalActions.appendChild(button);
    });

    modal.dataset.open = 'true';
    modal.setAttribute('aria-hidden', 'false');
  }

  closeModal() {
    this.refs.modal.dataset.open = 'false';
    this.refs.modal.setAttribute('aria-hidden', 'true');
  }

  handleAction(action) {
    if (action.type === 'link') {
      if (action.href.startsWith('mailto:')) {
        window.location.href = action.href;
      } else {
        window.open(action.href, '_blank', 'noopener,noreferrer');
      }
      this.showStatus('info', action.feedback || '');
    } else if (action.type === 'copy') {
      this.copyToClipboard(action.value);
    }
    this.closeModal();
  }

  async copyToClipboard(value) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        fallbackCopy(value);
      }
      this.showStatus('success', this.resolveString('copySuccess'));
    } catch (error) {
      this.showStatus('error', this.resolveString('copyError'));
    }
  }

  showStatus(variant, text) {
    const { status } = this.refs;
    if (!text) {
      status.hidden = true;
      status.textContent = '';
      return;
    }
    status.dataset.variant = variant;
    status.textContent = text;
    status.hidden = false;
    if (this.statusTimer) {
      clearTimeout(this.statusTimer);
    }
    this.statusTimer = setTimeout(() => {
      status.hidden = true;
      status.textContent = '';
    }, 5000);
  }
}

function detectProvider(email) {
  const domain = (email.split('@')[1] || '').trim().toLowerCase();
  if (!domain) return null;
  const providerId = DOMAIN_PROVIDER[domain];
  if (!providerId) return null;
  const info = PROVIDERS[providerId];
  return info || null;
}

function buildActions(email, provider, strings) {
  const resolvedProvider = provider || { name: email, links: {} };
  const links = resolvedProvider.links || {};
  const actions = [];
  const browserHint = typeof strings.browserHint === 'function'
    ? strings.browserHint(resolvedProvider.name || 'почту')
    : strings.browserHint;
  const appHint = typeof strings.appHint === 'function'
    ? strings.appHint(resolvedProvider.name || 'почту')
    : strings.appHint;

  if (links.web || email) {
    actions.push({
      id: 'browser',
      type: 'link',
      title: typeof strings.browserAction === 'function' ? strings.browserAction(resolvedProvider.name) : strings.browserAction,
      hint: browserHint,
      href: links.web || `mailto:${encodeURIComponent(email)}`,
      icon: browserIcon,
      feedback: '',
    });
  }

  const appLink = links.apps || `mailto:${encodeURIComponent(email)}`;
  actions.push({
    id: 'app',
    type: 'link',
    title: typeof strings.appAction === 'function' ? strings.appAction(resolvedProvider.name) : strings.appAction,
    hint: appHint,
    href: appLink,
    icon: deviceIcon,
    feedback: '',
  });

  if (email) {
    actions.push({
      id: 'copy',
      type: 'copy',
      title: typeof strings.otherAction === 'function' ? strings.otherAction(resolvedProvider.name) : strings.otherAction,
      hint: typeof strings.otherHint === 'function' ? strings.otherHint(resolvedProvider.name) : strings.otherHint,
      value: email,
      icon: copyIcon,
    });
  }

  return actions;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeHtmlText(value) {
  return escapeHtml(value).replace(/\n/g, '<br />');
}

function envelopeIcon() {
  return `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4.5 5h15a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11A1.5 1.5 0 0 1 4.5 5Zm7.5 7 8-5.333V6.5a.5.5 0 0 0-.5-.5h-15a.5.5 0 0 0-.5.5v.167L12 12Z" fill="currentColor"/>
      <path d="M20 8.222 12.4 13.4a.5.5 0 0 1-.56 0L4 8.222" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
    </svg>
  `;
}

function browserIcon() {
  return `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" stroke-width="1.2"/>
      <path d="M3 8h18" stroke="currentColor" stroke-width="1.2"/>
      <circle cx="7" cy="6" r="1" fill="currentColor"/>
      <circle cx="11" cy="6" r="1" fill="currentColor"/>
    </svg>
  `;
}

function deviceIcon() {
  return `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="7" y="2.75" width="10" height="18.5" rx="2.25" stroke="currentColor" stroke-width="1.2"/>
      <path d="M10 4.5h4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="12" cy="17.5" r="1" fill="currentColor"/>
    </svg>
  `;
}

function copyIcon() {
  return `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" stroke-width="1.2"/>
      <path d="M6 15V7a2 2 0 0 1 2-2h8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
    </svg>
  `;
}

function closeIcon() {
  return `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M8 8l8 8M16 8l-8 8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
    </svg>
  `;
}

function fallbackCopy(value) {
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'absolute';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

