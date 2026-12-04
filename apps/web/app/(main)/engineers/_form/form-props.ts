// apps/web/app/(main)/engineers/_form/form-props.ts
// `S-007` の 2 つの入口（新規 `/engineers/new` / 編集 `/engineers/{id}/edit`）が共有する
// props の組み立て。T-05-01。
//
// 🔴 サーバ側でのみ読み込まれる（`'use client'` の `engineer-form.tsx` はこのファイルを
//    import しない）。`@ses/db` の値（`ENGINEER_AVAILABILITIES` 等）を使うため、
//    クライアントバンドルへ入る経路を作らない（`tests/static/client-db-boundary.test.ts`）。
// 🔴 文言は `packages/i18n` の 1 か所から引く（`CLAUDE.md` §3.5）。2 ページに書き写さない
//    —— 書き写すと、新規と編集で文言がずれる。
import { ENGINEER_AVAILABILITIES, REMOTE_MODES } from '@ses/db';
import { PREFECTURE_CODES, floorExperienceYears } from '@ses/domain';
import { t } from '@ses/i18n';
import {
  ENGINEER_AVAILABILITY_MESSAGE_KEYS,
  ENGINEER_SKILL_LEVELS,
  ENGINEER_SKILL_LEVEL_MESSAGE_KEYS,
  engineerWorkStyleLabel,
} from '../../../../lib/engineers/labels';
// 🔴 T-06-01: 都道府県の写像は機能に属さない共通語彙として `lib/format/prefectures.ts` にある。
import { PREFECTURE_MESSAGE_KEYS } from '../../../../lib/format/prefectures';
import type { EngineerEditView } from '../../../../lib/engineers/service';
import { toEngineerFormCareer } from './career-values';
import type {
  EngineerFormMessages,
  EngineerFormValues,
  SelectOption,
} from './engineer-form';

/**
 * 保存後・キャンセル時の戻り先。
 * 🔴 T-05-09: `S-005`（一覧）が実装されたので、暫定のホーム（`/`）から差し替えた
 *    （docs/04 §S-007 関連画面「← `S-005`」）。**404 境界（`[id]/not-found.tsx` /
 *    `[id]/edit/not-found.tsx`）も同じ定数を見る**ので、戻り先が 3 箇所でずれない。
 */
export const ENGINEER_FORM_CANCEL_HREF = '/engineers';

export const availabilityOptions: readonly SelectOption[] = ENGINEER_AVAILABILITIES.map(
  (value) => ({ value, label: t(ENGINEER_AVAILABILITY_MESSAGE_KEYS[value]) }),
);

/**
 * ✅ 2026-12-02（宮田の指示）: 希望勤務形態は「常駐可 ＞ 週○回まで出社可能 ＞ フルリモート」の順。
 * 値は `remote_mode` のまま（日数は別の欄）。
 */
export const remoteModeOptions: readonly SelectOption[] = (['ONSITE_ONLY', 'PARTIAL_REMOTE', 'FULL_REMOTE'] as const satisfies readonly (typeof REMOTE_MODES)[number][]).map((value) => ({
  value,
  // ✅ 2026-12-02（宮田の指示）: 選択肢は「週○回まで出社可能」（回数は隣の欄で入れる）。
  label: value === 'PARTIAL_REMOTE' ? t('engineers.searchPanel.partialRemote') : (engineerWorkStyleLabel(value, null) ?? value),
}));

export const prefectureOptions: readonly SelectOption[] = PREFECTURE_CODES.map((value) => ({
  value,
  label: t(PREFECTURE_MESSAGE_KEYS[value]),
}));

export const skillLevelOptions: readonly SelectOption[] = ENGINEER_SKILL_LEVELS.map((value) => ({
  value: String(value),
  label: t(ENGINEER_SKILL_LEVEL_MESSAGE_KEYS[value]),
}));

/** 新規登録の初期値（`docs/04` §S-007「新規は空フォーム（既定値入り）」）。 */
export const EMPTY_ENGINEER_FORM_VALUES: EngineerFormValues = {
  displayName: '',
  // 🔴 DB の既定（`engineers.availability` の `@default("WORKING")`）と一致させる。
  availability: 'WORKING',
  availableFrom: '',
  utilizationRate: '',
  residencePrefecture: '',
  nearestStation: '',
  employmentType: '',
  affiliationKind: 'OWN',
  affiliationLabel: '',
  commercialTier: '',
  desiredUnitPrice: '',
  unitPrice: '',
  prefecture: '',
  remoteMode: '',
  officeDaysPerWeek: '',
  preferenceNote: '',
  publicMemo: '',
  internalMemo: '',
  careerSummary: '',
  initials: '',
  gender: '',
  contactEmail: '',
  contactPhone: '',
  skills: [],
  newSkillLabels: [],
  // 🔴 T-09-12: 新規は 0 行で開き、空行を初期表示しない（docs/04 §S-007「空 / ローディング / エラー」）。
  careers: [],
};

