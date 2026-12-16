const STORAGE_KEY = 'onetapinbox_portal_token';
const API_BASE = window.API_BASE || computeApiBase();
const appEl = document.getElementById('app');
const view = window.location.pathname.startsWith('/billing/stub') ? 'stub' : 'main';

const state = {
  view,
  token: localStorage.getItem(STORAGE_KEY) || null,
  user: null,
  plans: [],
  keys: [],
  usages: {},
  flash: null,
  loading: false,
  loginDebug: null,
};

const stubState = {
  sessionId: new URLSearchParams(window.location.search).get('session') || '',
  loading: false,
  data: null,
  error: null,
  message: null,
  confirming: false,
};

let flashTimer = null;

window.addEventListener('message', handleWindowMessage);

init();

async function init() {
  await handleMagicToken();
  render();

  if (state.view === 'stub') {
    if (!stubState.sessionId) {
      stubState.error = 'Не найдена активная сессия оплаты.';
      render();
      return;
    }
    if (state.token) {
      await loadStubSession();
    }
    return;
  }

  if (state.token) {
    await loadDashboardData();
  }
}

function computeApiBase() {
  const { protocol, hostname, port } = window.location;
  let apiHost = hostname;
  if (hostname.startsWith('user.')) {
    apiHost = hostname.replace(/^user\./, 'api.');
  } else if (!hostname.startsWith('api.')) {
    apiHost = `api.${hostname.replace(/^www\./, '')}`;
  }
  const portPart = port ? `:${port}` : '';
  return `${protocol}//${apiHost}${portPart}`;
}

