"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { ChevronDown } from "@/app/components/ui/site-arrow";
import { amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import type { KitchenAssignee, KitchenSettings } from "@/lib/kitchen-assignee";
import type { KitchenAssignmentSetup } from "@/lib/server/kitchen-assignee-service";
import { loadKitchenAssignmentSetupAction, saveKitchenAssignmentRulesAction } from "./actions";
import { KitchenAvatar } from "./KitchenAssignee";

/** A person picker drawn as avatar + name + chevron, with the native select on top (keyboard and screen readers). */
function WhoSelect({ label, people, value, follow, onChange, disabled }: {
  label: string;
  people: KitchenAssignee[];
  value: string | null;
  /** For a menu: the category's person, shown while the menu follows it. */
  follow?: { person: KitchenAssignee | null };
  onChange: (userId: string | null) => void;
  disabled?: boolean;
}) {
  const person = value ? people.find(item => item.userId === value) ?? null : follow ? follow.person : null;
  return (
    <span className="am-kt-who" data-own={follow && value ? "" : undefined} data-disabled={disabled || undefined}>
      <KitchenAvatar person={person} size={24} />
      <span>{person ? person.name : "담당 없음"}</span>
      <ChevronDown aria-hidden="true" />
      <select aria-label={label} value={value ?? ""} disabled={disabled} onChange={event => onChange(event.target.value || null)}>
        <option value="">{follow ? "카테고리 담당 따라가기" : "담당 없음"}</option>
        {people.map(item => <option key={item.userId} value={item.userId}>{item.name}</option>)}
      </select>
    </span>
  );
}

type Draft = { categories: Record<string, string | null>; items: Record<string, string | null>; settings: KitchenSettings };

function draftOf(setup: KitchenAssignmentSetup): Draft {
  return {
    categories: Object.fromEntries(setup.categories.map(category => [category.id, category.assignee])),
    items: Object.fromEntries(setup.categories.flatMap(category => category.items.map(item => [item.id, item.assignee]))),
    settings: setup.settings,
  };
}

/**
 * 조리 담당 정하기 (canvas OpsKitchenE 02 ②, OpsKitchenE2 07): a person per category, and per menu only where it
 * differs. Saved rules apply to lines the kitchen sees from now on; lines already in the kitchen keep their person.
 * `settingsOnly` shows only the two switches (설정 › 주문 › 조리 담당, 2026-12-17): each saves at once, keeping the rules.
 */
type SetupResult = Awaited<ReturnType<typeof loadKitchenAssignmentSetupAction>>;
/** 조리 담당 목록 미리 읽기 (2026-12-16, user: "그 목록 불러오는게 생각보다 느린데"): the list used to be read only when the
 * window opened (staff, names, e-mails, categories and rules = several server round trips). The kitchen reads it once the
 * page is quiet and again when the pointer reaches the button, so the window opens with it. Kept for a minute. */
const setupCache = new Map<string, { at: number; result: Promise<SetupResult> }>();
const SETUP_FRESH_MS = 60_000;
export function preloadKitchenAssignment(menuSiteId: string, load: typeof loadKitchenAssignmentSetupAction = loadKitchenAssignmentSetupAction) {
  const cached = setupCache.get(menuSiteId);
  if (cached && Date.now() - cached.at < SETUP_FRESH_MS) return cached.result;
  const result = load(menuSiteId).then(value => {
    if (value.error) setupCache.delete(menuSiteId);
    return value;
  }, (error: unknown) => {
    setupCache.delete(menuSiteId);
    throw error;
  });
  setupCache.set(menuSiteId, { at: Date.now(), result });
  return result;
}

export function KitchenAssignmentRules({ menuSiteId, settingsOnly, onSaved, load = loadKitchenAssignmentSetupAction }: {
  menuSiteId: string; settingsOnly?: boolean; onSaved?: () => void; load?: typeof loadKitchenAssignmentSetupAction;
}) {
  const [setup, setSetup] = useState<KitchenAssignmentSetup | null>(null);
  const [error, setError] = useState<string>();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    let live = true;
    // Every category starts folded (2026-12-16, user: "카테고리들은 다 닫혀있는게 좋겠고").
    preloadKitchenAssignment(menuSiteId, load).then(result => {
      if (!live) return;
      if (result.setup) { setSetup(result.setup); setDraft(draftOf(result.setup)); setOpen(new Set()); }
      else setError(result.error);
    }, () => { if (live) setError("조리 담당을 불러오지 못했어요."); });
    return () => { live = false; };
  }, [menuSiteId, load]);
  if (error) return <p className="am-kt-rules-msg" role="alert">{error}</p>;
  if (!setup || !draft) return <p className="am-kt-rules-msg" role="status">불러오는 중이에요</p>;
  if (!setup.available) return <p className="am-kt-rules-msg">조리 담당 배정은 준비 중이에요.</p>;
  const people = setup.people;
  const locked = !setup.canEdit || pending;
  const toggle = (id: string) => setOpen(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const save = (next: Draft = draft, settings = false) => startTransition(async () => {
    const result = await saveKitchenAssignmentRulesAction({
      menuSiteId,
      categories: Object.entries(next.categories).map(([id, userId]) => ({ id, userId })),
      items: Object.entries(next.items).map(([id, userId]) => ({ id, userId })),
      ...(settings ? { settings: next.settings } : {}),
    });
    if (result.error) { toast.error(result.error); setDraft(draft); return; }
    setupCache.delete(menuSiteId);
    toast.success(settings ? "조리 담당 설정을 저장했어요." : "조리 담당을 저장했어요. 다음 주문부터 붙어요.");
    onSaved?.();
  });
  // A switch saves at once with the rules as they are (the rules themselves are set in the kitchen).
  const flip = (key: keyof Draft["settings"], value: boolean) => {
    const next = { ...draft, settings: { ...draft.settings, [key]: value } };
    setDraft(next);
    save(next, true);
  };
  if (settingsOnly) return <div className="am-kt-rules-set" data-plain>
    <label><span><b>조리 담당 배정</b><small>메뉴 줄마다 만들 사람을 정해요. 직원이 없으면 주방에 동그라미가 보이지 않아요.</small></span>
      <input type="checkbox" role="switch" className="am-kt-sw" checked={draft.settings.assign} disabled={locked}
        onChange={event => flip("assign", event.target.checked)} /></label>
    <label><span><b>깃발 다 누르면 조리 완료 묻기</b><small>마지막 깃발을 누르면 아래 띠로 &lsquo;조리 완료&rsquo;를 보여 줘요. 저절로 넘기지는 않아요.</small></span>
      <input type="checkbox" role="switch" className="am-kt-sw" checked={draft.settings.askFinish} disabled={locked}
        onChange={event => flip("askFinish", event.target.checked)} /></label>
    {!setup.canEdit ? <p className="am-kt-rules-note">사장님이나 매니저만 바꿀 수 있어요.</p> : null}
  </div>;
  return (
    <div className="am-kt-rules">
      {/* The category list always shows (2026-12-16, user: "카테고리 담당은 원래부터 디폴트값으로"); without staff only the
          owner can be picked, and the kitchen shows no circles until someone else can do kitchen work. */}
      {people.length < 2 ? <p className="am-kt-rules-note">아직 주방 일을 할 수 있는 직원이 없어 사장님만 고를 수 있어요. 직원을 초대하면 여기서 바로 고를 수 있고, 그때부터 주방에 담당 동그라미가 보여요.</p> : null}
      {setup.categories.length === 0 ? <p className="am-kt-rules-msg">메뉴판에 카테고리가 없어요.</p> : (
        <ul className="am-kt-rules-list" role="list">
          {setup.categories.map(category => {
            const expanded = open.has(category.id);
            const catPerson = people.find(person => person.userId === draft.categories[category.id]) ?? null;
            return <li key={category.id} data-open={expanded || undefined}>
              <div className="am-kt-rules-cat">
                <button type="button" className="am-kt-rules-fold" aria-expanded={expanded} aria-label={`${category.name} 메뉴 펼치기`} onClick={() => toggle(category.id)}><ChevronDown aria-hidden="true" /></button>
                <span className="am-kt-rules-name"><b>{category.name}</b><small>{category.items.length}개 메뉴</small></span>
                <WhoSelect label={`${category.name} 담당`} people={people} value={draft.categories[category.id] ?? null} disabled={locked}
                  onChange={userId => setDraft({
                    ...draft,
                    categories: { ...draft.categories, [category.id]: userId },
                    // 카테고리 담당을 바꾸면 그 안의 메뉴는 모두 새 담당을 따라간다 (2026-12-16, user request).
                    items: { ...draft.items, ...Object.fromEntries(category.items.map(item => [item.id, null])) },
                  })} />
              </div>
              {expanded ? <ul className="am-kt-rules-items" role="list">
                {category.items.map(item => {
                  const own = draft.items[item.id] ?? null;
                  return <li key={item.id}>
                    <span className="am-kt-rules-item">{item.name}</span>
                    <small>{own ? "이 메뉴만" : "카테고리 담당 따라가기"}</small>
                    <WhoSelect label={`${item.name} 담당`} people={people} value={own} follow={{ person: catPerson }} disabled={locked}
                      onChange={userId => setDraft({ ...draft, items: { ...draft.items, [item.id]: userId } })} />
                  </li>;
                })}
              </ul> : null}
            </li>;
          })}
        </ul>
      )}
      <div className="am-kt-rules-f">
        {!setup.canEdit ? <small>사장님이나 매니저만 바꿀 수 있어요</small> : <small>저장하면 다음 주문부터 자동으로 붙어요. 이미 들어온 주문은 그대로예요.</small>}
        <button type="button" className={amButtonClass({ variant: "primary" })} disabled={locked} onClick={() => save()}>저장</button>
      </div>
    </div>
  );
}

/** The 조리 담당 window opened from the kitchen title row. */
export function KitchenAssignmentDialog({ menuSiteId, open, onClose, settingsHref, load }: {
  menuSiteId: string; open: boolean; onClose: () => void; settingsHref: string; load?: typeof loadKitchenAssignmentSetupAction;
}) {
  return (
    <AmDialog open={open} onOpenChange={next => { if (!next) onClose(); }} surface="ops" title="조리 담당 정하기"
      subtitle="정해 두면 주문이 들어올 때마다 자동으로 붙어요. 주문마다 바꾸는 건 메뉴 줄 동그라미에서 해요.">
      {open ? <KitchenAssignmentRules menuSiteId={menuSiteId} onSaved={onClose} load={load} /> : null}
      <a className="am-kt-rules-link" href={settingsHref}>담당 배정을 끄거나 켜는 건 설정 › 주문에서 해요</a>
    </AmDialog>
  );
}