/** 編集の初期値（`null` は空文字にする。フォームは文字列だけを扱う）。 */
export function toEngineerFormValues(view: EngineerEditView): EngineerFormValues {
  return {
    displayName: view.displayName,
    availability: view.availability,
    availableFrom: view.availableFrom ?? '',
    utilizationRate: view.utilizationRate == null ? '' : String(view.utilizationRate),
    residencePrefecture: view.residencePrefecture ?? '',
    nearestStation: view.nearestStation ?? '',
    employmentType: view.employmentType ?? '',
    // ✅ 2026-12-04: ホスト × 自社人材のときだけ値が来る（取引先の画面では入力欄も出さない）。
    affiliationKind: view.affiliationKind ?? 'OWN',
    affiliationLabel: view.affiliationLabel ?? '',
    commercialTier: view.commercialTier == null ? '' : String(view.commercialTier),
    desiredUnitPrice: view.desiredUnitPrice == null ? '' : String(view.desiredUnitPrice),
    // ✅ 2026-12-02: 単価は 1 つの値（既存のレンジは上限、無ければ下限）。
    unitPrice: String(view.unitPriceMax ?? view.unitPriceMin ?? ''),
    prefecture: view.prefecture ?? '',
    remoteMode: view.remoteMode ?? '',
    officeDaysPerWeek: view.officeDaysPerWeek == null ? '' : String(view.officeDaysPerWeek),
    preferenceNote: view.preferenceNote ?? '',
    publicMemo: view.publicMemo ?? '',
    internalMemo: view.internalMemo ?? '',
    careerSummary: view.careerSummary ?? '',
    initials: view.initials ?? '',
    gender: view.gender ?? '',
    contactEmail: view.contactEmail ?? '',
    contactPhone: view.contactPhone ?? '',
    skills: view.skills.map((skill) => ({
      skillId: skill.skillId,
      name: skill.name,
      yearsOfExperience: String(floorExperienceYears(skill.yearsOfExperience)),
      level: skill.level === null ? '' : String(skill.level),
    })),
    // 🔴 起票済みの新語候補はここに載せない（採否は `S-009` の仕事であり、
    //    編集画面で再送すると同じ表記を何度も起票しようとすることになる）。
    newSkillLabels: [],
    // 🔴 T-09-12: 台帳の現在値を**応答の配列順のまま**（サーバ側で確定済み）。既存行は `id` を持つ。
    careers: view.careers.map(toEngineerFormCareer),
  };
}

/**
 * 🔴 所属区分の表示（`F-008 AC-2`）。実体は `lib/engineers/labels.ts` にある
 *    （T-05-02 で `S-006` と共有した。2 画面で文言がずれない形にするため）。
 */
export { engineerOwnershipLabel as ownershipLabel } from '../../../../lib/engineers/labels';

