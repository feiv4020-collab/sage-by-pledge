// Pulls a display name out of free text such as "I'm Eminence.", "my name is Ada Obi", "call me Tunde".
const LEAD = /^(?:hi|hello|hey|yo)?[\s,!.]*(?:(?:my\s+(?:first\s+)?name\s+is|my\s+name's|name'?s|i\s+am|i'?m|im|it'?s|its|this\s+is|they\s+call\s+me|people\s+call\s+me|you\s+can\s+call\s+me|call\s+me|just\s+call\s+me|i\s+go\s+by)(?:\s+|[.!,]*$))+/i;
const STOP = new Set(["a", "an", "the", "not", "just", "so", "very", "here", "ok", "okay", "yes", "no", "me", "i"]);
export function extractName(input: string, fallback = "friend"): string {
  let s = String(input ?? "").normalize("NFKC").replace(/[\u2018\u2019\u02bc`\u00b4]/g, "'").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 80);
  s = s.replace(LEAD, "").trim();
  const words = (s.match(/[\p{L}][\p{L}'’-]*/gu) ?? []).filter(w => !STOP.has(w.toLowerCase()));
  if (!words.length) return fallback;
  const name = words.slice(0, 2).join(" ");              // allow "Ada Obi", keep it short
  return name.charAt(0).toUpperCase() + name.slice(1);
}
