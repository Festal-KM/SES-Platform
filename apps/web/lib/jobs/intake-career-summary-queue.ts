// ✅ 2026-12-03: 登録前の経歴から経歴サマリを作るジョブ（`intake.career-summary`）のキュー。
import type { IntakeParseJobQueue } from '@ses/connectors';
let queue: IntakeParseJobQueue | null = null;
export function configureIntakeCareerSummaryQueue(value: IntakeParseJobQueue): void { queue = value; }
export function requireIntakeCareerSummaryQueue(): IntakeParseJobQueue {
  if (!queue) throw new Error('経歴サマリの AI キューが利用できません');
  return queue;
}
