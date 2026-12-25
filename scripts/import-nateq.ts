import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

import { stripArabicDiacritics, hasHarakat } from "../src/lib/arabic/translit";

type RawNateqItem = {
  arabic: string;
  arabic_plain?: string;
  translit?: string[];
  translation_en?: string;
  dialect?: string;
  category?: string;
  notes?: string;
};

export type NormalizedNateqEntry = {
  id: string;
  dialectId: "shami";
  kind: "word" | "phrase";
  arabicVoweled: string;
  arabicPlain: string;
  translit: string[];
  translationEn: string;
  pos: string;
  a1Tier: 2 | 3;
  frequencyRank: number;
  source: "nateq";
  nateqKey: string;
};

const NUMBER_ONLY_RE = /^(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|\d+)(\s*\/\s*.*)?$/i;

export function loadNateqLevantineCorpus(): NormalizedNateqEntry[] {
  const repoPath = process.env.NATEQ_REPO_PATH || path.resolve(process.cwd(), "../nateq");
  const wordsPath = path.join(repoPath, "data/levantine/words.json");
  const phrasesPath = path.join(repoPath, "data/levantine/phrases.json");

  if (!fs.existsSync(wordsPath) || !fs.existsSync(phrasesPath)) {
    throw new Error(
      `Could not find Nateq Levantine datasets at ${repoPath}/data/levantine/. Set NATEQ_REPO_PATH in .env.local.`
    );
  }

  const rawWords = JSON.parse(fs.readFileSync(wordsPath, "utf8")) as RawNateqItem[];
  const rawPhrases = JSON.parse(fs.readFileSync(phrasesPath, "utf8")) as RawNateqItem[];

  const seenPlain = new Set<string>();
  const out: NormalizedNateqEntry[] = [];

  const processList = (items: RawNateqItem[], kind: "word" | "phrase", baseRank: number) => {
    items.forEach((item, idx) => {
      const ar = String(item.arabic || "").trim();
      const plain = String(item.arabic_plain || stripArabicDiacritics(ar)).trim();
      const en = String(item.translation_en || "").trim();
      if (!ar || !plain || !en) return;
      if (NUMBER_ONLY_RE.test(en)) return; // Skip pure numbers per learner profile
      if (!hasHarakat(ar)) return;
      if (seenPlain.has(plain)) return;
      seenPlain.add(plain);

      const translit = Array.isArray(item.translit)
        ? item.translit.map((t) => String(t).trim()).filter(Boolean)
        : [];
      if (!translit.length) return;

      // Early items in Nateq's curated list are higher everyday utility (Tier 2), later ones Tier 3 immersion
      const isShortEveryday = kind === "word" ? idx < 280 : idx < 240;
      const hash = crypto.createHash("sha256").update(plain).digest("base64url").slice(0, 16);

      out.push({
        id: `nateq-lev-${hash}`,
        dialectId: "shami",
        kind,
        arabicVoweled: ar,
        arabicPlain: plain,
        translit,
        translationEn: en,
        pos: kind === "word" ? "word" : "phrase",
        a1Tier: isShortEveryday ? 2 : 3,
        frequencyRank: baseRank + idx,
        source: "nateq",
        nateqKey: `levantine:${plain}`,
      });
    });
  };

  processList(rawWords, "word", 1000);
  processList(rawPhrases, "phrase", 3000);

  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const entries = loadNateqLevantineCorpus();
  const outDir = path.resolve(process.cwd(), "src/data/generated");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "nateq-levantine.json");
  fs.writeFileSync(outPath, JSON.stringify(entries, null, 2), "utf8");
  const wCount = entries.filter((e) => e.kind === "word").length;
  const pCount = entries.filter((e) => e.kind === "phrase").length;
  console.log(`Imported ${entries.length} Nateq Levantine entries (${wCount} words, ${pCount} phrases) -> ${outPath}`);
}
