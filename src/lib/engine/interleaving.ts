import type { ContrastInterleavingDTO } from "@/lib/types-curriculum";

/**
 * Minimal shape needed to resolve a grammar contrast group from curriculum items.
 */
export interface ContrastGroupCandidate {
  id: string;
  grammarTag?: string | null;
  contrastGroupId?: string;
}

/**
 * Maps real `grammarTag` values across Speaq tracks (`algerian`, `shami`,
 * `german`, `bulgarian`, `lithuanian`) into confusable grammar contrast families
 * so interleaving works immediately without mass manual authoring.
 */
export const GRAMMAR_TAG_TO_CONTRAST_GROUP: Readonly<Record<string, string>> = {
  // Negation patterns (ma...sh, machi, ma/mish)
  neg_ma_sh: "negation",
  negation_mash: "negation",
  negation_machi: "negation",
  negation: "negation",
  softener_neg: "negation",

  // Present & progressive prefixes (n-, b-, 3am-)
  present_n: "present_tense",
  present_n_ou: "present_tense",
  fr_loan_verb_n: "present_tense",
  verb_form2_n: "present_tense",
  verb_hollow_present: "present_tense",
  verb_n_defective: "present_tense",
  "b-present": "present_tense",
  "3am-progressive": "present_tense",

  // Past tense & habitual past
  past_core: "past_tense",
  past_hollow: "past_tense",
  past_habitual: "past_tense",
  verb_past_suffix: "past_tense",
  "past-regular": "past_tense",
  "past-hollow": "past_tense",
  "past-defective": "past_tense",

  // Future particles (ra7 / rah)
  future_rah: "future_tense",
  "future-ra7": "future_tense",

  // Active participles & stative adjectives
  participle: "participle",
  participle_state: "participle",
  "active-participle": "participle",
  state_an: "participle",

  // Possessives & attached pronoun suffixes
  suffix_pronoun: "possession_suffix",
  poss_3and: "possession_suffix",
  poss_taa: "possession_suffix",
  possessive: "possession_suffix",
  "possessive-suffix": "possession_suffix",
  taba3: "possession_suffix",
  ta3_partitive: "possession_suffix",
  health_3andi: "possession_suffix",

  // Copula & pseudo-verbs (rani, bidd, fi, no-copula)
  copula_rani: "copula_pseudo",
  banter_copula: "copula_pseudo",
  banter_rani: "copula_pseudo",
  "no-copula": "copula_pseudo",
  "pseudo-verb": "copula_pseudo",
  pseudo_verb: "copula_pseudo",

  // Gender & feminine agreement
  gender_flip: "gender_agreement",
  gender: "gender_agreement",
  "fem-agreement": "gender_agreement",
  "gendered-you": "gender_agreement",
  "ta-marbuta-t": "gender_agreement",

  // Relative pronouns & discourse connectors
  relative: "connectors_relative",
  "relative-yalli": "connectors_relative",
  connector: "connectors_relative",
  connector_balance: "connectors_relative",
  connector_cause: "connectors_relative",
  fr_loan_connector: "connectors_relative",

  // Modals & polite request forms
  modal: "modals",
  softener_request: "modals",
  softener_phrase: "modals",
  soft_disagreement: "modals",

  // Definite article & sun-letter assimilation
  fr_loan_el: "definite_article",
  fr_loan_la: "definite_article",
  fr_loan_noun: "definite_article",
  "sun-assimilation": "definite_article",
  sun_letter: "definite_article",

  // Phonological minimal-contrast groups
  guttural: "phonology_contrast",
  guttural_mix: "phonology_contrast",
  emphatic: "phonology_contrast",
  emphatic_mix: "phonology_contrast",

  // Derived verb forms
  "form-v": "derived_forms",
  "form-viii": "derived_forms",

  // Register contrasts
  register_elder: "register",
  register_polite: "register",
  street_register: "register",
  register: "register",

  // Non-Arabic tracks (German / Lithuanian)
  case_accusative: "case_contrast",
  case_genitive: "case_contrast",
  particle: "particles",
  contraction: "particles",
};

/**
 * Resolves the canonical contrast group ID for a lexeme or exercise item.
 * Explicit `contrastGroupId` always wins; otherwise maps `grammarTag`.
 */
export function resolveContrastGroupId(
  item: Pick<ContrastGroupCandidate, "grammarTag" | "contrastGroupId"> | null | undefined
): string | undefined {
  if (!item) return undefined;
  const explicit = item.contrastGroupId?.trim();
  if (explicit) return explicit;
  const tag = item.grammarTag?.trim().toLowerCase();
  if (!tag) return undefined;
  return GRAMMAR_TAG_TO_CONTRAST_GROUP[tag];
}

/**
 * Only Spiral (Stage 3) and Produce (Stage 5) interleave confusable grammar contrasts.
 * Build (Stage 2) remains deliberately blocked to scaffold proceduralization and fluency.
 */
export function isInterleavingEnabledForStage(stageNumber?: number | null): boolean {
  return stageNumber === 3 || stageNumber === 5;
}

