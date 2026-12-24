export function splitBidiSegments(text: string): Array<{ text: string; isArabic: boolean }> {
  if (!text) return [];
  const re = /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\.{2,3}[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+|\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+|ـ|-)*)/g;
  const parts: Array<{ text: string; isArabic: boolean }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, match.index), isArabic: false });
    }
    parts.push({ text: match[0], isArabic: true });
    lastIndex = re.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), isArabic: false });
  }
  return parts;
}
