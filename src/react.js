import { createElement } from "react";
import { button } from "./server.js";

export function InboxButton({ email, lang }) {
  return createElement("div", {
    dangerouslySetInnerHTML: { __html: button(email, lang) },
  });
}
