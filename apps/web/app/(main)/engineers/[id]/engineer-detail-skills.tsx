'use client';
// apps/web/app/(main)/engineers/[id]/engineer-detail-skills.tsx
// ✅ 2026-12-04（docs/04 §S-006 改訂 51）: 編集単位「スキル」（基本情報タブのスキルカード）。
//
// 閲覧: 辞書のカテゴリごとのタグ（「Java 5年」。1 年未満は名前だけ）。辞書外は最後の群。
// 編集: カード右上の「編集」→ ①辞書から選ぶ（共通の複数選択 = サジェスト検索。`_components/multi-select.tsx`）
//       ②選んだスキルごとの経験年数 / 外す ③辞書に無いスキルを名前と年数で足す。
// 🔴 保存は #16 の置き換え（`skills` / `freeSkills` を送った集合が保存後のすべて）。レベルは既存の値を保つ
//    （この画面ではレベルを出していない。`S-007` で直せる）。辞書に無い名前は API 側で新語候補として起票される。
import { useEffect, useMemo, useState } from 'react';
import { floorExperienceYears } from '@ses/domain';
import { t } from '@ses/i18n';
import { Badge, Button, Icon, IconButton, Input } from '@ses/ui';
import { engineerSkillGroups } from '../../../../lib/engineers/detail-profile';
import type { EngineerFreeSkill } from '../../../../lib/engineers/free-skills';
import type { EngineerSkillView } from '../../../../lib/engineers/service';
import { MultiSelect, skillMultiSelectMessages } from '../../../_components/multi-select';
import { EditActions, EditError, useEngineerEdit, useReportDirty } from './engineer-detail-edit';
import { skillsPayload } from '../../../../lib/engineers/detail-edit-payload';
import { SectionCard } from './section-card';

export type SkillDictionaryEntry = { readonly id: string; readonly name: string; readonly category: string };

type DraftSkill = { readonly skillId: string; readonly name: string; readonly years: string; readonly level: number | null };
type DraftFree = { readonly label: string; readonly years: string };

