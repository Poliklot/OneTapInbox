// Only the public file id may reach fetch. The secret stays in the fragment.
export function parsePreviewLink(input) {
  let text;
  try {
    text = decodeURIComponent(input).replace(/[\s\u200b-\u200d\ufeff]/g, "");
  } catch {
    return null;
  }
  // Accept a pasted link or fragment, including punctuation from a message.
  const fragment = text.slice(text.lastIndexOf("#") + 1);
  const match = /^(?:([a-f0-9]{32})\.)?([\w-]{43})=?[\\.,;:!?»”"')\]]*$/.exec(
    fragment,
  );
  if (!match) return null;
  const [, id, key] = match;
  return { id, key };
}
