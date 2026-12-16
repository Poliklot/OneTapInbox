import { post } from "./post.js";
import { createInboxWidget, maskEmail, widgetText } from "./index.js";

// Static markup only. Recipient addresses are always inserted as text.
const template = document.createElement("template");
template.innerHTML = `
<style>
:host {
  container-type: inline-size;
  display: block;
  width: 100%;
  max-width: 420px;
  color-scheme: light dark;
  color: var(--oti-ink, light-dark(#132448, #edf3ff));
  font:
    500 16px/1.5 Manrope,
    -apple-system,
    system-ui,
    sans-serif;
  text-align: center;
  overflow-wrap: anywhere;
}
:host([theme="light"]) {
  color-scheme: light;
}
:host([theme="dark"]) {
  color-scheme: dark;
}
* {
  box-sizing: border-box;
}
.card {
  position: relative;
  overflow: hidden;
  padding: 32px clamp(18px, 7%, 36px) 34px;
  border-radius: var(--oti-radius, 26px);
  background: var(--oti-surface, light-dark(#fff, #1b2b49));
  box-shadow:
    0 20px 50px -12px #203b792b,
    0 3px 6px #203b790d,
    0 0 0 1px #172f670a;
}
.card::before {
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: 5px;
  color: var(--oti-accent, light-dark(#2555eb, #a4c4ff));
  opacity: 0.82;
  background: repeating-linear-gradient(
    -55deg,
    currentColor 0 13px,
    transparent 13px 23px,
    color-mix(in srgb, currentColor 45%, transparent) 23px 36px,
    transparent 36px 46px
  );
}
.post {
  display: block;
  width: 164px;
  max-width: 63%;
  height: auto;
  margin: 0 auto 10px;
}
h2 {
  font-family: inherit;
  font-weight: 800;
  font-size: clamp(23px, 5vw, 29px);
  line-height: 1.2;
  letter-spacing: -0.035em;
  margin: 0 0 12px;
  text-wrap: balance;
}
p {
  font-size: 16px;
  line-height: 1.5;
  margin: 0 0 4px;
  opacity: 0.78;
  text-wrap: balance;
}
.email {
  font-size: 17px;
  font-weight: 700;
  line-height: 1.55;
  overflow-wrap: anywhere;
  min-height: 26px;
}
.oti {
  margin-top: 24px;
  min-height: 54px;
  display: grid;
  align-content: stretch;
  gap: 8px;
  font-size: 16px;
  line-height: 1.45;
}
.oti a {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px;
  background: var(--oti-accent, light-dark(#2555eb, #a4c4ff));
  color: var(--oti-text, light-dark(#fff, #101c38));
  border-radius: var(--oti-button-radius, 14px);
  font-weight: 700;
  text-decoration: none;
  transition: filter 0.15s;
}
.oti .oti-logo {
  object-fit: contain;
  box-sizing: border-box;
  flex: none;
  width: 1.75em;
  height: 1.75em;
  padding: 0.16em;
  background: #fff;
  border-radius: 29%;
  box-shadow: 0 1px 3px #0816321a;
}
.oti .oti-tile,
.oti .oti-round {
  padding: 0;
  background: transparent;
  border-radius: 24%;
  box-shadow: none;
}
.oti .oti-round {
  border-radius: 50%;
  background: #fff;
  padding: 1px;
}
.oti a:first-child:after {
  flex: none;
  content: "";
  width: 16px;
  height: 16px;
  background: currentColor;
  clip-path: polygon(
    15% 0,
    100% 0,
    100% 85%,
    86% 85%,
    86% 24%,
    10% 100%,
    0 90%,
    76% 14%,
    15% 14%
  );
  scale: 0.8;
}
.oti a + a {
  color: inherit;
  background: transparent;
  box-shadow: inset 0 0 0 1px #8997ae99;
}
.oti:has(a + a) {
  grid-template-columns: 1.35fr 1fr;
}
.oti:has(a + a) a {
  font-size: 14px;
  line-height: 1.2;
  padding: 8px 6px;
  gap: 6px;
}
.oti:has(a + a) a:first-child:after {
  display: none;
}
@container (max-width:290px) {
  .oti:has(a + a) {
    grid-template-columns: 1fr;
  }
  .oti:has(a + a) a {
    min-height: 44px;
  }
}
.oti a:hover {
  filter: brightness(0.91);
}
.oti a + a:hover {
  text-decoration: underline;
}
.oti a:focus-visible {
  outline: 3px solid var(--oti-focus, light-dark(#2654df, #ffdb70));
  outline-offset: 4px;
}
:host([compact]) .card {
  padding: 0;
  box-shadow: none;
  background: none;
  overflow: visible;
}
:host([plain]) .card::before,
:host([plain]) .post,
:host([compact]) .card::before,
:host([compact]) .intro {
  display: none;
}
:host([compact]) .oti {
  margin: 0;
}
@media (max-width: 600px) {
  .card {
    padding-top: 22px;
    padding-bottom: 24px;
  }
  .post {
    width: 136px;
    margin-bottom: 6px;
  }
  h2 {
    margin-bottom: 8px;
  }
  .oti {
    margin-top: 18px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .post {
    animation: deliver 0.5s ease-out;
  }
  @keyframes deliver {
    0% {
      transform: translate(-14px, 5px) rotate(-6deg);
    }
    55% {
      transform: translate(3px, -4px) rotate(4deg);
    }
  }
  .left {
    transform-origin: 60px 75px;
    animation: beat-left 4.8s ease-in-out infinite;
  }
  .right {
    transform-origin: 160px 70px;
    animation: beat-right 4.8s ease-in-out infinite;
  }
  .letter {
    animation: float 4.8s ease-in-out infinite;
  }
}
@keyframes beat-left {
  0%,
  28%,
  100% {
    transform: rotate(0deg);
  }
  6%,
  18% {
    transform: rotate(-31deg);
  }
  12%,
  24% {
    transform: rotate(6deg);
  }
  58% {
    transform: rotate(-9deg);
  }
}
@keyframes beat-right {
  0%,
  28%,
  100% {
    transform: rotate(0deg);
  }
  6%,
  18% {
    transform: rotate(31deg);
  }
  12%,
  24% {
    transform: rotate(-6deg);
  }
  58% {
    transform: rotate(9deg);
  }
}
@keyframes float {
  0%,
  100% {
    transform: translateY(0);
  }
  10% {
    transform: translateY(-3px);
  }
  15% {
    transform: translateY(-1px);
  }
  23% {
    transform: translateY(-5px);
  }
  62% {
    transform: translateY(3px);
  }
}
</style>
<div class="card">
  <div class="intro">
    ${post}
    <h2></h2>
    <p></p>
    <div class="email"><slot name="address"></slot></div>
  </div>
  <div class="links"></div>
</div>`;
class OneTapInbox extends HTMLElement {
  static observedAttributes = [
    "email",
    "address",
    "lang",
    "provider-id",
    "no-logo",
    "heading",
    "message",
    "button-label",
    "app-label",
    "fallback",
  ];
  constructor() {
    super();
    if (this.shadowRoot) return; // Upgrade an existing declarative shadow tree in place.
    this.attachShadow({ mode: "open" }).append(
      template.content.cloneNode(true),
    );
  }
  connectedCallback() {
    this.render();
  }
  attributeChangedCallback(name, oldValue, value) {
    if (this.isConnected && oldValue !== value) this.render(name);
  }
  render(changed) {
    const root = this.shadowRoot;
    const email = this.getAttribute("email") || "";
    const providerId = this.getAttribute("provider-id");
    const mode = this.getAttribute("address");
    const address = root.querySelector(".email");
    address.hidden = mode === "hidden";
    if (address.hidden || mode === "masked") {
      // Remove the full-address slot too, including any user-supplied label.
      address.textContent = address.hidden ? "" : maskEmail(email);
    } else {
      let slot = address.querySelector("slot");
      if (!slot) {
        slot = document.createElement("slot");
        slot.name = "address";
        address.replaceChildren(slot);
      }
      slot.textContent = email;
    }
    if ((changed === "email" || changed === "provider-id") && this.widget) {
      this.widget.updateEmail(email, providerId);
      return;
    }
    const lang = this.closest("[lang]")?.lang || navigator.language;
    const text = widgetText(lang, mode);
    root.querySelector("h2").textContent =
      this.getAttribute("heading") || text.heading;
    root.querySelector("p").textContent =
      this.getAttribute("message") || text.message;
    const labels = {
      button: this.getAttribute("button-label")?.trim() || text.button,
      app: this.getAttribute("app-label")?.trim() || text.app,
      unknown: this.getAttribute("fallback")?.trim() || text.unknown,
    };
    this.widget = createInboxWidget({
      target: root.querySelector(".links"),
      lang,
      email,
      providerId,
      labels,
      logo: !this.hasAttribute("no-logo"),
    });
  }
}

if (!customElements.get("one-tap-inbox"))
  customElements.define("one-tap-inbox", OneTapInbox);