async function handleMagicToken() {
  const params = new URLSearchParams(window.location.search);
  const magicToken = params.get('token');
  if (!magicToken) return;

  try {
    const res = await fetch(`${API_BASE}/auth/magic/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ token: magicToken }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || data?.error || 'Не удалось подтвердить ссылку.');
    }
    state.token = data.token;
    localStorage.setItem(STORAGE_KEY, state.token);
    showFlash('success', 'Вы успешно вошли в систему.');
  } catch (error) {
    showFlash('error', error.message || 'Не удалось выполнить вход.');
  } finally {
    params.delete('token');
    const remaining = params.toString();
    const hash = window.location.hash || '';
    const newUrl = `${window.location.pathname}${remaining ? `?${remaining}` : ''}${hash}`;
    window.history.replaceState({}, '', newUrl);
  }
}

function render() {
  if (state.view === 'stub') {
    renderStub();
    return;
  }
  if (!state.token) {
    renderLogin();
    return;
  }
  renderDashboard();
}

function renderFlash() {
  if (!state.flash) return '';
  return `<div class="notice ${state.flash.type}">${escapeHtml(state.flash.text)}</div>`;
}

function renderLogin() {
  appEl.innerHTML = `
    <div class="auth-card">
      <h2>Вход по email</h2>
      <p class="muted">Мы отправим на вашу почту письмо со ссылкой. Нажмите на неё, чтобы попасть в кабинет.</p>
      ${renderFlash()}
      <form id="magic-form">
        <div class="input-group">
          <label for="email">Email</label>
          <input id="email" name="email" type="email" required placeholder="you@example.com" />
        </div>
        <button type="submit" class="primary">Получить ссылку</button>
      </form>
      ${state.loginDebug ? `<div class="notice success"><strong>Ссылка для разработки:</strong><br/><a href="${escapeHtml(state.loginDebug.url)}">${escapeHtml(state.loginDebug.url)}</a></div>` : ''}
    </div>
  `;

  const form = document.getElementById('magic-form');
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const email = String(formData.get('email') || '').trim();
    if (!email) return;
    await requestMagicLink(email, form.querySelector('button[type="submit"]'));
  });
}

function currentPlansSet() {
  return new Set(state.keys.map((key) => key.plan));
}

function formatNumber(value) {
  try {
    return new Intl.NumberFormat('ru-RU').format(value);
  } catch {
    return value;
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPrice(amount, currency) {
  if (!amount) return 'Бесплатно';
  try {
    return new Intl.NumberFormat('ru-RU', { style: 'currency', currency }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

function renderPlanCards() {
  if (!state.plans?.length) {
    return '<p class="muted">Загружаем информацию о тарифах...</p>';
  }
  const current = currentPlansSet();
  return `
    <div class="plans-grid">
      ${state.plans
        .map(
          (plan) => `
            <div class="plan-card ${current.has(plan.id) ? 'current' : ''}">
              <h3>${escapeHtml(plan.title)}</h3>
              <div class="plan-price">${escapeHtml(formatPrice(plan.price, plan.currency))}</div>
              <p class="muted">${escapeHtml(plan.description)}</p>
              <div class="muted">Лимит: ${formatNumber(plan.monthlyLimit)} запросов/мес</div>
              <ul class="plan-features">
                ${plan.features.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
              </ul>
            </div>
          `,
        )
        .join('')}
    </div>
  `;
}

function renderDashboard() {
  const email = state.user?.email || 'Загружаем...';
  const createdAt = state.user?.createdAt ? new Date(state.user.createdAt) : null;
  const createdText = createdAt ? createdAt.toLocaleDateString('ru-RU') : '';

  const keysHtml = renderKeys();

  appEl.innerHTML = `
    <div class="app-wrapper">
      <div class="app-header">
        <div class="brand">
          <h1>OneTapInbox</h1>
        </div>
        <div class="user-meta">
          <div>
            <div>${escapeHtml(email)}</div>
            ${createdText ? `<div class="muted">С нами с ${escapeHtml(createdText)}</div>` : ''}
          </div>
          <button id="logout-btn" class="secondary">Выйти</button>
        </div>
      </div>
      ${renderFlash()}
      <div class="grid-two" style="margin-bottom:24px;">
        <section class="card">
          <h2>Создать API-ключ</h2>
          <form id="create-key-form">
            <div class="input-group">
              <label for="key-type">Тип ключа</label>
              <select id="key-type" name="type">
                <option value="server">Серверный</option>
                <option value="browser">Браузерный</option>
              </select>
            </div>
            <div class="input-group">
              <label for="key-allowlist">Allow list</label>
              <textarea id="key-allowlist" name="allowlist" placeholder="https://app.example.com"></textarea>
              <small>Указывайте origin (например, https://app.example.com). Каждый с новой строки или через запятую.</small>
            </div>
            <button type="submit" class="primary">Создать ключ</button>
          </form>
        </section>
        <section class="card">
          <h2>Тарифы</h2>
          <p class="muted">Выбирайте подходящий план. Переход на более высокий тариф потребует оплаты через заглушку.</p>
          ${renderPlanCards()}
        </section>
      </div>
      <section class="card">
        <h2>Ваши ключи</h2>
        ${state.loading && !state.keys.length ? loaderHtml() : keysHtml}
      </section>
    </div>
  `;

  const logoutBtn = document.getElementById('logout-btn');
  logoutBtn?.addEventListener('click', (event) => {
    event.preventDefault();
    doLogout();
  });

  const createForm = document.getElementById('create-key-form');
  createForm?.addEventListener('submit', handleCreateKey);

  document.querySelectorAll('[data-copy]').forEach((btn) => btn.addEventListener('click', handleCopy));
  document.querySelectorAll('[data-rotate]').forEach((btn) => btn.addEventListener('click', handleRotate));
  document.querySelectorAll('form.allowlist-form').forEach((form) => form.addEventListener('submit', handleAllowlistSubmit));
  document.querySelectorAll('form.plan-form').forEach((form) => form.addEventListener('submit', handlePlanSubmit));
}

function loaderHtml() {
  return '<div class="loader"><span></span><span></span><span></span></div>';
}

function renderKeys() {
  if (!state.keys.length) {
    return '<p class="muted">API-ключи ещё не созданы.</p>';
  }

  return `<div class="keys-list">${state.keys.map(renderKeyCard).join('')}</div>`;
}

function renderKeyCard(key) {
  const allowlist = Array.isArray(key.allowlist) ? key.allowlist : [];
  const usage = state.usages[key.id];
  const monthlyLimit = usage?.month?.limit ?? state.plans.find((plan) => plan.id === key.plan)?.monthlyLimit ?? 0;
  const monthlyUsed = usage?.month?.used ?? 0;
  const percent = monthlyLimit ? Math.min(100, Math.round((monthlyUsed / monthlyLimit) * 100)) : 0;
  const planInfo = state.plans.find((plan) => plan.id === key.plan);
  const planTitle = planInfo?.title || key.plan;
  const createdAt = key.createdAt ? new Date(key.createdAt).toLocaleString('ru-RU') : '';
  const usageTotal = usage?.usageTotal ?? key.usageTotal ?? 0;

  return `
    <div class="card key-card" data-key="${escapeHtml(key.id)}">
      <header>
        <div>
          <div class="key-value">${escapeHtml(key.key)}<button type="button" class="secondary" data-copy="${escapeHtml(key.key)}">Скопировать</button></div>
          <div class="muted">Тип: ${key.type === 'server' ? 'Серверный' : 'Браузерный'} · Тариф: ${escapeHtml(planTitle)}</div>
          ${createdAt ? `<div class="muted">Создан ${escapeHtml(createdAt)}</div>` : ''}
        </div>
      </header>
      <div class="usage" style="margin-top:16px;">
        <div class="usage-stats">
          <span>Месяц: ${formatNumber(monthlyUsed)} из ${monthlyLimit ? formatNumber(monthlyLimit) : '—'}</span>
          <span>Всего: ${formatNumber(usageTotal)}</span>
        </div>
        <div class="usage-bar"><span style="width:${percent}%"></span></div>
      </div>
      <div class="key-actions">
        <button type="button" class="secondary" data-rotate="${escapeHtml(key.id)}">Выпустить новый ключ</button>
      </div>
      <div class="allowlist">
        <h3>Allow list</h3>
        <form class="allowlist-form" data-id="${escapeHtml(key.id)}">
          <div class="input-group">
            <textarea name="allowlist" rows="3" placeholder="https://app.example.com">${allowlist.map(escapeHtml).join('\n')}</textarea>
            <small>Мы автоматически нормализуем origin. Для пустого списка доступ открыт для всех доменов.</small>
          </div>
          <button type="submit" class="secondary">Сохранить allow list</button>
        </form>
      </div>
      <div class="plan-switch" style="margin-top:20px;">
        <h3>Изменить план</h3>
        <form class="plan-form" data-id="${escapeHtml(key.id)}">
          <div class="input-group">
            <label for="plan-${escapeHtml(key.id)}">Тариф</label>
            <select id="plan-${escapeHtml(key.id)}" name="plan">
              ${state.plans
                .map((plan) => `<option value="${escapeHtml(plan.id)}" ${plan.id === key.plan ? 'selected' : ''}>${escapeHtml(plan.title)}</option>`)
                .join('')}
            </select>
            <small>Переход подтверждается через stub-платёжную страницу.</small>
          </div>
          <button type="submit" class="primary">Перейти к оплате</button>
        </form>
      </div>
    </div>
  `;
}

async function requestMagicLink(email, button) {
  try {
    button.disabled = true;
    showFlash(null, '');
    const res = await fetch(`${API_BASE}/auth/magic/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || 'Не удалось отправить письмо.');
    }
    state.loginDebug = data?.debug || null;
    showFlash('success', 'Письмо отправлено! Проверьте почту.');
  } catch (error) {
    showFlash('error', error.message || 'Не удалось отправить письмо.');
  } finally {
    button.disabled = false;
  }
}

