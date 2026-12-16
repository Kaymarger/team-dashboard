import { normalizeHeader } from "@/lib/google-sheets";

export type ImportantDate = {
  date: string;
  title: string;
  notes: string;
  addedBy: string;
  sortKey: string | null;
  when: "upcoming" | "past" | "undated";
  /** 1-based sheet row. 0 means the row is not on the sheet yet. */
  sheetRow: number;
};

export type ListingFile = {
  address: string;
  mlsUrl: string;
  strataUrl: string;
  mediaUrl: string;
};

export type OutstandingNotary = {
  address: string;
  side: string;
  closingDate: string;
  buyerMissing: boolean;
  sellerMissing: boolean;
};

/** A deal on the read-only Notary Options tab. */
export type NotaryOption = {
  address: string;
  side: string;
  agent: string;
  client: string;
  completionDate: string;
};

export type PendingSubject = {
  address: string;
  agent: string;
  subjectRemovalDate: string;
  notes?: string;
  status?: string;
  detail?: string;
};

function objectsFrom(
  rows: string[][],
  expected: readonly string[],
): Record<string, string>[] {
  return indexedObjects(rows, expected).map((item) => item.record);
}

function indexedObjects(
  rows: string[][],
  expected: readonly string[],
): { sheetRow: number; record: Record<string, string> }[] {
  if (!rows.length) return [];
  const headers = rows[0].map((cell) => normalizeHeader(cell));
  const headerRow = expected.some((key) => headers.includes(key));
  const start = headerRow ? 1 : 0;
  const keys = headerRow ? headers : [...expected];
  const items: { sheetRow: number; record: Record<string, string> }[] = [];
  for (let index = start; index < rows.length; index += 1) {
    const row = rows[index] ?? [];
    if (!row.some((cell) => cell.trim())) continue;
    const record: Record<string, string> = {};
    keys.forEach((key, column) => {
      if (!key) return;
      record[key] = row[column]?.trim() ?? "";
    });
    items.push({ sheetRow: index + 1, record });
  }
  return items;
}

export function daysBetween(fromYmd: string, toYmd: string): number | null {
  const from = fromYmd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const to = toYmd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!from || !to) return null;
  const start = Date.UTC(Number(from[1]), Number(from[2]) - 1, Number(from[3]));
  const end = Date.UTC(Number(to[1]), Number(to[2]) - 1, Number(to[3]));
  return Math.round((end - start) / 86400000);
}

/** Short label such as Today, Tomorrow, or In 4 days. Past dates count backward. */
export function countdownLabel(target: string | null, today: string): string | null {
  if (!target) return null;
  const days = daysBetween(today, target);
  if (days === null) return null;
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days > 1) return `In ${days} days`;
  if (days === -1) return "1 day overdue";
  return `${Math.abs(days)} days overdue`;
}

export function vancouverToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Vancouver",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function ymd(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1990 || year > 2200) {
    return null;
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Calendar date as YYYY-MM-DD. Does not shift the day across time zones. */
export function parseSheetDate(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return ymd(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const ymdSlash = raw.match(/^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/);
  if (ymdSlash) return ymd(Number(ymdSlash[1]), Number(ymdSlash[2]), Number(ymdSlash[3]));
  const named = raw.match(
    /^([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/,
  );
  if (named) {
    const month = MONTHS[named[1].toLowerCase()];
    if (!month) return null;
    return ymd(Number(named[3]), month, Number(named[2]));
  }
  const dayFirst = raw.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\.?,?\s+(\d{4})$/);
  if (dayFirst) {
    const month = MONTHS[dayFirst[2].toLowerCase()];
    if (!month) return null;
    return ymd(Number(dayFirst[3]), month, Number(dayFirst[1]));
  }
  if (/^\d{5}$/.test(raw)) {
    const serial = Number(raw);
    if (serial >= 20000 && serial <= 80000) {
      const utc = new Date(Date.UTC(1899, 11, 30) + serial * 86400000);
      return ymd(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate());
    }
  }
  const slash = raw.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})$/);
  if (slash) {
    const year = slash[3].length === 2 ? 2000 + Number(slash[3]) : Number(slash[3]);
    let month = Number(slash[1]);
    let day = Number(slash[2]);
    if (month > 12 && day <= 12) {
      [month, day] = [day, month];
    }
    return ymd(year, month, day);
  }
  return null;
}

