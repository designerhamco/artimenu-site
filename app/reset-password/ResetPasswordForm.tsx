"use client";

import { PasswordField } from "@/app/components/ui/password-field";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { getPasswordPolicyMessage, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, PASSWORD_RULE_HINT } from "@/lib/password-policy";
import TurnstileField from "@/components/auth/TurnstileField";
import { updateAndVerifyPassword } from "@/lib/password-reset-recovery";
import {
  createClient,
  createPasswordVerificationClient,
} from "@/lib/supabase/client";
import { CAPTCHA_FAILED_MESSAGE, getCaptchaToken, getTurnstileSiteKey } from "@/lib/turnstile";

type ResetState = "ready" | "invalid" | "submitting" | "error";

function getFriendlyErrorMessage(reason: "update-failed" | "verification-failed") {
  if (reason === "verification-failed") {
    return "새 비밀번호 적용을 확인하지 못했습니다. 다시 입력하거나 재설정 링크를 새로 요청해주세요.";
  }

  return "비밀번호 변경 중 문제가 발생했습니다. 재설정 링크를 다시 요청해주세요.";
}

export default function ResetPasswordForm({
  recoveryAuthorized,
}: {
  recoveryAuthorized: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState<ResetState>(recoveryAuthorized ? "ready" : "invalid");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const policyMessage = getPasswordPolicyMessage(newPassword);
    if (policyMessage) {
      setErrorMessage(policyMessage);
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("새 비밀번호와 확인값이 일치하지 않습니다.");
      return;
    }

    // The check that the new password works is a sign-in, so it needs a bot-check token; ask before changing anything.
    const captchaToken = getCaptchaToken(new FormData(event.currentTarget));
    if (getTurnstileSiteKey() && !captchaToken) {
      setErrorMessage(CAPTCHA_FAILED_MESSAGE);
      return;
    }

    setState("submitting");
    const recoveryClient = createClient();
    const verificationClient = createPasswordVerificationClient();
    const result = await updateAndVerifyPassword(
      {
        async updatePassword(password) {
          const { data, error } = await recoveryClient.auth.updateUser({ password });
          return {
            email: data.user?.email ?? null,
            error: Boolean(error),
            userId: data.user?.id ?? null,
          };
        },
        async verifyPassword(email, password) {
          const { data, error } = await verificationClient.auth.signInWithPassword({
            email,
            password,
            options: { captchaToken },
          });

          if (data.session) {
            await verificationClient.auth.signOut({ scope: "local" });
          }

          return {
            email: data.user?.email ?? null,
            error: Boolean(error),
            userId: data.user?.id ?? null,
          };
        },
      },
      newPassword,
    );

    if (!result.ok) {
      setState("error");
      setErrorMessage(getFriendlyErrorMessage(result.reason));
      return;
    }

    // Sign out every device, not only this one: whoever knew the old password loses their session too.
    await recoveryClient.auth.signOut({ scope: "global" });
    setNewPassword("");
    setConfirmPassword("");
    router.replace("/sign-in?message=password-updated");
    router.refresh();
  }

  if (state === "invalid") {
    return (
      <div className="space-y-5">
        <div className="site-notice site-notice-warning px-4 py-3 text-copy font-medium leading-relaxed">
          비밀번호 재설정 링크가 만료되었거나 유효하지 않습니다. 다시 요청해주세요.
        </div>
        <Link href="/forgot-password" className="site-button site-button-primary site-button-lg">
          재설정 메일 다시 받기
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {errorMessage && <div className="site-notice site-notice-error px-4 py-3 text-copy font-medium">{errorMessage}</div>}

      <div>
        <label htmlFor="newPassword" className="mb-2 block text-copy font-medium">
          새 비밀번호
        </label>
        <PasswordField
          id="newPassword"
          required
          minLength={PASSWORD_MIN_LENGTH}
          maxLength={PASSWORD_MAX_LENGTH}
          autoComplete="new-password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          placeholder={PASSWORD_RULE_HINT}
          aria-describedby="newPasswordRule"
        />
        <p id="newPasswordRule" className="mt-2 text-support font-medium text-zinc-500">{PASSWORD_RULE_HINT} · 바꾸면 모든 기기에서 로그아웃돼요</p>
      </div>

      <div>
        <label htmlFor="confirmPassword" className="mb-2 block text-copy font-medium">
          새 비밀번호 확인
        </label>
        <PasswordField
          id="confirmPassword"
          required
          minLength={PASSWORD_MIN_LENGTH}
          maxLength={PASSWORD_MAX_LENGTH}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          placeholder="새 비밀번호를 한 번 더 입력"
        />
      </div>

      <TurnstileField />

      <button
        type="submit"
        disabled={state === "submitting"}
        data-button-width="full"
        className="site-button site-button-primary site-button-lg"
      >
        {state === "submitting" ? "변경 확인 중..." : "비밀번호 변경하기"}
      </button>
    </form>
  );
}