const FORM_ID = 'engineer-detail-skills-form';
const normalize = (label: string): string => label.normalize('NFKC').trim().toLowerCase();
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
      skills: skills.map((skill): DraftSkill => ({ skillId: skill.skillId, name: skill.name, years: yearsText(skill.yearsOfExperience), level: skill.level })),
      free: freeSkills.map((skill): DraftFree => ({ label: skill.label, years: yearsText(skill.yearsOfExperience) })),
    }),
    [skills, freeSkills],
  );
  const [draftSkills, setDraftSkills] = useState<readonly DraftSkill[]>(base.skills);
  const [draftFree, setDraftFree] = useState<readonly DraftFree[]>(base.free);
  const [freeLabel, setFreeLabel] = useState('');
  const [freeYears, setFreeYears] = useState('');
  const [freeError, setFreeError] = useState('');
  useEffect(() => {
    if (!editing) return;
    setDraftSkills(base.skills);
    setDraftFree(base.free);
    setFreeLabel('');
    setFreeYears('');
    setFreeError('');
  }, [editing, base]);

  const serialize = (list: readonly DraftSkill[], free: readonly DraftFree[]): string =>
    JSON.stringify([list.map((row) => [row.skillId, yearsValue(row.years)]), free.map((row) => [row.label, yearsValue(row.years)])]);
  const dirty = editing && serialize(draftSkills, draftFree) !== serialize(base.skills, base.free);
  useReportDirty('skills', dirty);

  const options = useMemo(() => dictionary.map((entry) => ({ value: entry.id, label: entry.name })), [dictionary]);
  const groups = engineerSkillGroups(skills, freeSkills);

  function select(ids: readonly string[]): void {
    setDraftSkills((current) => {
      const kept = current.filter((row) => ids.includes(row.skillId));
      const added = ids
        .filter((id) => !current.some((row) => row.skillId === id))
        .map((id): DraftSkill => ({ skillId: id, name: dictionary.find((entry) => entry.id === id)?.name ?? id, years: '', level: null }));
      return [...kept, ...added];
    });
  }

  function addFree(): void {
    const label = freeLabel.trim();
    if (label === '') return;
    if (dictionary.some((entry) => normalize(entry.name) === normalize(label))) {
      setFreeError(t('engineers.detail.skills.edit.freeInDictionary'));
      return;
    }
    if (draftFree.some((row) => normalize(row.label) === normalize(label))) {
      setFreeError(t('engineers.detail.skills.edit.freeDuplicate'));
      return;
    }
    setDraftFree((current) => [...current, { label, years: freeYears }]);
    setFreeLabel('');
    setFreeYears('');
    setFreeError('');
  }

  function submit(): void {
    if (!dirty) {
      session.end();
      return;
    }
    void session.save(skillsPayload(draftSkills, draftFree, yearsValue));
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
          <div className="flex flex-col gap-1">
            <span className="text-cell text-fg-muted">{t('engineers.detail.skills.edit.dictionary')}</span>
            <MultiSelect
              options={options}
              values={draftSkills.map((row) => row.skillId)}
              onChange={select}
              messages={skillMultiSelectMessages(t('engineers.detail.skills.edit.dictionary'))}
              testIdPrefix="engineer-detail-skills-"
              testId="engineer-detail-skills-picker"
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-cell text-fg-muted">{t('engineers.detail.skills.edit.selected')}</span>
            {draftSkills.length === 0 && draftFree.length === 0 ? (
              <p className="m-0 text-body text-fg-muted">{t('engineers.detail.skills.edit.none')}</p>
            ) : (
              <ul className="m-0 flex list-none flex-col p-0" data-testid="engineer-detail-skills-selected">
                {draftSkills.map((row) => (
                  <SkillEditRow
                    key={row.skillId}
                    name={row.name}
                    years={row.years}
                    onYears={(years) => setDraftSkills((current) => current.map((item) => (item.skillId === row.skillId ? { ...item, years } : item)))}
                    onRemove={() => setDraftSkills((current) => current.filter((item) => item.skillId !== row.skillId))}
                  />
                ))}
                {draftFree.map((row) => (
                  <SkillEditRow
                    key={`free-${row.label}`}
                    name={row.label}
                    free
                    years={row.years}
                    onYears={(years) => setDraftFree((current) => current.map((item) => (item.label === row.label ? { ...item, years } : item)))}
                    onRemove={() => setDraftFree((current) => current.filter((item) => item.label !== row.label))}
                  />
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-cell text-fg-muted">{t('engineers.detail.skills.edit.free')}</span>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                className="w-48"
                value={freeLabel}
                placeholder={t('engineers.detail.skills.edit.freePlaceholder')}
                onChange={(event) => {
                  setFreeLabel(event.currentTarget.value);
                  setFreeError('');
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    addFree();
                  }
                }}
                aria-label={t('engineers.detail.skills.edit.free')}
                data-testid="engineer-detail-skills-free-input"
              />
              <Input
                type="number"
                min={0}
                step={1}
                className="w-20"
                value={freeYears}
                onChange={(event) => setFreeYears(event.currentTarget.value)}
                aria-label={t('engineers.detail.skills.edit.years')}
                data-testid="engineer-detail-skills-free-years"
              />
              <span className="text-cell text-fg-muted">{t('engineers.detail.years.unit')}</span>
              <Button type="button" variant="secondary" size="sm" onClick={addFree} data-testid="engineer-detail-skills-free-add">
                {t('engineers.detail.skills.edit.freeAdd')}
              </Button>
            </div>
            {freeError === '' ? null : <p role="alert" className="m-0 text-xs text-danger">{freeError}</p>}
          </div>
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

function SkillEditRow({
  name,
  years,
  free = false,
  onYears,
  onRemove,
}: {
  readonly name: string;
  readonly years: string;
  readonly free?: boolean;
  readonly onYears: (years: string) => void;
  readonly onRemove: () => void;
}) {
  return (
    <li className="flex items-center gap-3 border-b border-border-row py-1.5 last:border-b-0">
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-body text-fg">
        {name}
        {free ? <Badge variant="neutral" shape="outline">{t('engineers.intake.skillFreeCategory')}</Badge> : null}
      </span>
      <Input
        type="number"
        min={0}
        step={1}
        className="w-20"
        value={years}
        onChange={(event) => onYears(event.currentTarget.value)}
        aria-label={`${name} ${t('engineers.detail.skills.edit.years')}`}
      />
      <span className="text-cell text-fg-muted">{t('engineers.detail.years.unit')}</span>
      <IconButton
        type="button"
        variant="ghost"
        icon={<Icon name="x" size="sm" />}
        aria-label={`${name}${t('engineers.detail.skills.edit.remove')}`}
        title={`${name}${t('engineers.detail.skills.edit.remove')}`}
        onClick={onRemove}
      />
    </li>
  );
}
