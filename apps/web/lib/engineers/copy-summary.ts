// 人材サマリの「コピペ用サマリ」（LINE やメールに貼る文面）。
//
// 🔴 **社外へ貼られる文面なので、個人情報と商流を載せない**（`CLAUDE.md` §3.3 の PII 層・商流層と同じ線）:
//    氏名・連絡先・所属区分（自社 / 取引先 = 商流）を参照しない。載せるのはスキル・単価・
//    稼働可能時期・在住（都道府県）・希望勤務形態だけである（案件のコピペ用サマリが社内単価・エンド企業名・
//    備考・担当者を外しているのと同じ考え方）。
// 🔴 **一覧の取得値だけで組む**（エンジニア詳細を読まない = 閲覧の監査を増やさない）。
// 🔴 スキルシートは提案（ゲート経由）で送る。この文面をその代わりにしない。
import { t } from '@ses/i18n';
import type { EngineerListRowView } from './list-rows';

/** 参照しない項目（テストで固定する）。 */
export const ENGINEER_COPY_SUMMARY_EXCLUDED_FIELDS = ['displayName', 'ownership', 'availability', 'updatedOn'] as const;

function line(label: string, value: string): string {
  return `${t('projects.list.panel.copy.labelOpen')}${label}${t('projects.list.panel.copy.labelClose')}${value}`;
}

export function engineerCopySummary(row: EngineerListRowView): string {
  const none = t('engineers.detail.valueNone');
  const rest = row.skillCount - row.skills.length;
  const skills = row.skills.length === 0
    ? ''
    : `${row.skills.join('、')}${rest > 0 ? ` ${t('engineers.list.panel.moreSkills').replace('{count}', String(rest))}` : ''}`;
  const value = (text: string): string => (text.trim() === none ? '' : text.trim());
  return [
    skills ? line(t('engineers.copy.skills'), skills) : '',
    value(row.unitPrice) ? line(t('engineers.copy.unitPrice'), value(row.unitPrice)) : '',
    value(row.availableFrom) ? line(t('engineers.copy.availableFrom'), value(row.availableFrom)) : '',
    // ✅ 2026-12-02: 一覧と同じく「在住」と「希望勤務形態」を分けて載せる（在住は都道府県まで）。
    value(row.residence) ? line(t('engineers.copy.residence'), value(row.residence)) : '',
    value(row.workStyle) ? line(t('engineers.copy.workStyle'), value(row.workStyle)) : '',
  ].filter(Boolean).join('\n');
}