export function engineerFormMessages(ownershipValue: string): EngineerFormMessages {
  return {
    sectionBasic: t('engineers.section.basic'),
    sectionSkills: t('engineers.section.skills'),
    sectionCareers: t('engineers.section.careers'),
    sectionAvailability: t('engineers.section.availability'),
    sectionConditions: t('engineers.section.conditions'),
    sectionContact: t('engineers.section.contact'),

    displayNameLabel: t('engineers.displayName.label'),
    ownershipLabel: t('engineers.ownership.label'),
    ownershipValue,
    ownershipReadOnlyNote: t('engineers.ownership.readOnlyNote'),
    collectionScope: t('engineers.collectionScope'),

    skillSearchLabel: t('engineers.skills.search.label'),
    skillAdd: t('engineers.skills.add'),
    skillColumnSkill: t('engineers.skills.column.skill'),
    skillColumnYears: t('engineers.skills.column.years'),
    skillColumnLevel: t('engineers.skills.column.level'),
    skillColumnActions: t('engineers.skills.column.actions'),
    skillRemove: t('engineers.skills.remove'),
    skillEmpty: t('engineers.skills.empty'),
    skillDuplicate: t('engineers.skills.duplicate'),
    skillLevelUnset: t('engineers.skills.level.unset'),
    newAliasLabel: t('engineers.skills.newAlias.label'),
    newAliasAdd: t('engineers.skills.newAlias.add'),
    newAliasNote: t('engineers.skills.newAlias.note'),
    newAliasEmpty: t('engineers.skills.newAlias.empty'),
    newAliasDictionaryLink: t('engineers.skills.newAlias.dictionaryLink'),

    careerOrderNote: t('engineers.careers.orderNote'),
    careerColumnPeriod: t('engineers.careers.column.period'),
    careerColumnRole: t('engineers.careers.column.role'),
    careerColumnDescription: t('engineers.careers.column.description'),
    careerColumnTechnologies: t('engineers.careers.column.technologies'),
    careerColumnActions: t('engineers.careers.column.actions'),
    careerPeriodFromLabel: t('engineers.careers.periodFrom.label'),
    careerPeriodToLabel: t('engineers.careers.periodTo.label'),
    careerOngoingToggle: t('engineers.careers.ongoing.toggle'),
    careerAdd: t('engineers.careers.add'),
    careerRemove: t('engineers.careers.remove'),
    careerRestore: t('engineers.careers.restore'),
    careerRemovedNote: t('engineers.careers.removedNote'),
    careerEmpty: t('engineers.careers.empty'),
    careerErrorPeriodFrom: t('engineers.careers.error.periodFrom'),
    careerErrorPeriodTo: t('engineers.careers.error.periodTo'),
    careerErrorPeriodOrder: t('engineers.careers.error.periodOrder'),
    careerErrorRole: t('engineers.careers.error.role'),
    careerErrorDescription: t('engineers.careers.error.description'),

    availabilityLabel: t('engineers.availability.label'),
    availableFromLabel: t('engineers.availableFrom.label'),

    unitPriceLabel: t('engineers.unitPrice.label'),
    unitPriceMin: t('engineers.unitPrice.min'),
    unitPriceMax: t('engineers.unitPrice.max'),
    unitPriceUnit: t('engineers.unitPrice.unit'),
    prefectureLabel: t('engineers.prefecture.label'),
    remoteModeLabel: t('engineers.remoteMode.label'),
    preferenceNoteLabel: t('engineers.preferenceNote.label'),
    valueUnset: t('engineers.value.unset'),

    contactEmailLabel: t('engineers.contact.email.label'),
    contactPhoneLabel: t('engineers.contact.phone.label'),
    contactMinimumNote: t('engineers.contact.minimumNote'),

    save: t('engineers.save'),
    saving: t('engineers.saving'),
    saved: t('engineers.saved'),
    saveError: t('engineers.error.save'),
    cancel: t('engineers.cancel'),
    leaveConfirm: t('engineers.leaveConfirm'),

    // --- 2026-10-05: 枠（縦ステッパー / 登録のポイント / 書類 / 確認）-----------------
    stepsTitle: t('engineers.form.steps.title'),
    stepLabelDocuments: t('engineers.form.step.documents'),
    stepLabelProfile: t('engineers.form.step.profile'),
    stepLabelConditions: t('engineers.form.step.conditions'),
    stepLabelReview: t('engineers.form.step.review'),
    stepNoteDocumentsCreate: t('engineers.form.step.note.documents.create'),
    stepNoteDocumentsEdit: t('engineers.form.step.note.documents.edit'),
    stepNoteProfile: t('engineers.form.step.note.profile'),
    stepNoteConditions: t('engineers.form.step.note.conditions'),
    stepNoteReview: t('engineers.form.step.note.review'),
    stepStateDone: t('engineers.form.step.state.done'),
    stepStateCurrent: t('engineers.form.step.state.current'),
    stepStateTodo: t('engineers.form.step.state.todo'),
    stepStateOptional: t('engineers.form.step.state.optional'),
    pointsTitle: t('engineers.form.points.title'),
    points: [
      t('engineers.form.points.line1'),
      t('engineers.form.points.line2'),
      t('engineers.form.points.line3'),
      t('engineers.form.points.line4'),
    ],

    documentsTitle: t('engineers.form.documents.title'),
    documentsDropHint: t('engineers.form.documents.dropHint'),
    documentsAcceptedTitle: t('engineers.form.documents.acceptedTitle'),
    documentsVersionPrefix: t('engineers.form.documents.versionPrefix'),
    documentsManageLink: t('engineers.form.documents.manageLink'),
    // 🔴 対応形式・画像の注記・検査の注記・取り込みの結果・失敗の文言は **`S-008` と同じキー**
    //    から引く（同じことを 2 通りの語で言わない。`CLAUDE.md` §3.5）。
    uploadFormats: t('skillSheets.upload.formats'),
    uploadImageNotice: t('skillSheets.upload.imageNotice'),
    uploadScanNotice: t('skillSheets.upload.scanNotice'),
    uploadFileLabel: t('skillSheets.upload.fileLabel'),
    uploadSubmit: t('skillSheets.upload.submit'),
    uploadSubmitting: t('skillSheets.upload.submitting'),
    uploadDone: t('skillSheets.upload.done'),
    uploadError: t('skillSheets.upload.error'),
    uploadErrorTooLarge: t('skillSheets.upload.errorTooLarge'),
    uploadErrorQuota: t('skillSheets.upload.errorQuota'),
    uploadErrorTransfer: t('skillSheets.upload.errorTransfer'),
    scanStatusScanning: t('skillSheets.scanStatus.SCANNING'),

    reviewTitle: t('engineers.form.review.title'),
    reviewDisplayName: t('engineers.form.review.displayName'),
    reviewSkills: t('engineers.form.review.skills'),
    reviewCareers: t('engineers.form.review.careers'),
    reviewUnit: t('engineers.form.review.unit'),
    reviewNotEntered: t('engineers.form.review.notEntered'),
  };
}