async function loadDashboardData() {
  state.loading = true;
  render();
  try {
    const [user, plans, keys] = await Promise.all([
      apiFetch('/me'),
      apiFetch('/billing/plans'),
      apiFetch('/apikeys'),
    ]);
    state.user = user;
    state.plans = Array.isArray(plans) ? plans : [];
    state.keys = Array.isArray(keys) ? keys : [];
    state.usages = {};
    render();
    await Promise.all(state.keys.map((key) => loadUsage(key.id)));
  } catch (error) {
    showFlash('error', error.message || 'Не удалось загрузить данные.');
  } finally {
    state.loading = false;
    render();
  }
}

async function loadUsage(keyId) {
  try {
    const usage = await apiFetch(`/apikeys/${keyId}/usage`);
    state.usages[keyId] = usage;
    render();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Failed to load usage for', keyId, error);
  }
}

async function handleCreateKey(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;

  const formData = new FormData(form);
  const type = formData.get('type');
  const allowlistRaw = String(formData.get('allowlist') || '');
  const allowlist = parseAllowlistText(allowlistRaw);

  try {
    const newKey = await apiFetch('/apikeys', {
      method: 'POST',
      body: { type, allowlist },
    });
    state.keys = [newKey, ...state.keys];
    state.usages[newKey.id] = { usageTotal: 0, month: { used: 0, limit: state.plans.find((plan) => plan.id === newKey.plan)?.monthlyLimit || 0 } };
    form.reset();
    showFlash('success', 'Ключ успешно создан.');
    await loadUsage(newKey.id);
  } catch (error) {
    showFlash('error', error.message || 'Не удалось создать ключ.');
  } finally {
    submit.disabled = false;
  }
}

