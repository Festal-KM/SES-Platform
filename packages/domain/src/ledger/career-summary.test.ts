import { describe, expect, it } from 'vitest';
import { decideRoleHandoff } from '../ai/approval-gate.js';
import {
  buildCareerSummaryInput,
  CAREER_SUMMARY_AI_OUTCOMES,
  careerSummaryWriteKind,
  careerSummaryFactsJson,
  careerSummaryHashSource,
  CAREER_SUMMARY_DESCRIPTION_MAX,
  CAREER_SUMMARY_MAX_CAREERS,
  decideCareerSummaryRun,
  isCareerSummaryInputEmpty,
  shouldEnqueueCareerSummaryOnSave,
} from './career-summary.js';

const career = (periodFrom: string, periodTo: string | null, role = 'PG') => ({
  periodFrom, periodTo, role, description: '受発注システムの開発', technologies: 'Java, Spring',
});

describe('buildCareerSummaryInput（経歴サマリの AI 入力）', () => {
  it('🔴 経歴 4 項目とスキル名・年数だけを持つ（それ以外のキーは型にも値にも無い）', () => {
    const built = buildCareerSummaryInput({
      careers: [{ ...career('2020-04', '2022-03'), ...{ source: 'MANUAL', id: 'x' } }],
      skills: [{ name: 'Java', yearsOfExperience: 5.9, ...{ skillId: 's', level: 3 } }],
    });
    expect(Object.keys(built)).toEqual(['careers', 'skills']);
    expect(Object.keys(built.careers[0]!)).toEqual(['periodFrom', 'periodTo', 'role', 'description', 'technologies']);
    expect(built.skills).toEqual([{ name: 'Java', years: 5 }]);
    expect(careerSummaryFactsJson(built)).not.toContain('MANUAL');
    expect(careerSummaryFactsJson(built)).not.toContain('skillId');
  });

  it('並びに依存しない（同じ集合なら同じハッシュ材料）', () => {
    const a = buildCareerSummaryInput({
      careers: [career('2018-04', '2020-03'), career('2021-04', null)],
      skills: [{ name: 'AWS', yearsOfExperience: 3 }, { name: 'Java', yearsOfExperience: 5 }],
    });
    const b = buildCareerSummaryInput({
      careers: [career('2021-04', null), career('2018-04', '2020-03')],
      skills: [{ name: 'Java', yearsOfExperience: 5 }, { name: 'AWS', yearsOfExperience: 3 }],
    });
    expect(careerSummaryHashSource(a)).toBe(careerSummaryHashSource(b));
    expect(a.careers[0]!.periodFrom).toBe('2021-04');
    expect(a.skills.map((s) => s.name)).toEqual(['Java', 'AWS']);
  });

  it('行数と文字数に上限がある', () => {
    const many = Array.from({ length: CAREER_SUMMARY_MAX_CAREERS + 5 }, (_, i) => ({
      ...career(`20${String(10 + (i % 15)).padStart(2, '0')}-0${(i % 9) + 1}`, null),
      description: 'あ'.repeat(CAREER_SUMMARY_DESCRIPTION_MAX + 10),
    }));
    const built = buildCareerSummaryInput({ careers: many, skills: [] });
    expect(built.careers).toHaveLength(CAREER_SUMMARY_MAX_CAREERS);
    expect(built.careers[0]!.description).toHaveLength(CAREER_SUMMARY_DESCRIPTION_MAX);
  });

  it('経歴もスキルも無ければ空', () => {
    expect(isCareerSummaryInputEmpty(buildCareerSummaryInput({ careers: [], skills: [] }))).toBe(true);
    expect(isCareerSummaryInputEmpty(buildCareerSummaryInput({ careers: [], skills: [{ name: 'Go', yearsOfExperience: 1 }] }))).toBe(false);
  });
});

describe('decideCareerSummaryRun（冪等性）', () => {
  const base = { trigger: 'SAVE' as const, empty: false, requestedHash: 'h1', currentHash: 'h1', storedHash: null };
  it('入力が無ければ呼ばない', () => {
    expect(decideCareerSummaryRun({ ...base, empty: true })).toEqual({ kind: 'SKIP', reason: 'NO_INPUT' });
  });
  it('enqueue 後に入力が変わっていれば古い入力で生成しない', () => {
    expect(decideCareerSummaryRun({ ...base, currentHash: 'h2' })).toEqual({ kind: 'SKIP', reason: 'STALE' });
  });
  it('🔴 保存の契機で同じ入力なら 2 度呼ばない', () => {
    expect(decideCareerSummaryRun({ ...base, storedHash: 'h1' })).toEqual({ kind: 'SKIP', reason: 'UNCHANGED' });
  });
  it('利用者の明示的な依頼は同じ入力でも再生成する', () => {
    expect(decideCareerSummaryRun({ ...base, trigger: 'REQUEST', storedHash: 'h1' })).toEqual({ kind: 'RUN' });
  });
  it('初回・入力が変わった保存は生成する', () => {
    expect(decideCareerSummaryRun(base)).toEqual({ kind: 'RUN' });
    expect(decideCareerSummaryRun({ ...base, storedHash: 'h0' })).toEqual({ kind: 'RUN' });
  });
  it('保存時の enqueue 判定', () => {
    expect(shouldEnqueueCareerSummaryOnSave({ empty: true, currentHash: 'h', storedHash: null })).toBe(false);
    expect(shouldEnqueueCareerSummaryOnSave({ empty: false, currentHash: 'h', storedHash: 'h' })).toBe(false);
    expect(shouldEnqueueCareerSummaryOnSave({ empty: false, currentHash: 'h', storedHash: null })).toBe(true);
  });
});

describe('careerSummaryWriteKind（2026-12-02 レビューの決定 A）', () => {
  it('🔴 承認モードが AUTO でも下書きにする（巻き戻す画面ができるまで career_summary を AI が直接書かない）', () => {
    expect(careerSummaryWriteKind('AUTO')).toBe('DRAFT');
    expect(careerSummaryWriteKind('PER_ITEM')).toBe('DRAFT');
    expect(careerSummaryWriteKind(null)).toBe('DRAFT');
  });
  it('🔴 自動反映の帰結は値集合に無い', () => {
    expect(CAREER_SUMMARY_AI_OUTCOMES).not.toContain('AUTO_APPLIED');
  });
});

describe('decideRoleHandoff（CLAUDE.md §12.4）', () => {
  it('既定（行が無い）と PER_ITEM は人の確認待ち、AUTO だけ次へ進む', () => {
    expect(decideRoleHandoff({ role: 'proposal-drafter', mode: null })).toBe('HOLD_FOR_REVIEW');
    expect(decideRoleHandoff({ role: 'proposal-drafter', mode: 'PER_ITEM' })).toBe('HOLD_FOR_REVIEW');
    expect(decideRoleHandoff({ role: 'proposal-drafter', mode: 'AUTO' })).toBe('PROCEED');
  });
  it('🔴 gate-inspector は型として渡せない', () => {
    // @ts-expect-error CLAUDE.md §12.4: gate-inspector に承認モードは存在しない
    expect(decideRoleHandoff({ role: 'gate-inspector', mode: 'AUTO' })).toBe('PROCEED');
  });
});
