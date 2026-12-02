// ✅ 2026-12-02: `engineer.career-summary`（経歴サマリの AI 下書き）の enqueue 先。起動時 DI（`lib/db/bootstrap.ts`）で 1 回だけ登録する。
import type { EngineerCareerSummaryJobQueue } from '@ses/connectors';

export type { EngineerCareerSummaryJobQueue };

export class EngineerCareerSummaryQueueUnavailableError extends Error {
  constructor() {
    super('engineer.career-summary キューが登録されていません（起動時 DI の失敗）。');
    this.name = 'EngineerCareerSummaryQueueUnavailableError';
  }
}

let queue: EngineerCareerSummaryJobQueue | null = null;

export function configureEngineerCareerSummaryQueue(implementation: EngineerCareerSummaryJobQueue): void {
  queue = implementation;
}

export function resetEngineerCareerSummaryQueue(): void {
  queue = null;
}

export function requireEngineerCareerSummaryQueue(): EngineerCareerSummaryJobQueue {
  if (queue === null) throw new EngineerCareerSummaryQueueUnavailableError();
  return queue;
}

/** 未登録なら `null`（保存の経路は下書きの生成が積めなくても保存自体を失敗させない）。 */
export function optionalEngineerCareerSummaryQueue(): EngineerCareerSummaryJobQueue | null {
  return queue;
}