function parseAllowlistText(text) {
  return text
    .split(/\r?\n|,/)
    .map((value) => value.trim())
    .filter(Boolean);
}

async function handleRotate(event) {
  const button = event.currentTarget;
  const id = button.dataset.rotate;
  if (!id) return;
  button.disabled = true;
  try {
    const rotated = await apiFetch(`/apikeys/${id}/rotate`, { method: 'POST' });
    const index = state.keys.findIndex((key) => key.id === id);
    if (index >= 0) {
      state.keys[index] = { ...state.keys[index], key: rotated.key };
    }
    showFlash('success', 'Ключ успешно обновлён.');
  } catch (error) {
    showFlash('error', error.message || 'Не удалось обновить ключ.');
  } finally {
    button.disabled = false;
  }
}

async function handleAllowlistSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const id = form.dataset.id;
  if (!id) return;
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  const allowlist = parseAllowlistText(String(new FormData(form).get('allowlist') || ''));

  try {
    const updated = await apiFetch(`/apikeys/${id}/allowlist`, {
      method: 'POST',
      body: { allowlist },
    });
    const index = state.keys.findIndex((key) => key.id === id);
    if (index >= 0) {
      state.keys[index] = { ...state.keys[index], allowlist: updated.allowlist };
    }
    showFlash('success', 'Allow list обновлён.');
  } catch (error) {
    showFlash('error', error.message || 'Не удалось обновить allow list.');
  } finally {
    submit.disabled = false;
  }
}

async function handlePlanSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const id = form.dataset.id;
  if (!id) return;
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  const plan = form.plan.value;

  try {
    const session = await apiFetch('/billing/sessions', {
      method: 'POST',
      body: { apiKeyId: id, plan },
    });
    showFlash('success', 'Открываем заглушку платежа. Подтвердите оплату в новом окне.');
    window.open(session.url, '_blank', 'noopener');
  } catch (error) {
    showFlash('error', error.message || 'Не удалось инициировать оплату.');
  } finally {
    submit.disabled = false;
  }
}

async function handleCopy(event) {
  const value = event.currentTarget.dataset.copy;
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
    showFlash('success', 'Ключ скопирован.');
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      showFlash('success', 'Ключ скопирован.');
    } catch (error) {
      showFlash('error', 'Не удалось скопировать ключ.');
    }
    document.body.removeChild(textarea);
  }
}

function doLogout() {
  localStorage.removeItem(STORAGE_KEY);
  state.token = null;
  state.user = null;
  state.keys = [];
  state.usages = {};
  showFlash('success', 'Вы вышли из аккаунта.');
}

function showFlash(type, text) {
  if (!type || !text) {
    state.flash = null;
    render();
    return;
  }
  state.flash = { type, text };
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => {
    state.flash = null;
    render();
  }, 5000);
  render();
}

async function apiFetch(path, options = {}) {
  const opts = { method: 'GET', ...options };
  const headers = new Headers(opts.headers || {});
  if (state.token) headers.set('Authorization', `Bearer ${state.token}`);
  headers.set('Accept', 'application/json');
  if (opts.body && !(opts.body instanceof FormData)) {
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    opts.body = JSON.stringify(opts.body);
  }
  opts.headers = headers;

  const res = await fetch(`${API_BASE}${path}`, opts);
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : await res.text();

  if (!res.ok) {
    if (res.status === 401) {
      handleUnauthorized();
    }
    const message = (data && (data.message || data.error)) || res.statusText || 'Ошибка запроса';
    throw new Error(message);
  }
  return data;
}

