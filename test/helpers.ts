export function uniqueEmail(prefix = 'e2e') {
  const stamp = Date.now().toString(36);
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}+${stamp}${rnd}@onetapinbox.test`;
}
