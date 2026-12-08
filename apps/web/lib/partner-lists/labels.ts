import { t, type MessageKey } from '@ses/i18n';
import { PREFECTURE_MESSAGE_KEYS } from '../format/prefectures';
import { PROJECT_REMOTE_MODE_MESSAGE_KEYS } from '../projects/labels';

const prefectures: Readonly<Record<string, MessageKey | undefined>> = PREFECTURE_MESSAGE_KEYS;
const remoteModes: Readonly<Record<string, MessageKey | undefined>> = PROJECT_REMOTE_MODE_MESSAGE_KEYS;

export function partnerPrefectureLabel(code: string | null) {
  const key = code === null ? undefined : prefectures[code];
  return key === undefined ? null : t(key);
}

export function partnerRemoteLabel(mode: string | null) {
  const key = mode === null ? undefined : remoteModes[mode];
  return key === undefined ? null : t(key);
}