/**
 * Reorders an already-filtered, seen-only candidate pool so distractors from
 * competing `contrastGroupId`s are chosen first. Never adds or removes items.
 */
export function prioritizeCompetingContrastDistractors<T extends ContrastGroupCandidate>(
  candidates: T[],
  targetContrastGroupId?: string,
  baseOrder?: (items: T[]) => T[]
): T[] {
  const ordered = baseOrder ? baseOrder(candidates) : candidates;
  if (!targetContrastGroupId) return ordered;

  const competing: T[] = [];
  const sameOrUntagged: T[] = [];
  for (const cand of ordered) {
    const group = resolveContrastGroupId(cand);
    if (group && group !== targetContrastGroupId) {
      competing.push(cand);
    } else {
      sameOrUntagged.push(cand);
    }
  }
  return [...competing, ...sameOrUntagged];
}

export interface InterleavedSlot<T extends ContrastGroupCandidate> {
  item: T;
  isCompeting: boolean;
  contrastGroupId?: string;
}

export interface InterleavedStagePlan<T extends ContrastGroupCandidate> {
  slots: Array<InterleavedSlot<T>>;
  contrastInterleaving: ContrastInterleavingDTO;
  competingCount: number;
  competingShare: number;
}

/**
 * Round-robins primary and competing slots so consecutive items switch contrast
 * groups instead of forming monotone blocks.
 */
function weaveSlotsByContrastGroup<T extends ContrastGroupCandidate>(
  primarySlots: Array<InterleavedSlot<T>>,
  competingSlots: Array<InterleavedSlot<T>>
): Array<InterleavedSlot<T>> {
  const queues = new Map<string, Array<InterleavedSlot<T>>>();
  const groupOrder: string[] = [];

  const pushToGroup = (slot: InterleavedSlot<T>) => {
    const key = slot.contrastGroupId ?? "__primary_default__";
    let q = queues.get(key);
    if (!q) {
      q = [];
      queues.set(key, q);
      groupOrder.push(key);
    }
    q.push(slot);
  };

  for (const s of primarySlots) pushToGroup(s);
  for (const s of competingSlots) pushToGroup(s);

  const out: Array<InterleavedSlot<T>> = [];
  const total = primarySlots.length + competingSlots.length;
  let lastGroup: string | null = null;

  while (out.length < total) {
    // Prefer the remaining group with the most items that differs from lastGroup
    let bestKey: string | null = null;
    let bestLen = -1;

    for (const key of groupOrder) {
      const q = queues.get(key);
      if (!q || q.length === 0) continue;
      if (key === lastGroup) continue;
      if (q.length > bestLen) {
        bestLen = q.length;
        bestKey = key;
      }
    }

    if (!bestKey) {
      for (const key of groupOrder) {
        const q = queues.get(key);
        if (q && q.length > 0) {
          bestKey = key;
          break;
        }
      }
    }

    if (!bestKey) break;
    const picked = queues.get(bestKey)!.shift()!;
    out.push(picked);
    lastGroup = bestKey;
  }

  return out;
}

/**
 * Builds an interleaved exercise item plan for Stage 3 (`Spiral`) and Stage 5 (`Produce`).
 *
 * Guarantees:
 * - Stage 2 (`Build`) and all other stages remain blocked (`active: false`).
 * - Competing items are drawn strictly from `seenPriorItems` (caller passes already-seen lexemes only).
 * - When >= 2 distinct contrast groups are available across seen items, draws >= 40%
 *   (`minCompetingRatio`) from competing contrast groups (capped by available competing seen items).
 * - Falls back gracefully (`active: false, groups: []`) when fewer than 2 contrast groups are seen.
 */
