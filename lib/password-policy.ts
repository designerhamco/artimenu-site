/*
 * One password rule for every place a password is chosen (sign-up, password reset).
 * 8–72 characters (72 = the bcrypt limit Supabase Auth hashes with), at least one letter and one digit,
 * and not built from the e-mail's local part. Existing passwords are not re-checked at sign-in.
 */

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;
export const PASSWORD_RULE_HINT = "영문과 숫자를 섞어 8자 이상";

export type PasswordPolicyIssue = "too-short" | "too-long" | "needs-letter" | "needs-number" | "contains-email";

export const PASSWORD_POLICY_MESSAGES: Record<PasswordPolicyIssue, string> = {
  "too-short": `비밀번호는 ${PASSWORD_MIN_LENGTH}자 이상으로 입력해 주세요.`,
  "too-long": `비밀번호는 ${PASSWORD_MAX_LENGTH}자 이하로 입력해 주세요.`,
  "needs-letter": "비밀번호에 영문을 1자 이상 넣어 주세요.",
  "needs-number": "비밀번호에 숫자를 1자 이상 넣어 주세요.",
  "contains-email": "이메일 주소와 비슷하지 않은 비밀번호를 써 주세요.",
};

function byteLength(value: string) {
  return new TextEncoder().encode(value).length;
}

export function checkPasswordPolicy(password: string, email?: string | null): PasswordPolicyIssue | null {
  if (password.length < PASSWORD_MIN_LENGTH) return "too-short";
  if (byteLength(password) > PASSWORD_MAX_LENGTH) return "too-long";
  if (!/[A-Za-z]/.test(password)) return "needs-letter";
  if (!/[0-9]/.test(password)) return "needs-number";

  const localPart = email?.trim().toLowerCase().split("@")[0] ?? "";
  if (localPart.length >= 4 && password.toLowerCase().includes(localPart)) return "contains-email";

  return null;
}

export function getPasswordPolicyMessage(password: string, email?: string | null) {
  const issue = checkPasswordPolicy(password, email);
  return issue ? PASSWORD_POLICY_MESSAGES[issue] : null;
}
