"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import AmDialog from "@/components/renewal/AmDialog";
import { updateOperationStoreType } from "@/app/mypage/operations/actions";
import { STORE_TYPE_OPTIONS, type MenuStoreType } from "@/lib/store-type";

/**
 * 운영 시작하기 › 우리 매장 손님은 주로? (2026-12-18, canvas StoreTypeE 04): the step's button opens this popup; the three
 * choices are radio cards, '이걸로 할게요' saves only the store type. `label` is the button text (선택하기 / 바꾸기).
 */
export default function StoreTypePicker({ menuId, value, label, primary, link }: {
  menuId: string; value?: MenuStoreType; label: string; primary?: boolean; link?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<MenuStoreType | undefined>(value);
  const [pending, startTransition] = useTransition();
  const save = () => {
    if (!draft) return;
    startTransition(async () => {
      const result = await updateOperationStoreType({ menuId, storeType: draft });
      if (result.status === "error") { toast.error(result.message); return; }
      toast.success(result.message);
      setOpen(false);
      router.refresh();
    });
  };
  return <>
    <button type="button" className={link ? "am-sm-steplink" : "am-sm-btn"} data-primary={primary || undefined} data-accent={primary || undefined}
      onClick={() => { setDraft(value); setOpen(true); }}>{label}</button>
    <AmDialog open={open} onOpenChange={next => { if (!pending) setOpen(next); }} surface="ops" size="sm" busy={pending}
      title="우리 매장 손님은 주로?" subtitle="고르면 카운터가 알맞게 열려요 · 나중에 설정에서 바꿀 수 있어요"
      footer={<>
        <button type="button" className="am-btn" disabled={pending} onClick={() => setOpen(false)}>취소</button>
        <button type="button" className="am-btn am-btn-primary" disabled={!draft || pending} onClick={save}>{pending ? "저장하는 중" : "이걸로 할게요"}</button>
      </>}>
      <div className="am-pp-types" role="radiogroup" aria-label="우리 매장 손님은 주로">
        {STORE_TYPE_OPTIONS.map(option => <label key={option.value} data-on={draft === option.value || undefined}>
          <input type="radio" name="storeType" value={option.value} checked={draft === option.value} disabled={pending} onChange={() => setDraft(option.value)} />
          <span><b>{option.label}</b><small>{option.description}</small></span>
        </label>)}
      </div>
    </AmDialog>
  </>;
}
