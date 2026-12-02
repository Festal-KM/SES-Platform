// カードが所有する項目だけを差分更新する。金額はAPIと同じ円、稼働率は整数％。
import { floorExperienceYears } from "@ses/domain";
export const PROJECT_CARD_FIELDS = {
  basic: ["name", "status", "category", "sourceKind"],
  // ✅ 2026-11-02: 業務概要（概要タブ）と要件（要件・技術タブ）を別のセクションに分けた。content は要件だけを持つ。
  summary: ["publicSummary"],
  content: [],
  development: ["developmentPhases", "developmentMethod", "utilizationRate"],
  working: [
    "remoteMode",
    "prefecture",
    "locationDetail",
    "startDate",
    "endDate",
    "headcount",
    "parallelOk",
  ],
  price: [
    "unitPrice",
    "internalUnitPrice",
    "settlementMinHours",
    "settlementMaxHours",
    "paymentSiteDays",
  ],
  commercial: ["distribution", "distributionLimit"],
  company: ["endClientName", "upperCompanyName", "assigneeUserId"],
  notes: ["publicMemo", "remarks", "copySummary"],
} as const;
export type ProjectCardId = keyof typeof PROJECT_CARD_FIELDS;
export type ProjectCardValues = Record<string, string | readonly string[]>;
export type CardRequirement = {
  key: string;
  kind: "MUST" | "NICE";
  skillId: string;
  freeText: string;
  requiredYears: string;
};
const numeric = new Set([
  "unitPrice",
  "internalUnitPrice",
  "settlementMinHours",
  "settlementMaxHours",
  "paymentSiteDays",
  "utilizationRate",
  "headcount",
]);
const nonnullable = new Set(["name", "status", "sourceKind", "headcount"]);
export function projectCardPatch(
  card: ProjectCardId,
  before: ProjectCardValues,
  after: ProjectCardValues,
  oldRequirements: readonly CardRequirement[],
  requirements: readonly CardRequirement[],
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const key of PROJECT_CARD_FIELDS[card]) {
    const value = after[key] ?? "";
    if (JSON.stringify(before[key] ?? "") === JSON.stringify(value)) continue;
    if (key === "developmentPhases") {
      patch[key] = value;
      continue;
    }
    if (typeof value !== "string") throw new Error(key);
    const text = value.trim();
    if (nonnullable.has(key) && !text) throw new Error(key);
    if (numeric.has(key)) {
      const number = text === "" ? null : Number(text);
      if (number !== null && (!Number.isSafeInteger(number) || number < 0))
        throw new Error(key);
      if (key === "headcount" && (number === null || number < 1))
        throw new Error(key);
      if (
        key === "utilizationRate" &&
        number !== null &&
        (number < 1 || number > 100)
      )
        throw new Error(key);
      if (key === "unitPrice") {
        patch.unitPriceMin = number;
        patch.unitPriceMax = number;
      } else patch[key] = number;
    } else if (key === "parallelOk")
      patch[key] = text === "" ? null : text === "1";
    else patch[key] = text === "" ? null : text;
  }
  if (
    card === "content" &&
    JSON.stringify(oldRequirements) !== JSON.stringify(requirements)
  ) {
    if (requirements.length > 100) throw new Error("requirements");
    patch.requirements = requirements.map((row) => {
      const years =
        row.requiredYears.trim() === ""
          ? null
          : floorExperienceYears(Number(row.requiredYears)); // ✅ 2026-12-02: 1 年単位・切り捨て
      if (
        (!row.skillId && !row.freeText.trim()) ||
        (years !== null && (!Number.isFinite(years) || years < 0 || years > 99))
      )
        throw new Error("requirements");
      return {
        kind: row.kind,
        skillId: row.skillId || null,
        freeText: row.freeText.trim() || null,
        requiredYears: years,
      };
    });
  }
  const start = String(after.startDate ?? "");
  const end = String(after.endDate ?? "");
  if (card === "working" && start && end && end < start)
    throw new Error("endDate");
  if (
    card === "price" &&
    after.settlementMinHours &&
    after.settlementMaxHours &&
    Number(after.settlementMinHours) > Number(after.settlementMaxHours)
  )
    throw new Error("settlementMaxHours");
  return patch;
}

/** 検索と同じ整数％の境界。区分を別の列には保存しない。 */
export function projectUtilizationBand(value: string): string {
  if (value.trim() === '') return '';
  const rate = Number(value);
  if (!Number.isInteger(rate) || rate < 1 || rate > 100) return '';
  return rate === 100 ? 'FULL' : rate >= 50 ? 'HALF_TO_FULL' : 'UNDER_HALF';
}