export function importantDatesFrom(rows: string[][], today = vancouverToday()): ImportantDate[] {
  const records = indexedObjects(rows, ["date", "title", "notes"]);
  const items = records
    .map(({ record: row, sheetRow }) => {
      const date = row.date ?? "";
      const title = row.title ?? "";
      const notes = row.notes ?? "";
      const addedBy = row.added_by ?? "";
      if (!date && !title && !notes) return null;
      const sortKey = parseSheetDate(date);
      const when: ImportantDate["when"] = !sortKey
        ? "undated"
        : sortKey >= today
          ? "upcoming"
          : "past";
      return { date, title, notes, addedBy, sortKey, when, sheetRow };
    })
    .filter((item): item is ImportantDate => Boolean(item));

  const rank = { upcoming: 0, undated: 1, past: 2 };
  return items.sort((a, b) => {
    if (rank[a.when] !== rank[b.when]) return rank[a.when] - rank[b.when];
    if (a.sortKey && b.sortKey && a.sortKey !== b.sortKey) {
      return a.when === "past" ? b.sortKey.localeCompare(a.sortKey) : a.sortKey.localeCompare(b.sortKey);
    }
    return a.title.localeCompare(b.title);
  });
}

export function statValueFrom(rows: string[][], key: string): string | null {
  const wanted = normalizeHeader(key);
  for (const row of rows) {
    for (let index = 0; index < row.length; index += 1) {
      if (normalizeHeader(row[index] ?? "") !== wanted) continue;
      const next = row.slice(index + 1).find((cell) => cell.trim());
      if (next) return next.trim();
    }
  }
  return null;
}

export function transactionsYtdFrom(rows: string[][]): string | null {
  return statValueFrom(rows, "transactions_ytd");
}

/** Whole dollars, like $90,696,373. A value that is not a number is returned as written. */
export function formatCurrency(raw: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[$,\s]/g, "").replace(/cad/gi, "");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return raw.trim();
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return raw.trim();
  const digits = Number.isInteger(value) ? 0 : 2;
  const formatted = new Intl.NumberFormat("en-CA", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
  return `$${formatted}`;
}

/** Compact display for large totals, such as $92.9M. The full amount stays available separately. */
export function formatCompactCurrency(raw: string | null): string | null {
  const full = formatCurrency(raw);
  if (!full) return null;
  const cleaned = full.replace(/[$,\s]/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return full;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || Math.abs(value) < 1_000_000) return full;
  const millions = value / 1_000_000;
  const digits = Math.abs(millions) >= 100 ? 0 : 1;
  return `$${millions.toFixed(digits)}M`;
}

export type AwayAgent = {
  agent: string;
  start: string;
  end: string;
  range: string;
  notes: string;
  status: string;
  addedBy: string;
  sheetRow: number;
};

const RANGE_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function addCalendarDays(ymdValue: string, days: number): string {
  const match = ymdValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return ymdValue;
  const utc = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days));
  return ymd(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate()) ?? ymdValue;
}

function prettyDate(value: string): string {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return value;
  const month = RANGE_MONTHS[Number(match[2]) - 1] ?? match[2];
  return `${month} ${Number(match[3])}, ${match[1]}`;
}

