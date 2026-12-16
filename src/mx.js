import { Resolver } from "node:dns/promises";
import { providers } from "./providers.js";
import { validDomain } from "./index.js";

const resolver = new Resolver({ timeout: 2000, tries: 2 });
const rules = {
  gmail: ["aspmx.l.google.com", "smtp.google.com", "googlemail.com"],
  outlook: ["mail.protection.outlook.com"],
  yandex: ["mx.yandex.net"],
  mailru: ["mxs.mail.ru"],
  icloud: ["mail.icloud.com"],
  proton: ["protonmail.ch", "protonmail.com"],
  zoho: ["mx.zoho.com", "mx.zoho.eu"],
};

export async function lookupProvider(
  domain,
  resolve = (host) => resolver.resolveMx(host),
) {
  if (!validDomain(domain))
    throw new TypeError("Expected a domain, not an email address");
  domain = domain.toLowerCase();
  const known = providers.find((p) => p.domains.includes(domain));
  if (known) return known.id;
  let records;
  try {
    records = await resolve(domain + ".");
  } catch (e) {
    if (["ENOTFOUND", "ENODATA"].includes(e.code)) return null;
    throw e;
  }
  for (const record of records.sort((a, b) => a.priority - b.priority)) {
    const host = record.exchange.toLowerCase().replace(/\.$/, "");
    for (const [id, suffixes] of Object.entries(rules)) {
      if (suffixes.some((s) => host === s || host.endsWith("." + s))) return id;
    }
  }
  return null;
}
