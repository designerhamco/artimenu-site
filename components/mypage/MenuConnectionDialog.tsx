"use client";

import { useState } from "react";

import { Button } from "@/app/components/ui/button";
import { Link as LinkIcon } from "@/app/components/ui/site-icon";
import { MenuImportDialog, withParticle, type MenuImportChoice, type MenuImportState } from "@/components/mypage/MenuImportDialog";

export type MenuConnection = { source: MenuImportChoice; target: MenuImportChoice; since: string | null };
type ConnectionProps = {
  menu: MenuImportChoice;
  connections: MenuConnection[];
};

/**
 * My Menu card connection mark (2026-12-07, MenuImport canvas). Only linked menus — the menu that received another
 * menu's data and its source — show the green link icon. Pressing it opens the shared 메뉴 연결 dialog to see and end
 * the connection; connecting happens only through 메뉴 가져오기 in the editor.
 */
export default function MenuConnectionDialog({ menu, connections }: ConnectionProps) {
  const [open, setOpen] = useState(false);
  const linked = connections.length > 0;
  if (!open && !linked) return null;

  const incoming = connections.find(({ target }) => target.id === menu.id);
  const state: MenuImportState = incoming
    ? { kind: "linked-target", source: { ...incoming.source, since: incoming.since } }
    : { kind: "linked-source", targets: connections.filter(({ source }) => source.id === menu.id).map(({ target, since }) => ({ ...target, since })) };
  const label = incoming ? `${withParticle(incoming.source.name, "와", "과")} 연결됨` : `메뉴판 ${connections.length}개와 연결됨`;
  const editHref = `/mypage/menus/${encodeURIComponent(menu.id)}/edit`;

  return (
    <>
      {linked ? (
        <Button type="button" size="icon" iconSize="compact" iconAppearance="framed" variant="outline" className="site-menu-card-connection"
          data-menu-linked="true" aria-haspopup="dialog" onClick={() => setOpen(true)}
          aria-label={`${menu.name} 메뉴판 연결 (${connections.length}개 연결됨)`} title={label}>
          <LinkIcon aria-hidden="true" />
        </Button>
      ) : null}
      <MenuImportDialog open={open} onOpenChange={setOpen} menu={menu} state={state} menuHref={`${editHref}?tab=menu`} editHref={editHref} />
    </>
  );
}