export function formatDateRange(start: string, end: string): string {
  if (start === end) return prettyDate(start);
  const startParts = start.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const endParts = end.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!startParts || !endParts) return `${prettyDate(start)} – ${prettyDate(end)}`;
  const startMonth = RANGE_MONTHS[Number(startParts[2]) - 1] ?? startParts[2];
  const endMonth = RANGE_MONTHS[Number(endParts[2]) - 1] ?? endParts[2];
  if (startParts[1] === endParts[1] && startParts[2] === endParts[2]) {
    return `${startMonth} ${Number(startParts[3])}–${Number(endParts[3])}, ${startParts[1]}`;
  }
  if (startParts[1] === endParts[1]) {
    return `${startMonth} ${Number(startParts[3])} – ${endMonth} ${Number(endParts[3])}, ${startParts[1]}`;
  }
  return `${prettyDate(start)} – ${prettyDate(end)}`;
}

/** Vacations that overlap today through the next `windowDays` days, Vancouver calendar. */
export function awayAgentsFrom(
  rows: string[][],
  today = vancouverToday(),
  windowDays = 14,
): AwayAgent[] {
  const windowEnd = addCalendarDays(today, windowDays);
  const people = indexedObjects(rows, ["timestamp", "agent", "start_date", "end_date", "notes", "status"])
    .map(({ record: row, sheetRow }) => {
      const agent = (row.agent ?? "").trim();
      if (!agent) return null;
      let start = parseSheetDate(row.start_date ?? "");
      let end = parseSheetDate(row.end_date ?? "");
      if (!start && end) start = end;
      if (start && !end) end = start;
      if (!start || !end) return null;
      if (end < start) [start, end] = [end, start];
      if (end < today || start > windowEnd) return null;
      return {
        agent,
        start,
        end,
        range: formatDateRange(start, end),
        notes: row.notes ?? "",
        status: row.status ?? "",
        addedBy: row.added_by ?? "",
        sheetRow,
      };
    })
    .filter((item): item is AwayAgent => Boolean(item));

  return people.sort((a, b) => a.start.localeCompare(b.start) || a.agent.localeCompare(b.agent));
}

/** Every vacation that has not already ended, so the page can edit later trips too. */
export function openVacationsFrom(rows: string[][], today = vancouverToday()): AwayAgent[] {
  return awayAgentsFrom(rows, today, 3650);
}

export function listingFilesFrom(rows: string[][]): ListingFile[] {
  return objectsFrom(rows, ["address", "mls_url", "strata_url", "media_url"])
    .filter((row) => row.address)
    .map((row) => ({
      address: row.address,
      mlsUrl: row.mls_url ?? "",
      strataUrl: row.strata_url ?? "",
      mediaUrl: row.media_url ?? "",
    }));
}

const ADDRESS_KEYS = ["address", "property", "property_address", "deal"];
const COMPLETION_KEYS = ["completion_date", "completion", "completiondate", "closing_date", "closing"];
const SIDE_KEYS = ["side"];
const AGENT_KEYS = ["agent"];
const CLIENT_KEYS = ["client", "client_name", "clients"];

function columnIndex(headers: string[], keys: readonly string[]): number {
  const normalized = headers.map((cell) => normalizeHeader(cell));
  for (const key of keys) {
    const index = normalized.indexOf(key);
    if (index >= 0) return index;
  }
  return -1;
}

function cell(row: string[], index: number): string {
  if (index < 0) return "";
  return row[index]?.trim() ?? "";
}

/**
 * Notary Options is read-only. Address plus a completion date are taken from
 * the header row. "Completion Date" and "completion" both match.
 */
export function notaryOptionsFrom(rows: string[][]): NotaryOption[] {
  if (!rows.length) return [];
  const headers = rows[0] ?? [];
  const addressIdx = columnIndex(headers, ADDRESS_KEYS);
  const dateIdx = columnIndex(headers, COMPLETION_KEYS);
  const headerRow = addressIdx >= 0 || dateIdx >= 0;
  const data = headerRow ? rows.slice(1) : rows;
  const addressAt = headerRow ? addressIdx : 0;
  const dateAt = headerRow ? dateIdx : 1;
  const sideAt = headerRow ? columnIndex(headers, SIDE_KEYS) : -1;
  const agentAt = headerRow ? columnIndex(headers, AGENT_KEYS) : -1;
  const clientAt = headerRow ? columnIndex(headers, CLIENT_KEYS) : -1;

  return data
    .map((row) => ({
      address: cell(row, addressAt),
      side: cell(row, sideAt),
      agent: cell(row, agentAt),
      client: cell(row, clientAt),
      completionDate: cell(row, dateAt),
    }))
    .filter((row) => row.address || row.completionDate);
}

