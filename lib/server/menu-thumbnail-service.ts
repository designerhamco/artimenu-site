import "server-only";

import { randomUUID } from "node:crypto";

import type { BrowserContextOptions } from "playwright-core";

import {
  getMenuThumbnailKind,
  getMenuThumbnailShots,
  isMenuThumbnailStale,
  listMenuThumbnailPaths,
  MENU_THUMBNAIL_CAPTURE_LOCK_MS,
  MENU_THUMBNAIL_STORAGE_PREFIX,
  MENU_THUMBNAIL_VERSION,
  readMenuThumbnail,
  type MenuThumbnail,
  type MenuThumbnailFiles,
} from "@/lib/menu-thumbnail";
import { launchHeadlessBrowser } from "@/lib/server/headless-browser";
import { createMenuThumbnailToken } from "@/lib/server/menu-thumbnail-token";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/types";

const BUCKET = "menu-images";

export type MenuThumbnailCaptureResult =
  | { status: "fresh" | "busy" }
  | { status: "captured"; thumbnail: MenuThumbnail };

/** Waits until fonts are in, images are loaded and no renderer still reports a busy or unready layout. */
async function waitForMenuToSettle(page: import("playwright-core").Page) {
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => undefined);
  await page.waitForFunction(() => {
    const busy = document.querySelector('[aria-busy="true"], [data-native-ready="false"], [data-paged-ready="false"]');
    const images = Array.from(document.images).every(image => image.complete);
    return document.fonts.status === "loaded" && !busy && images;
  }, undefined, { timeout: 10000, polling: 250 }).catch(() => undefined);
  await page.waitForTimeout(700);
}

/**
 * Takes the pictures for one menu when its saved picture is missing or older than its last save.
 * Caller must have checked that the signed-in person may see this menu.
 */
export async function captureMenuThumbnail({ menuSiteId, origin, vercelAuthCookie }: {
  menuSiteId: string;
  /** This deployment's own address; the capture page is opened there. */
  origin: string;
  /** Preview deployments sit behind Vercel login: the caller's own cookie lets the browser through. */
  vercelAuthCookie?: string;
}): Promise<MenuThumbnailCaptureResult> {
  const admin = createAdminClient();
  const { data: site, error } = await admin.from("menu_sites")
    .select("id, template_key, thumbnail, content_changed_at")
    .eq("id", menuSiteId).maybeSingle();
  if (error) throw error;
  if (!site) throw new Error("menu site not found");

  const previous = readMenuThumbnail(site.thumbnail, menuSiteId);
  if (!isMenuThumbnailStale(previous, site.template_key, site.content_changed_at)) return { status: "fresh" };

  // One capture at a time per menu; an old lock (crashed run) may be taken over.
  const startedAt = new Date();
  const lockBefore = new Date(startedAt.getTime() - MENU_THUMBNAIL_CAPTURE_LOCK_MS).toISOString();
  const { data: locked, error: lockError } = await admin.from("menu_sites")
    .update({ thumbnail_capture_started_at: startedAt.toISOString() })
    .eq("id", menuSiteId)
    .or(`thumbnail_capture_started_at.is.null,thumbnail_capture_started_at.lt.${lockBefore}`)
    .select("id");
  if (lockError) throw lockError;
  if (!locked?.length) return { status: "busy" };

  const kind = getMenuThumbnailKind(site.template_key);
  const folder = `${MENU_THUMBNAIL_STORAGE_PREFIX}/${menuSiteId}/${randomUUID()}`;
  const uploaded: string[] = [];
  const browser = await launchHeadlessBrowser();
  try {
    const files: MenuThumbnailFiles = {};
    const token = createMenuThumbnailToken(menuSiteId);
    const host = new URL(origin).hostname;
    for (const shot of getMenuThumbnailShots(kind)) {
      const options: BrowserContextOptions = {
        viewport: { width: shot.width, height: shot.height },
        deviceScaleFactor: shot.scale,
        isMobile: shot.mobile,
        hasTouch: shot.mobile,
        locale: "ko-KR",
        reducedMotion: "reduce",
      };
      // Serverless Chromium runs with --single-process: closing a context shuts the whole browser down,
      // so every context stays open until browser.close() below.
      const context = await browser.newContext(options);
      {
        if (vercelAuthCookie) {
          await context.addCookies([{ name: "_vercel_jwt", value: vercelAuthCookie, domain: host, path: "/", secure: true, httpOnly: true, sameSite: "Lax" }]);
        }
        const page = await context.newPage();
        const url = new URL(`/menu-capture/${menuSiteId}`, origin);
        url.searchParams.set("token", token);
        url.searchParams.set("device", shot.device);
        if (shot.page !== undefined) url.searchParams.set("page", String(shot.page));
        const response = await page.goto(url.toString(), { waitUntil: "load", timeout: 25000 });
        if (!response?.ok()) throw new Error(`capture page answered ${response?.status() ?? "nothing"}`);
        await waitForMenuToSettle(page);
        const picture = await page.screenshot({ type: "jpeg", quality: 78 });
        const path = `${folder}/${shot.name}.jpg`;
        const { error: uploadError } = await admin.storage.from(BUCKET).upload(path, picture, {
          contentType: "image/jpeg", cacheControl: "31536000", upsert: false,
        });
        if (uploadError) throw uploadError;
        uploaded.push(path);
        if (shot.name === "tablet") files.tablet = path;
        else if (shot.name === "phone") files.phone = path;
        else files.screens = [...(files.screens ?? []), path];
      }
    }

    // capturedAt is the start: a save made while the pictures were taken still counts as newer.
    const thumbnail: MenuThumbnail = { version: MENU_THUMBNAIL_VERSION, capturedAt: startedAt.toISOString(), kind, files };
    const { error: saveError } = await admin.from("menu_sites")
      .update({ thumbnail: thumbnail as unknown as Json, thumbnail_capture_started_at: null })
      .eq("id", menuSiteId);
    if (saveError) throw saveError;

    const old = listMenuThumbnailPaths(previous);
    if (old.length) {
      const { error: removeError } = await admin.storage.from(BUCKET).remove(old);
      if (removeError) console.warn("[menu-thumbnail] old pictures were not removed", removeError.message);
    }
    return { status: "captured", thumbnail };
  } catch (failure) {
    if (uploaded.length) await admin.storage.from(BUCKET).remove(uploaded).catch(() => undefined);
    await admin.from("menu_sites").update({ thumbnail_capture_started_at: null }).eq("id", menuSiteId);
    throw failure;
  } finally {
    await browser.close().catch(() => undefined);
  }
}
