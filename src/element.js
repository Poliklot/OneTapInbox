import { createInboxWidget } from "./index.js";

// Static markup only. Recipient addresses are always inserted as text.
const template = document.createElement("template");
template.innerHTML = `
<style>
:host {
  container-type: inline-size;
  display: block;
  width: 100%;
  max-width: 420px;
  color: var(--oti-ink, #132448);
  font:
    500 16px/1.5 Manrope,
    -apple-system,
    system-ui,
    sans-serif;
  text-align: center;
}
* {
  box-sizing: border-box;
}
.card {
  position: relative;
  overflow: hidden;
  padding: 32px clamp(18px, 7%, 36px) 34px;
  border-radius: 26px;
  background: var(--oti-surface, #fff);
  box-shadow:
    0 20px 50px -12px #203b792b,
    0 3px 6px #203b790d,
    0 0 0 1px #172f670a;
}
.card::before {
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: 7px;
  background: repeating-linear-gradient(
    -55deg,
    #3563f4 0 15px,
    transparent 15px 26px,
    #fa6652 26px 41px,
    transparent 41px 52px
  );
}
img {
  display: block;
  width: 155px;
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
  padding: 14px 12px;
  background: var(--oti-accent, #2555eb);
  color: var(--oti-text, #fff);
  border-radius: 14px;
  font-weight: 700;
  text-decoration: none;
  transition: filter 0.15s;
}
.oti a:first-child:after {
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
  outline: 3px solid var(--oti-focus, #2654df);
  outline-offset: 4px;
}
:host([compact]) .card {
  padding: 0;
  box-shadow: none;
  background: none;
  overflow: visible;
}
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
  img {
    width: 128px;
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
  img {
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
}
</style>
<div class="card">
  <div class="intro">
    <img alt="" referrerpolicy="no-referrer" width="220" height="140"/>
    <h2></h2>
    <p></p>
    <div class="email"><slot name="address"></slot></div>
  </div>
  <div class="links"></div>
</div>`;
template.content.querySelector("img").src = new URL(
  "./post.svg",
  import.meta.url,
).href;

class OneTapInbox extends HTMLElement {
  static observedAttributes = ["email", "lang", "provider-id"];
  constructor() {
    super();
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
    root.querySelector("slot").textContent = email;
    if ((changed === "email" || changed === "provider-id") && this.widget) {
      this.widget.updateEmail(email, providerId);
      return;
    }
    const ru = (
      this.lang ||
      document.documentElement.lang ||
      navigator.language
    )
      .toLowerCase()
      .startsWith("ru");
    root.querySelector("h2").textContent = ru
      ? "Проверьте почту"
      : "Check your inbox";
    root.querySelector("p").textContent = ru
      ? "Мы отправили письмо на адрес"
      : "We sent an email to";
    const labels = ru
      ? {
          open: "Открыть",
          app: "В приложении",
          unknown: "Проверьте входящие и папку «Спам».",
        }
      : {};
    this.widget = createInboxWidget({
      target: root.querySelector(".links"),
      email,
      providerId,
      labels,
    });
  }
}

if (!customElements.get("one-tap-inbox"))
  customElements.define("one-tap-inbox", OneTapInbox);
