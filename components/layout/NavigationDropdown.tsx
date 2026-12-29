"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "@/app/components/ui/site-arrow";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover";
import { isSupportLinkActive } from "@/lib/site-support-navigation";
import type { SiteNavLink } from "@/lib/site-navigation";
import ServiceHomeLink from "./ServiceHomeLink";
import styles from "@/app/components/layout/Navbar.module.css";

/** A header item whose links open below it on hover, press or arrow-down. */
export default function NavigationDropdown({ label, links, active, pathname }: { label: string; links: readonly SiteNavLink[]; active: boolean; pathname: string }) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const openTimer = useRef<number | undefined>(undefined);
  const pointerOpened = useRef(false);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const content = useRef<HTMLDivElement>(null);

  const cancelClose = () => window.clearTimeout(closeTimer.current);
  const cancelOpen = () => window.clearTimeout(openTimer.current);
  const scheduleClose = () => {
    cancelOpen();
    cancelClose();
    closeTimer.current = window.setTimeout(() => {
      if (!content.current?.contains(document.activeElement)) setOpen(false);
    }, 180);
  };

  useEffect(() => () => {
    window.clearTimeout(closeTimer.current);
    window.clearTimeout(openTimer.current);
  }, []);

  return (
    <div
      className={styles.supportMenu}
      onMouseEnter={() => {
        cancelClose();
        cancelOpen();
        // Let an immediate click open the trigger before hover can toggle it.
        openTimer.current = window.setTimeout(() => {
          pointerOpened.current = true;
          setOpen(true);
        }, 120);
      }}
      onMouseLeave={scheduleClose}
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={styles.supportTrigger}
            aria-label={`${label} 메뉴`}
            data-active={active || undefined}
            onKeyDown={event => {
              if (event.key !== "ArrowDown") return;
              event.preventDefault();
              cancelOpen();
              pointerOpened.current = false;
              setOpen(true);
              requestAnimationFrame(() => firstLink.current?.focus());
            }}
            onPointerDown={() => {
              cancelOpen();
              pointerOpened.current = false;
            }}
          >
            {label} <ChevronDown size={16} aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          ref={content}
          align="center"
          sideOffset={8}
          className={styles.supportDropdown}
          aria-label={`${label} 바로가기`}
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
          onOpenAutoFocus={event => { if (pointerOpened.current) event.preventDefault(); }}
          onCloseAutoFocus={event => { if (pointerOpened.current) event.preventDefault(); }}
          onEscapeKeyDown={() => { pointerOpened.current = false; }}
        >
          <nav aria-label={`${label} 하위 메뉴`}>
            {links.map((item, index) => (
              <ServiceHomeLink
                instant
                key={item.href}
                ref={index === 0 ? firstLink : undefined}
                href={item.href}
                aria-current={isSupportLinkActive(item.href, pathname) ? "page" : undefined}
                className={styles.supportLink}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </ServiceHomeLink>
            ))}
          </nav>
        </PopoverContent>
      </Popover>
    </div>
  );
}