export function buildInterleavedStagePlan<T extends ContrastGroupCandidate>(params: {
  stageNumber: number;
  primaryItems: T[];
  seenPriorItems: T[];
  totalTarget?: number;
  minCompetingRatio?: number;
  preserveAllPrimary?: boolean;
}): InterleavedStagePlan<T> {
  const {
    stageNumber,
    primaryItems,
    seenPriorItems,
    totalTarget,
    minCompetingRatio = 0.4,
    preserveAllPrimary = stageNumber === 5,
  } = params;

  const blocked = (): InterleavedStagePlan<T> => ({
    slots: primaryItems.map((item) => ({
      item,
      isCompeting: false,
      contrastGroupId: resolveContrastGroupId(item),
    })),
    contrastInterleaving: { active: false, groups: [] },
    competingCount: 0,
    competingShare: 0,
  });

  if (!isInterleavingEnabledForStage(stageNumber) || primaryItems.length === 0) {
    return blocked();
  }

  const primaryIds = new Set(primaryItems.map((it) => it.id));
  const primaryGroupCounts = new Map<string, number>();
  for (const item of primaryItems) {
    const g = resolveContrastGroupId(item);
    if (g) primaryGroupCounts.set(g, (primaryGroupCounts.get(g) ?? 0) + 1);
  }

  // Dedupe seenPriorItems and exclude items already in primaryItems
  const uniquePrior: Array<{ item: T; group: string }> = [];
  const seenIds = new Set<string>(primaryIds);
  const allSeenGroups = new Set<string>(primaryGroupCounts.keys());

  for (const item of seenPriorItems) {
    if (seenIds.has(item.id)) continue;
    const g = resolveContrastGroupId(item);
    if (!g) continue;
    seenIds.add(item.id);
    allSeenGroups.add(g);
    uniquePrior.push({ item, group: g });
  }

  // Graceful fallback when fewer than 2 distinct contrast groups have been seen
  if (allSeenGroups.size < 2 || uniquePrior.length === 0) {
    return blocked();
  }

  // Identify dominant primary group so competing selection strongly favors non-primary groups
  let dominantPrimaryGroup: string | undefined;
  let dominantCount = 0;
  for (const [g, count] of primaryGroupCounts.entries()) {
    if (count > dominantCount) {
      dominantCount = count;
      dominantPrimaryGroup = g;
    }
  }

  const strictlyCompeting = uniquePrior.filter((entry) => !primaryGroupCounts.has(entry.group));
  const fallbackCompeting = dominantPrimaryGroup
    ? uniquePrior.filter((entry) => entry.group !== dominantPrimaryGroup)
    : uniquePrior;
  const competingPool = strictlyCompeting.length > 0 ? strictlyCompeting : fallbackCompeting;

  if (competingPool.length === 0) {
    return blocked();
  }

  let selectedPrimary: T[];
  let targetCompetingCount: number;

  if (preserveAllPrimary) {
    // Stage 5 (Produce): keep all current skill items and add enough competing seen items
    // so competing/(primary + competing) >= minCompetingRatio when available.
    selectedPrimary = primaryItems;
    targetCompetingCount = Math.min(
      competingPool.length,
      Math.max(1, Math.ceil((selectedPrimary.length * minCompetingRatio) / (1 - minCompetingRatio)))
    );
  } else {
    // Stage 3 (Spiral): fit inside totalTarget while guaranteeing >= 40% competing share when available.
    const desiredTotal = Math.max(primaryItems.length > 0 ? 2 : 0, totalTarget ?? primaryItems.length);
    const desiredCompeting = Math.max(1, Math.ceil(desiredTotal * minCompetingRatio));
    targetCompetingCount = Math.min(competingPool.length, desiredCompeting);
    const primaryBudget = Math.max(1, desiredTotal - targetCompetingCount);
    selectedPrimary = primaryItems.slice(0, primaryBudget);
    // If primaryItems was shorter than primaryBudget, top up competing share if available
    const actualTotal = selectedPrimary.length + targetCompetingCount;
    const neededForRatio = Math.ceil((selectedPrimary.length * minCompetingRatio) / (1 - minCompetingRatio));
    if (actualTotal > 0 && targetCompetingCount / actualTotal < minCompetingRatio) {
      targetCompetingCount = Math.min(competingPool.length, Math.max(targetCompetingCount, neededForRatio));
    }
  }

  // Round-robin pick across competing contrast groups to maximize distinct group diversity
  const byGroup = new Map<string, Array<{ item: T; group: string }>>();
  const groupKeys: string[] = [];
  for (const entry of competingPool) {
    let bucket = byGroup.get(entry.group);
    if (!bucket) {
      bucket = [];
      byGroup.set(entry.group, bucket);
      groupKeys.push(entry.group);
    }
    bucket.push(entry);
  }

  const selectedCompeting: Array<{ item: T; group: string }> = [];
  let cursor = 0;
  while (selectedCompeting.length < targetCompetingCount) {
    let added = false;
    for (let i = 0; i < groupKeys.length && selectedCompeting.length < targetCompetingCount; i += 1) {
      const key = groupKeys[(cursor + i) % groupKeys.length]!;
      const bucket = byGroup.get(key)!;
      const next = bucket.shift();
      if (next) {
        selectedCompeting.push(next);
        added = true;
      }
    }
    if (!added) break;
    cursor = (cursor + 1) % groupKeys.length;
  }

  if (selectedCompeting.length === 0) {
    return blocked();
  }

  const primarySlots: Array<InterleavedSlot<T>> = selectedPrimary.map((item) => ({
    item,
    isCompeting: false,
    contrastGroupId: resolveContrastGroupId(item),
  }));
  const competingSlots: Array<InterleavedSlot<T>> = selectedCompeting.map(({ item, group }) => ({
    item,
    isCompeting: true,
    contrastGroupId: group,
  }));

  const slots = weaveSlotsByContrastGroup(primarySlots, competingSlots);
  const activeGroups = Array.from(
    new Set(
      slots
        .map((s) => s.contrastGroupId)
        .filter((g): g is string => Boolean(g))
    )
  ).sort();

  const competingCount = competingSlots.length;
  const isActive = activeGroups.length >= 2 && competingCount > 0;

  return {
    slots,
    contrastInterleaving: {
      active: isActive,
      groups: isActive ? activeGroups : [],
    },
    competingCount,
    competingShare: slots.length > 0 ? competingCount / slots.length : 0,
  };
}
