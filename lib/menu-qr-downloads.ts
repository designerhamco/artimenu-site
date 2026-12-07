export type MenuQrRoom = { id: string; name: string; emoji?: string };
export type MenuQrTable = {
  id: string;
  label: string;
  status: "active" | "disabled";
  qrPath: string;
  /** The floor-plan room the table belongs to; null when it is in no room (or rooms could not be read). */
  roomId: string | null;
};

export type MenuQrDownloadData = {
  menuSite: { id: string; name: string; slug: string; status: string };
  canDownloadRepresentativeQr: boolean;
  representativeQrDisabledReason: string | null;
  canManageTables: boolean;
  tableQrUnavailableReason: string | null;
  publicBaseUrl: string | null;
  /** Floor-plan rooms in their saved order (2026-12-07 QR dialog). Empty when the store has none. */
  rooms: MenuQrRoom[];
  tables: MenuQrTable[];
};

/** Tables that are in no room are shown last under this name. */
export const MENU_QR_NO_ROOM = "룸 미지정";
/** The name search shows only when a store has more tables than this. */
export const MENU_QR_SEARCH_MIN_TABLES = 12;

export type MenuQrGroup = { id: string | null; name: string; tables: MenuQrTable[] };

/**
 * Tables grouped by floor-plan room in the room order, then a 룸 미지정 group for tables in no room. Tables keep their
 * own order inside a group. A table pointing to a room that no longer exists counts as 룸 미지정.
 */
export function groupMenuQrTables(rooms: readonly MenuQrRoom[], tables: readonly MenuQrTable[]): MenuQrGroup[] {
  const known = new Set(rooms.map(room => room.id));
  const groups: MenuQrGroup[] = rooms.map(room => ({ id: room.id, name: room.name, tables: tables.filter(table => table.roomId === room.id) }));
  const loose = tables.filter(table => !table.roomId || !known.has(table.roomId));
  if (loose.length) groups.push({ id: null, name: MENU_QR_NO_ROOM, tables: loose });
  return groups;
}

/** Room tabs are only worth showing when the tables are spread over two groups or more. */
export function shouldShowMenuQrRooms(groups: readonly MenuQrGroup[]) {
  return groups.length > 1;
}

/** Case-insensitive, space-insensitive name match ("t 1" finds "T1"). */
export function matchesMenuQrSearch(label: string, query: string) {
  const needle = query.replace(/\s+/g, "").toLowerCase();
  return !needle || label.replace(/\s+/g, "").toLowerCase().includes(needle);
}

/**
 * A safe file or folder name: no path separators or characters Windows/macOS refuse, no control characters, single
 * spaces, at most 60 characters, never empty or only dots.
 */
export function sanitizeQrFileName(value: string, fallback = "QR") {
  const cleaned = value
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 60)
    .trim();
  return cleaned || fallback;
}

/** "arti-menu-{slug}-{room}-{table}-qr.png" for one table picture (room left out when there is none). */
export function buildTableQrFileName(slug: string, tableLabel: string, roomName?: string | null) {
  const parts = ["arti-menu", sanitizeQrFileName(slug, "menu"), roomName ? sanitizeQrFileName(roomName) : null, sanitizeQrFileName(tableLabel, "table")];
  return `${parts.filter(Boolean).join("-")}-qr.png`;
}

/** "arti-menu-{slug}-{전체|room}-qr-{n}개.zip". */
export function buildTableQrZipName(slug: string, scopeName: string, count: number) {
  return `arti-menu-${sanitizeQrFileName(slug, "menu")}-${sanitizeQrFileName(scopeName)}-qr-${count}개.zip`;
}

export type MenuQrZipEntry = { table: MenuQrTable; path: string };

/**
 * Paths inside the zip for the tables of one download. Every file name carries its room and table name
 * ("2층/2층_201.png"), so pictures stay recognisable after they are moved out of their folder. A download of every
 * room puts each room in its own folder; a single-room download has no folder. Names that end up equal after cleaning
 * (for example "A/1" and "A:1") get " (2)", " (3)" … so no picture overwrites another. Off (disabled) tables are left
 * out, as their QR cannot be downloaded one by one either.
 */
export function buildTableQrZipEntries(groups: readonly MenuQrGroup[], { folders }: { folders: boolean }): MenuQrZipEntry[] {
  const used = new Set<string>();
  const entries: MenuQrZipEntry[] = [];
  const named = groups.some(group => group.id !== null);
  for (const group of groups) {
    const room = sanitizeQrFileName(group.name);
    for (const table of group.tables) {
      if (table.status !== "active") continue;
      const base = named ? `${room}_${sanitizeQrFileName(table.label, "table")}` : sanitizeQrFileName(table.label, "table");
      const folder = folders && named ? `${room}/` : "";
      let path = `${folder}${base}.png`;
      for (let index = 2; used.has(path.toLowerCase()); index += 1) path = `${folder}${base} (${index}).png`;
      used.add(path.toLowerCase());
      entries.push({ table, path });
    }
  }
  return entries;
}
