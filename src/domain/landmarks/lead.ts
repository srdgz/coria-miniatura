const SENTENCE_END = /[.!?]\s+/;

export type Lead = { readonly lead: string; readonly rest: string };

export function splitLead(text: string): Lead {
  const end = SENTENCE_END.exec(text);
  if (end === null) return { lead: text, rest: "" };
  return { lead: text.slice(0, end.index + 1), rest: text.slice(end.index + end[0].length) };
}
