"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { ImagePlus, X } from "@/app/components/ui/site-icon";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { shrinkInquiryPhoto } from "@/lib/inquiry-attachment-shrink";
import {
  INQUIRY_ATTACHMENT_ACCEPT,
  INQUIRY_ATTACHMENT_MAX_COUNT,
  validateInquiryAttachmentOriginal,
  type InquiryAttachment,
  type InquiryAttachmentView,
} from "@/lib/inquiry-attachments";

type Item = {
  key: string;
  name: string;
  /** 올리는 중에는 로컬 미리보기, 끝나면 서명 주소. */
  previewUrl: string | null;
  attachment: InquiryAttachment | null;
  /** 이 창에서 새로 올린 사진 (취소하면 지운다). */
  fresh: boolean;
};

function deleteUnattached(paths: string[]) {
  if (paths.length === 0) return;
  void fetch("/api/inquiry-attachments", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paths }),
    keepalive: true,
  }).catch(() => undefined);
}

/**
 * 문의 사진 첨부 (2026-12-14). 최대 3장. 고르면 바로 줄여서 올리고, 문의를 저장할 때 `attachments` 로 함께 보낸다.
 * 창을 저장하지 않고 닫으면 이 창에서 새로 올린 사진은 지운다.
 */
export default function InquiryAttachmentField({ id, initial = [], disabled = false, onBusyChange }: {
  id: string;
  initial?: InquiryAttachmentView[];
  disabled?: boolean;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [items, setItems] = useState<Item[]>(() => initial.map(view => ({
    key: view.path,
    name: view.name,
    previewUrl: view.url,
    attachment: { path: view.path, name: view.name, size: view.size, width: view.width, height: view.height },
    fresh: false,
  })));
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef(items);
  const committedRef = useRef(false);
  const uploading = items.some(item => !item.attachment);

  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => { onBusyChange?.(uploading); }, [uploading, onBusyChange]);

  // 문의를 저장하면 사진은 문의에 붙는다. 저장하지 않고 닫으면(창이 사라지면) 새로 올린 사진만 지운다.
  useEffect(() => {
    const form = hiddenRef.current?.form;
    const markCommitted = () => { committedRef.current = true; };
    form?.addEventListener("submit", markCommitted);
    return () => {
      form?.removeEventListener("submit", markCommitted);
      if (!committedRef.current) {
        deleteUnattached(itemsRef.current.filter(item => item.fresh && item.attachment).map(item => item.attachment!.path));
      }
      for (const item of itemsRef.current) {
        if (item.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  async function upload(file: File, key: string) {
    try {
      const shrunk = await shrinkInquiryPhoto(file);
      const body = new FormData();
      body.append("file", shrunk, "photo.jpg");
      body.append("name", file.name);
      const response = await fetch("/api/inquiry-attachments", { method: "POST", body });
      const result = (await response.json().catch(() => null)) as { ok?: boolean; message?: string; attachment?: InquiryAttachmentView } | null;
      if (!response.ok || !result?.ok || !result.attachment) {
        throw new Error(result?.message ?? "사진을 올리지 못했어요. 다시 시도해 주세요.");
      }
      const view = result.attachment;
      setItems(current => {
        if (!current.some(item => item.key === key)) {
          // 올리는 사이에 뺀 사진.
          deleteUnattached([view.path]);
          return current;
        }
        return current.map(item => item.key === key
          ? { ...item, attachment: { path: view.path, name: view.name, size: view.size, width: view.width, height: view.height } }
          : item);
      });
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "사진을 올리지 못했어요.");
      setItems(current => current.filter(item => {
        if (item.key !== key) return true;
        if (item.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(item.previewUrl);
        return false;
      }));
    }
  }

  function pick(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    setError(null);
    const room = INQUIRY_ATTACHMENT_MAX_COUNT - items.length;
    if (files.length > room) setError(`사진은 ${INQUIRY_ATTACHMENT_MAX_COUNT}장까지 올릴 수 있어요.`);
    const added: Item[] = [];
    for (const file of files.slice(0, Math.max(0, room))) {
      const message = validateInquiryAttachmentOriginal(file);
      if (message) {
        setError(message);
        continue;
      }
      const key = crypto.randomUUID();
      added.push({ key, name: file.name, previewUrl: URL.createObjectURL(file), attachment: null, fresh: true });
      void upload(file, key);
    }
    if (added.length > 0) setItems(current => [...current, ...added]);
  }

  function remove(key: string) {
    setError(null);
    setItems(current => current.filter(item => {
      if (item.key !== key) return true;
      if (item.fresh && item.attachment) deleteUnattached([item.attachment.path]);
      if (item.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(item.previewUrl);
      return false;
    }));
  }

  const attached = items.flatMap(item => (item.attachment ? [item.attachment] : []));
  const full = items.length >= INQUIRY_ATTACHMENT_MAX_COUNT;

  return (
    <div className="am-field">
      <input ref={hiddenRef} type="hidden" name="attachments" value={JSON.stringify(attached)} />
      <div className="am-label-row">
        <span className="am-label" id={`${id}-label`}>사진 첨부 <span className="am-optional">선택</span></span>
        <span className="am-counter">{items.length} / {INQUIRY_ATTACHMENT_MAX_COUNT}</span>
      </div>
      <div className="am-inq-attach" role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`} aria-busy={uploading}>
        {items.map(item => (
          <div key={item.key} className="am-inq-attach-item" data-uploading={item.attachment ? undefined : ""}>
            {item.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- private signed or local preview, not optimisable
              <img src={item.previewUrl} alt={item.name} />
            ) : <span className="am-inq-attach-missing">사진</span>}
            {item.attachment ? null : <span className="am-inq-attach-busy" aria-label="올리는 중"><LoadingSpinner className="h-5 w-5" /></span>}
            <button type="button" className="am-inq-attach-remove" aria-label={`${item.name} 빼기`} disabled={disabled} onClick={() => remove(item.key)}>
              <X aria-hidden="true" />
            </button>
          </div>
        ))}
        {full ? null : (
          <button type="button" className="am-inq-attach-add" disabled={disabled} onClick={() => inputRef.current?.click()}>
            <ImagePlus aria-hidden="true" />
            <span>사진 추가</span>
          </button>
        )}
      </div>
      <input ref={inputRef} id={`${id}-file`} type="file" accept={INQUIRY_ATTACHMENT_ACCEPT} multiple hidden onChange={pick} tabIndex={-1} />
      <p className="am-caption" id={`${id}-hint`}>JPG · PNG · HEIC, 한 장 10MB까지 최대 3장. 올리면 자동으로 줄여서 저장해요.</p>
      {error ? <p className="am-error" role="alert">{error}</p> : null}
      <span className="sr-only" aria-live="polite">{uploading ? "사진을 올리는 중이에요." : ""}</span>
    </div>
  );
}