function textSaysMissing(value: string): boolean | null {
  const cleaned = value.trim().toLowerCase();
  if (!cleaned) return null;
  if (["missing", "outstanding", "yes", "y", "true", "x", "needed"].includes(cleaned)) return true;
  if (["no", "n", "false", "complete", "completed", "done", "received"].includes(cleaned)) return false;
  return null;
}

function notarySidesFrom(row: Record<string, string>): { buyerMissing: boolean; sellerMissing: boolean } {
  const side = (row.side ?? "").toLowerCase();
  let buyer = false;
  let seller = false;
  if (/both|buyer\s*(?:&|and|\/|,)\s*seller|seller\s*(?:&|and|\/|,)\s*buyer/.test(side)) {
    buyer = true;
    seller = true;
  } else {
    if (side.includes("buyer")) buyer = true;
    if (side.includes("seller")) seller = true;
  }

  const buyerKeys = Object.keys(row).filter((key) => key.includes("buyer") && !key.includes("seller"));
  const sellerKeys = Object.keys(row).filter((key) => key.includes("seller") && !key.includes("buyer"));
  const fromColumns = (keys: string[]): boolean | null => {
    if (!keys.length) return null;
    let missing = false;
    let filled = false;
    for (const key of keys) {
      const value = row[key] ?? "";
      const flag = textSaysMissing(value);
      if (flag === true || !value.trim()) missing = true;
      else if (flag === false) filled = true;
      else filled = true;
    }
    if (filled && !missing) return false;
    return missing;
  };
  const buyerColumn = fromColumns(buyerKeys);
  const sellerColumn = fromColumns(sellerKeys);
  if (buyerColumn !== null) buyer = buyerColumn;
  if (sellerColumn !== null) seller = sellerColumn;
  if (!buyer && !seller) {
    buyer = true;
    seller = true;
  }
  return { buyerMissing: buyer, sellerMissing: seller };
}

export function outstandingNotaryFrom(rows: string[][]): OutstandingNotary[] {
  return indexedObjects(rows, ["address", "side", "closing_date"])
    .map(({ record: row }) => ({
      address: row.address ?? "",
      side: row.side ?? "",
      closingDate: row.closing_date ?? "",
      ...notarySidesFrom(row),
    }))
    .filter((row) => row.address || row.side || row.closingDate);
}

export function pendingSubjectsFrom(rows: string[][]): PendingSubject[] {
  return objectsFrom(rows, ["address", "agent", "subject_removal_date", "notes", "status"])
    .filter((row) => row.address)
    .map((row) => ({
      address: row.address,
      agent: row.agent ?? "",
      subjectRemovalDate: row.subject_removal_date ?? "",
      notes: row.notes ?? row.note ?? "",
      status: row.status ?? "",
      detail: Object.values(row).join(" "),
    }));
}

export function pendingMentionsExtend(row: Pick<PendingSubject, "address" | "agent" | "subjectRemovalDate" | "notes" | "status" | "detail">): boolean {
  return [row.detail, row.notes, row.status, row.address, row.agent, row.subjectRemovalDate]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes("extend");
}

/** Past subject-removal rows stay hidden unless the row is marked extended. */
export function shownPendingSubjects(rows: PendingSubject[], today: string): PendingSubject[] {
  return rows.filter((row) => {
    const key = parseSheetDate(row.subjectRemovalDate);
    if (!key || key >= today) return true;
    return pendingMentionsExtend(row);
  });
}

export function vancouverTimestamp(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Vancouver",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
}
