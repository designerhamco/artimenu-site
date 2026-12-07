/**
 * 직원 별명 (2026-12-07): the owner names each staff person, e.g. "홀 민지". One name per person across the
 * owner's menus. Optional; empty means "no name" and the e-mail is shown instead.
 */
/** Six characters (2026-12-07): fits narrow 처리자 columns and kitchen tickets, still room for "주방 김준호". */
export const STAFF_NICKNAME_MAX_LENGTH = 6;

export class StaffNicknameInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StaffNicknameInputError";
  }
}

/** Trims and folds inner spaces; returns null for empty input and throws for names that cannot be saved. */
export function normalizeStaffNickname(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") throw new StaffNicknameInputError("별명을 다시 입력해 주세요.");
  const name = value.normalize("NFC").replace(/\s+/g, " ").trim();
  if (!name) return null;
  if (/[\u0000-\u001f\u007f]/.test(name)) throw new StaffNicknameInputError("별명에 쓸 수 없는 문자가 있어요.");
  if ([...name].length > STAFF_NICKNAME_MAX_LENGTH) {
    throw new StaffNicknameInputError(`별명은 ${STAFF_NICKNAME_MAX_LENGTH}자까지 쓸 수 있어요.`);
  }
  return name;
}

/** The name shown for a staff person: the owner's nickname on the membership, then the one typed while inviting. */
export function resolveStaffDisplayName(...candidates: ReadonlyArray<string | null | undefined>): string | null {
  for (const candidate of candidates) {
    const name = candidate?.trim();
    if (name) return name;
  }
  return null;
}
