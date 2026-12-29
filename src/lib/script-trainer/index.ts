import { ARABIC_SCRIPT_PACK } from "./packs/arabic";
import { CYRILLIC_SCRIPT_PACK } from "./packs/cyrillic";
import type { ScriptTrainerPack } from "./types";

/**
 * Registry of all Script Trainer packs.
 * Drop a new data pack into `packs/` and register it here to add a script
 * with zero UI or engine changes.
 */
export const SCRIPT_TRAINER_PACKS: Record<string, ScriptTrainerPack> = {
  arabic: ARABIC_SCRIPT_PACK,
  cyrillic: CYRILLIC_SCRIPT_PACK,
};

export function getScriptTrainerPack(scriptKey: string): ScriptTrainerPack | null {
  return SCRIPT_TRAINER_PACKS[scriptKey.toLowerCase()] ?? null;
}

export function getScriptTrainerPackForTrack(
  trackId: string,
  script?: string
): ScriptTrainerPack | null {
  if (script) {
    const normalized = script.toLowerCase();
    if (normalized === "latin") return null;
    return SCRIPT_TRAINER_PACKS[normalized] ?? null;
  }

  switch (trackId) {
    case "algerian":
    case "shami":
      return ARABIC_SCRIPT_PACK;
    case "bulgarian":
      return CYRILLIC_SCRIPT_PACK;
    default:
      return null;
  }
}

export * from "./types";
export * from "./engine";
export * from "./storage";
export * from "./sync";
export { ARABIC_SCRIPT_PACK, CYRILLIC_SCRIPT_PACK };
