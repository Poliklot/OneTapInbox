import { ProviderService } from './provider.service';

jest.mock('dns/promises', () => ({
  resolveMx: jest.fn(),
}));
const { resolveMx } = jest.requireMock('dns/promises');

const redisMock = {
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue('OK'),
};

const makeCounter = () => ({ inc: jest.fn() });

const configMock = { get: jest.fn(() => '') };

const createService = () =>
  new ProviderService(redisMock as any, configMock as any, makeCounter() as any, makeCounter() as any);

describe('ProviderService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    configMock.get.mockReturnValue('');
  });

  it('detects gmail by public map', async () => {
    const svc = createService();
    const res = await svc.detect('user@gmail.com');
    expect(res.providerId).toBe('gmail');
    expect(res.method).toBe('public-domain');
    expect(res.iconUrl).toBe('/provider-icons/gmail.svg');
    expect(res.targets).toEqual({ web: 'https://mail.google.com/' });
  });

  it('detects outlook by MX', async () => {
    (resolveMx as jest.Mock).mockResolvedValueOnce([
      { exchange: 'example.mail.protection.outlook.com', priority: 0 },
    ]);
    const svc = createService();
    const res = await svc.detect('user@company.com');
    expect(res.providerId).toBe('outlook');
    expect(res.method).toBe('mx-lookup');
    expect(res.mxEvidence.length).toBeGreaterThan(0);
    expect(res.iconUrl).toBe('/provider-icons/outlook.svg');
    expect(res.targets).toEqual({ web: 'https://outlook.live.com/mail/' });
  });

  it('returns unknown if MX empty', async () => {
    (resolveMx as jest.Mock).mockResolvedValueOnce([]);
    const svc = createService();
    const res = await svc.detect('user@unknown.tld');
    expect(res.providerId).toBe('unknown');
    expect(res.iconUrl).toBeNull();
    expect(res.targets).toEqual({ web: 'mailto:user@unknown.tld' });
  });

  it('returns requested deeplink when available', async () => {
    const svc = createService();
    const res = await svc.detect('user@gmail.com', 'ios');
    expect(res.targets).toEqual({
      web: 'https://mail.google.com/',
      ios: 'googlegmail://',
    });
  });

  it('skips unavailable deeplink for requested target', async () => {
    const svc = createService();
    const res = await svc.detect('user@vk.com', 'macos');
    expect(res.targets).toEqual({
      web: 'https://vk.mail.ru/inbox',
    });
  });

  it('builds widget suggestions with primary and secondary', async () => {
    const svc = createService();
    const res = await svc.detectWidget('person@vk.com');

    expect(res.primary?.providerId).toBe('vk');
    expect(res.secondary?.providerId).toBe('mailru');
    expect(res.alternatives.map((a) => a.providerId)).toContain('gmail');
  });

  it('returns only alternatives for providers without official clients', async () => {
    const svc = createService();
    const res = await svc.detectWidget('user@rambler.ru');

    expect(res.primary).toBeNull();
    expect(res.secondary).toBeNull();
    expect(res.alternatives).toHaveLength(3);
    expect(res.alternatives[0].providerId).toBe('rambler');
  });

  it('falls back to default order when provider is unknown', async () => {
    (resolveMx as jest.Mock).mockResolvedValueOnce([]);
    const svc = createService();
    const res = await svc.detectWidget('user@unknown.tld');

    expect(res.primary).toBeNull();
    expect(res.secondary).toBeNull();
    expect(res.alternatives.map((a) => a.providerId)).toEqual([
      'gmail',
      'outlook',
      'mailru',
    ]);
  });
});
