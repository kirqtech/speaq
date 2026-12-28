"use client";

import type { TextDirection } from "@/lib/languages/types";
import { splitScriptSegments } from "@/lib/bidi";

/**
 * Renders mixed English/target-script prose with proper bidirectional isolation
 * and Arabic font/scale styling for embedded RTL runs.
 */
export function BidiText({
  text,
  className = "",
  dir = "rtl",
  arabicClassName = "arabic-inline font-semibold",
}: {
  text: string;
  className?: string;
  dir?: TextDirection;
  arabicClassName?: string;
}) {
  const cleaned = text.replace(/`([^`]+)`/g, "$1");
  return (
    <span dir="ltr" className={className} style={{ unicodeBidi: "isolate" }}>
      {splitScriptSegments(cleaned, dir).map((seg, idx) =>
        seg.isRtl ? (
          <bdi key={idx} dir="rtl" lang="ar" className={arabicClassName}>
            {seg.text}
          </bdi>
        ) : (
          <bdi key={idx} dir="ltr">
            {seg.text}
          </bdi>
        )
      )}
    </span>
  );
}
