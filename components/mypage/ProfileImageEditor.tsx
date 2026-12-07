"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Camera, Trash2 } from "@/app/components/ui/site-icon";
import ProfileAvatar from "@/components/account/ProfileAvatar";
import { amButtonClass } from "@/components/renewal";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { ACCOUNT_PROFILE_UPDATED_EVENT, validateAccountAvatarFile } from "@/lib/account-profile";

/**
 * Profile photo row of 계정 정보 › 로그인 정보 (2026-12-04 renewal). Pick a photo (or 삭제, which brings back the coloured initial) to preview it,
 * then 저장 / 취소. Upload and removal use the same /api/account/avatar calls and validation as before.
 */
export default function ProfileImageEditor({ userId, imageUrl, name, email, owner = true }: { userId: string; imageUrl: string | null; name?: string | null; email?: string | null; owner?: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const feedbackId = useId();
  const [savedUrl, setSavedUrl] = useState(imageUrl);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [remove, setRemove] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url); // eslint-disable-line react-hooks/set-state-in-effect -- Local file preview owns the matching object URL.
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const shownUrl = remove ? null : file ? preview : savedUrl;
  const dirty = Boolean(file || (remove && savedUrl));

  function reset() {
    setFile(null); setPreview(null); setRemove(false); setError(null);
    if (input.current) input.current.value = "";
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dirty || pending) return;
    setPending(true);
    setError(null);
    try {
      const body = file ? new FormData() : undefined;
      if (file) body!.append("file", file);
      const response = await fetch("/api/account/avatar", { method: file ? "POST" : "DELETE", body });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.message || "프로필 사진을 저장하지 못했습니다.");
      setSavedUrl(result.avatarUrl ?? null);
      setFile(null);
      setPreview(null);
      setRemove(false);
      if (input.current) input.current.value = "";
      window.dispatchEvent(new Event(ACCOUNT_PROFILE_UPDATED_EVENT));
      router.refresh();
      toast.success("프로필 사진이 저장되었습니다.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "프로필 사진을 저장하지 못했습니다.");
    } finally { setPending(false); }
  }

  return (
    <form onSubmit={save} className="am-acc-profile" aria-busy={pending} aria-label="프로필 사진">
      <button type="button" className="am-acc-avatar" disabled={pending} aria-label={shownUrl ? "프로필 사진 변경" : "프로필 사진 선택"} onClick={() => input.current?.click()}>
        <ProfileAvatar userId={userId} imageUrl={shownUrl} name={name} email={email} size="editor" owner={owner} />
        <span className="am-acc-avatar-badge" aria-hidden="true"><Camera /></span>
      </button>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="프로필 사진 파일" disabled={pending}
        aria-invalid={Boolean(error)} aria-describedby={error ? feedbackId : undefined} onChange={event => {
          const nextFile = event.currentTarget.files?.[0];
          if (!nextFile) return;
          const validation = validateAccountAvatarFile(nextFile);
          setError(validation);
          if (validation) { event.currentTarget.value = ""; setFile(null); setPreview(null); setRemove(false); return; }
          setFile(nextFile); setRemove(false);
        }} />
      <span className="am-acc-who">
        <b>{name || email || "내 계정"}</b>
        <span>{dirty ? (remove ? "사진을 삭제해요. 저장하면 이름 첫 글자로 보여요." : "새 사진을 골랐어요. 저장하면 바뀌어요.") : email}</span>
        {error ? <span id={feedbackId} className="am-error" role="alert">{error}</span> : null}
      </span>
      <span className="am-acc-photo-actions">
        {dirty ? (
          <>
            <button type="button" className={amButtonClass({ size: "sm" })} disabled={pending} onClick={reset}>취소</button>
            <button type="submit" className={amButtonClass({ variant: "primary", size: "sm" })} disabled={pending}>{pending ? "저장 중..." : "저장"}</button>
          </>
        ) : (
          <>
            {shownUrl ? <button type="button" className="am-acc-ghost" disabled={pending} onClick={() => { reset(); setRemove(true); }}><Trash2 aria-hidden="true" />삭제</button> : null}
            <button type="button" className={amButtonClass({ size: "sm" })} disabled={pending} onClick={() => input.current?.click()}>{shownUrl ? "사진 변경" : "사진 선택"}</button>
            <InfoTooltip label="프로필 사진 안내">PNG, JPG, WebP · 최대 3MB. 정사각형 사진을 권장하며 가운데를 기준으로 원형으로 표시합니다. 사진이 없으면 이름의 첫 글자와 계정의 기본 색상으로 표시합니다.</InfoTooltip>
          </>
        )}
      </span>
    </form>
  );
}
