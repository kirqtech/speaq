import type { TextDirection } from "@/lib/languages/types";

export function splitBidiSegments(text: string): Array<{ text: string; isArabic: boolean }> {
  if (!text) return [];
  const re = /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\.{2,3}[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+|\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+|ـ|-[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*)/g;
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

/**
 * Direction-aware segment splitter. For RTL scripts (Arabic), delegates to
 * `splitBidiSegments`; for LTR scripts, returns the string cleanly without
 * injecting RTL segmentation or isolation.
 */
export function splitScriptSegments(
  text: string,
  dir: TextDirection = "rtl"
): Array<{ text: string; isRtl: boolean }> {
  if (!text) return [];
  if (dir === "ltr") {
    return [{ text, isRtl: false }];
  }
  return splitBidiSegments(text).map((seg) => ({
    text: seg.text,
    isRtl: seg.isArabic,
  }));
}