function handleUnauthorized() {
  localStorage.removeItem(STORAGE_KEY);
  state.token = null;
  state.user = null;
  state.keys = [];
  state.usages = {};
  if (state.view === 'stub') {
    stubState.error = 'Авторизуйтесь в основном окне и повторите попытку.';
    render();
  } else {
    showFlash('error', 'Сессия истекла. Войдите снова.');
  }
}

function handleWindowMessage(event) {
  if (event.origin !== window.location.origin) return;
  const data = event.data || {};
  if (data.type === 'billing:complete') {
    showFlash('success', 'Тариф обновлён. Обновляем данные...');
    loadDashboardData();
  }
}

async function loadStubSession() {
  stubState.loading = true;
  render();
  try {
    const session = await apiFetch(`/billing/sessions/${stubState.sessionId}`);
    stubState.data = session;
    stubState.error = null;
  } catch (error) {
    stubState.error = error.message || 'Не удалось загрузить данные сессии.';
  } finally {
    stubState.loading = false;
    render();
  }
}

async function confirmStub() {
  if (!stubState.sessionId) return;
  stubState.confirming = true;
  render();
  try {
    await apiFetch(`/billing/sessions/${stubState.sessionId}/confirm`, { method: 'POST' });
    stubState.message = 'Оплата успешно подтверждена. Окно можно закрыть.';
    stubState.error = null;
    render();
    if (window.opener) {
      window.opener.postMessage({ type: 'billing:complete', sessionId: stubState.sessionId }, window.location.origin);
    }
    setTimeout(() => {
      try {
        window.close();
      } catch {}
    }, 1500);
  } catch (error) {
    stubState.error = error.message || 'Не удалось подтвердить оплату.';
  } finally {
    stubState.confirming = false;
    render();
  }
}

function renderStub() {
  if (!state.token) {
    appEl.innerHTML = `
      <div class="stub-wrapper">
        <div class="card stub-card">
          <h2>Оплата тарифа</h2>
          <p class="muted">Авторизуйтесь в личном кабинете в соседней вкладке, затем обновите эту страницу.</p>
          <a class="primary" href="/">Перейти к входу</a>
        </div>
      </div>
    `;
    return;
  }

  if (!stubState.sessionId) {
    appEl.innerHTML = `
      <div class="stub-wrapper">
        <div class="card stub-card">
          <h2>Оплата тарифа</h2>
          <div class="notice error">Не найдена активная сессия оплаты.</div>
          <a class="secondary" href="/">Вернуться в кабинет</a>
        </div>
      </div>
    `;
    return;
  }

  if (stubState.loading) {
    appEl.innerHTML = `<div class="stub-wrapper"><div class="card stub-card">${loaderHtml()}</div></div>`;
    return;
  }

  const data = stubState.data;

  appEl.innerHTML = `
    <div class="stub-wrapper">
      <div class="card stub-card">
        <h2>Подтверждение оплаты</h2>
        ${stubState.error ? `<div class="notice error">${escapeHtml(stubState.error)}</div>` : ''}
        ${stubState.message ? `<div class="notice success">${escapeHtml(stubState.message)}</div>` : ''}
        ${data ? `
          <div class="stub-details">
            <p><strong>Тариф:</strong> ${escapeHtml(data.planDetails.title)}</p>
            <p><strong>Цена:</strong> ${escapeHtml(formatPrice(data.planDetails.price, data.planDetails.currency))}</p>
            <p><strong>Месячный лимит:</strong> ${formatNumber(data.planDetails.monthlyLimit)} запросов</p>
            <p><strong>Ключ:</strong> ${escapeHtml(data.apiKey.id)}</p>
          </div>
        ` : ''}
        <div class="stub-actions">
          <button class="primary" id="confirm-payment" ${stubState.confirming ? 'disabled' : ''}>Подтвердить оплату</button>
          <button class="secondary" id="back-to-portal">Открыть кабинет</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('confirm-payment')?.addEventListener('click', (event) => {
    event.preventDefault();
    confirmStub();
  });
  document.getElementById('back-to-portal')?.addEventListener('click', (event) => {
    event.preventDefault();
    window.open('/', '_blank');
  });
}
