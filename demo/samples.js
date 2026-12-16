import { providers } from "../src/providers.js";
const order = ["gmail", "outlook", "yandex", "icloud", "proton", "mailru"];
export const samples = [...providers].sort(
  (a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99),
);
