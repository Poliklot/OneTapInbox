import { h } from "vue";
import { button } from "./server.js";

export const InboxButton = {
  name: "InboxButton",
  inheritAttrs: false,
  props: { email: { type: String, required: true }, lang: String },
  render() {
    return h("div", { innerHTML: button(this.email, this.lang) });
  },
};
