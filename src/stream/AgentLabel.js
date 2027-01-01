// Shared by the Norfolk writers and the page. Decide case from the sentence,
// never the spelling used in a commit, a host notice or a chat suggestion.
export function agentLabel(text) {
  if (typeof text !== 'string' || !/codex|the AI agent/i.test(text)) return text;
  return text.replace(/\b(?:codex|the AI agent)\b(['’]s\b)?/gi, (_, possessive, at) => {
    const start = /(?:^|[.!?…])\s*["'“‘(]*$/.test(text.slice(0, at));
    return (start ? 'An AI agent' : 'an AI agent') + (possessive ? "'s" : '');
  });
}

// Retain the original wording for other cities.
export function originalLabel(text) {
  if (typeof text !== 'string' || !/codex/i.test(text)) return text;
  return text.replace(/\bcodex(['’]s)\b/gi, "the AI agent's")
    .replace(/\bcodex\b/gi, word => word[0] === 'C' ? 'The AI agent' : 'the AI agent');
}

// The old broadcast can pick up a new writer before its Chrome profile
// is replaced. Keep the previous article for both generations of data.
export function legacyLabel(text) {
  if (typeof text !== 'string') return text;
  return originalLabel(text).replace(/\ban AI agent\b/gi, word => word[0] === 'A' ? 'The AI agent' : 'the AI agent');
}
