'use client';
// apps/web/app/(main)/engineers/[id]/engineer-detail-skills.tsx
// ✅ 2026-12-04（docs/04 §S-006 改訂 51）: 編集単位「スキル」（基本情報タブのスキルカード）。
//
// 閲覧: 辞書のカテゴリごとのタグ（「Java 5年」。1 年未満は名前だけ）。辞書外は最後の群。
// 編集: カード右上の「編集」→ ✅ 2026-12-04（改訂 52）: **人材登録と同じ部品**（`_form/skill-picker.tsx`。
//       カテゴリ → スキル〔「その他」は自由入力〕→ 経験年数 → 追加、下の表で年数を直す・外す）。
// 🔴 保存は #16 の置き換え（`skills` / `freeSkills` を送った集合が保存後のすべて）。レベルは既存の値を保つ
//    （この画面ではレベルを出していない。`S-007` で直せる）。辞書に無い名前は API 側で新語候補として起票される。
import { useEffect, useMemo, useState } from 'react';
import { floorExperienceYears } from '@ses/domain';
import { t } from '@ses/i18n';
import { Badge } from '@ses/ui';
import { engineerSkillGroups } from '../../../../lib/engineers/detail-profile';
import { skillsPayload } from '../../../../lib/engineers/detail-edit-payload';
import type { EngineerFreeSkill } from '../../../../lib/engineers/free-skills';
import type { EngineerSkillView } from '../../../../lib/engineers/service';
import { SkillPicker, type SkillPickerFreeSkill, type SkillPickerSkill } from '../_form/skill-picker';
import { EditActions, EditError, useEngineerEdit, useReportDirty } from './engineer-detail-edit';
import { SectionCard } from './section-card';

export type SkillDictionaryEntry = { readonly id: string; readonly name: string; readonly category: string };

type DraftSkill = SkillPickerSkill & { readonly level: number | null };

const FORM_ID = 'engineer-detail-skills-form';
const yearsText = (value: number): string => String(floorExperienceYears(value));
const yearsValue = (value: string): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? floorExperienceYears(parsed) : 0;
};

export function EngineerSkillsCard({
  skills,
  freeSkills,
  dictionary,
}: {
  readonly skills: readonly EngineerSkillView[];
  readonly freeSkills: readonly EngineerFreeSkill[];
  readonly dictionary: readonly SkillDictionaryEntry[];
}) {
  const session = useEngineerEdit();
  const editing = session.active === 'skills';
  const base = useMemo(
    () => ({
      skills: skills.map((skill): DraftSkill => ({ skillId: skill.skillId, name: skill.name, yearsOfExperience: yearsText(skill.yearsOfExperience), level: skill.level })),
      free: freeSkills.map((skill): SkillPickerFreeSkill => ({ label: skill.label, yearsOfExperience: yearsText(skill.yearsOfExperience) })),
    }),
    [skills, freeSkills],
  );
  const [draftSkills, setDraftSkills] = useState<readonly DraftSkill[]>(base.skills);
  const [draftFree, setDraftFree] = useState<readonly SkillPickerFreeSkill[]>(base.free);
  useEffect(() => {
    if (!editing) return;
    setDraftSkills(base.skills);
    setDraftFree(base.free);
  }, [editing, base]);

  const serialize = (list: readonly DraftSkill[], free: readonly SkillPickerFreeSkill[]): string =>
    JSON.stringify([list.map((row) => [row.skillId, yearsValue(row.yearsOfExperience)]), free.map((row) => [row.label, yearsValue(row.yearsOfExperience)])]);
  const dirty = editing && serialize(draftSkills, draftFree) !== serialize(base.skills, base.free);
  useReportDirty('skills', dirty);
  const groups = engineerSkillGroups(skills, freeSkills);

  function submit(): void {
    if (!dirty) {
      session.end();
      return;
    }
    void session.save(
      skillsPayload(
        draftSkills.map((row) => ({ skillId: row.skillId, years: row.yearsOfExperience, level: row.level })),
        draftFree.map((row) => ({ label: row.label, years: row.yearsOfExperience })),
        yearsValue,
      ),
    );
  }

  return (
    <SectionCard
      title={t('engineers.detail.section.skills')}
      section="skills"
      editing={editing}
      action={<EditActions unit="skills" formId={FORM_ID} testIdPrefix="engineer-detail-skills" />}
    >
      {editing ? (
        <form
          id={FORM_ID}
          method="post"
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <EditError unit="skills" />
          <SkillPicker
            dictionary={dictionary}
            skills={draftSkills}
            freeSkills={draftFree}
            makeSkill={(entry, years) => ({ skillId: entry.id, name: entry.name, yearsOfExperience: years, level: null })}
            onChange={(next) => {
              setDraftSkills(next.skills);
              setDraftFree(next.freeSkills);
            }}
            disabled={session.saving}
          />
        </form>
      ) : groups.length === 0 ? (
        <p className="m-0 text-body text-fg-muted" data-testid="engineer-detail-skill-empty">
          {t('engineers.skills.empty')}
        </p>
      ) : (
        <dl className="m-0 flex flex-col gap-2" data-testid="engineer-detail-skill-table">
          {groups.map((group) => (
            <div key={group.key} className="flex gap-3">
              <dt className="w-28 shrink-0 pt-1 text-cell text-fg-muted">{group.label}</dt>
              <dd className="m-0 flex min-w-0 flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <Badge key={item.name} variant="neutral" data-testid={group.free ? 'engineer-detail-free-skill-row' : undefined}>
                    {item.name}
                    {item.years === null ? null : <span className="ml-1 text-fg-muted">{item.years}</span>}
                  </Badge>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </SectionCard>
  );
}
