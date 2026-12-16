"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uniqueEmail = uniqueEmail;
// test/helpers.ts
function uniqueEmail(prefix = 'e2e') {
    const stamp = Date.now().toString(36);
    const rnd = Math.random().toString(36).slice(2, 8);
    return `${prefix}+${stamp}${rnd}@OneTapInbox.test`;
}
