"use server";

import { cookies } from "next/headers";
import { isAgent } from "@/config/agents";
import { tabs } from "@/config/sheets";
import { TEAM_SESSION_COOKIE, isValidSession, teamPassword } from "@/lib/auth";
import {
  appendNamedRows,
  deleteSheetRow,
  ensureNamedColumns,
  patchNamedRow,
  readTabRows,
  requireSheetId,
  rowNumberFromRange,
  SheetError,
} from "@/lib/google-sheets";
import {
  importantDatesFrom,
  openVacationsFrom,
  parseSheetDate,
  vancouverTimestamp,
} from "@/lib/sheet-tables";

export type EditResult =
  | { ok: true; sheetRow: number; message: string }
  | { ok: false; message: string };

async function denied(): Promise<string | null> {
  const password = teamPassword();
  if (!password) return "Sign-in is not set up yet.";
  const token = (await cookies()).get(TEAM_SESSION_COOKIE)?.value;
  if (!isValidSession(token, password)) return "Sign in required.";
  return null;
}

function fail(error: unknown): EditResult {
  const message =
    error instanceof SheetError || error instanceof Error
      ? error.message
      : "The sheet could not be updated.";
  return { ok: false, message };
}

function cleanDate(value: string): string | null {
  const parsed = parseSheetDate(value.trim());
  return parsed;
}

export async function saveImportantDate(input: {
  sheetRow: number;
  date: string;
  title: string;
  notes: string;
  addedBy: string;
  originalDate: string;
  originalTitle: string;
}): Promise<EditResult> {
  const block = await denied();
  if (block) return { ok: false, message: block };
  const title = input.title.trim().slice(0, 200);
  const notes = input.notes.trim().slice(0, 2000);
  const addedBy = input.addedBy.trim();
  const date = cleanDate(input.date);
  if (!title) return { ok: false, message: "Enter a title." };
  if (!date) return { ok: false, message: "Enter a date." };
  if (!isAgent(addedBy)) return { ok: false, message: "Choose who added this." };
  const dateHeaders = ["date", "title", "notes", "added_by", "status"] as const;
  try {
    if (input.sheetRow > 0) {
      const id = requireSheetId();
      const tables = await readTabRows(id, [tabs.importantDates]);
      const current = importantDatesFrom(tables.get(tabs.importantDates) ?? []).find(
        (row) => row.sheetRow === input.sheetRow,
      );
      if (!current || current.date !== input.originalDate || current.title !== input.originalTitle) {
        return { ok: false, message: "That date changed. Refresh and try again." };
      }
      await ensureNamedColumns(tabs.importantDates, dateHeaders);
      await patchNamedRow(tabs.importantDates, input.sheetRow, {
        date,
        title,
        notes,
        added_by: addedBy,
      });
      return { ok: true, sheetRow: input.sheetRow, message: "Date updated." };
    }
    const range = await appendNamedRows(tabs.importantDates, dateHeaders, [
      { date, title, notes, added_by: addedBy, status: "new" },
    ]);
    const sheetRow = rowNumberFromRange(range) ?? 0;
    return { ok: true, sheetRow, message: "Date added." };
  } catch (error) {
    return fail(error);
  }
}

export async function removeImportantDate(input: {
  sheetRow: number;
  originalDate: string;
  originalTitle: string;
}): Promise<EditResult> {
  const block = await denied();
  if (block) return { ok: false, message: block };
  try {
    const id = requireSheetId();
    const tables = await readTabRows(id, [tabs.importantDates]);
    const current = importantDatesFrom(tables.get(tabs.importantDates) ?? []).find(
      (row) => row.sheetRow === input.sheetRow,
    );
    if (!current || current.date !== input.originalDate || current.title !== input.originalTitle) {
      return { ok: false, message: "That date changed. Refresh and try again." };
    }
    await deleteSheetRow(tabs.importantDates, input.sheetRow);
    return { ok: true, sheetRow: input.sheetRow, message: "Date removed." };
  } catch (error) {
    return fail(error);
  }
}

export async function saveVacation(input: {
  sheetRow: number;
  agent: string;
  start: string;
  end: string;
  notes: string;
  addedBy: string;
  originalAgent: string;
  originalStart: string;
  originalEnd: string;
}): Promise<EditResult> {
  const block = await denied();
  if (block) return { ok: false, message: block };
  if (!isAgent(input.agent)) return { ok: false, message: "Choose an agent." };
  const addedBy = input.addedBy.trim();
  if (!isAgent(addedBy)) return { ok: false, message: "Choose who added this." };
  const start = cleanDate(input.start);
  const end = cleanDate(input.end);
  const notes = input.notes.trim().slice(0, 2000);
  if (!start || !end) return { ok: false, message: "Enter the start and end dates." };
  if (end < start) return { ok: false, message: "The end date is before the start date." };
  try {
    if (input.sheetRow > 0) {
      const id = requireSheetId();
      const tables = await readTabRows(id, [tabs.vacation]);
      const current = openVacationsFrom(tables.get(tabs.vacation) ?? []).find(
        (row) => row.sheetRow === input.sheetRow,
      );
      if (
        !current ||
        current.agent !== input.originalAgent ||
        current.start !== input.originalStart ||
        current.end !== input.originalEnd
      ) {
        return { ok: false, message: "That vacation changed. Refresh and try again." };
      }
      await ensureNamedColumns(tabs.vacation, [
        "timestamp",
        "agent",
        "start_date",
        "end_date",
        "notes",
        "status",
        "added_by",
      ]);
      await patchNamedRow(tabs.vacation, input.sheetRow, {
        agent: input.agent,
        start_date: start,
        end_date: end,
        notes,
        added_by: addedBy,
      });
      return { ok: true, sheetRow: input.sheetRow, message: "Vacation updated." };
    }
    const range = await appendNamedRows(
      tabs.vacation,
      ["timestamp", "agent", "start_date", "end_date", "notes", "status", "added_by"],
      [
        {
          timestamp: vancouverTimestamp(),
          agent: input.agent,
          start_date: start,
          end_date: end,
          notes,
          status: "new",
          added_by: addedBy,
        },
      ],
    );
    return {
      ok: true,
      sheetRow: rowNumberFromRange(range) ?? 0,
      message: "Vacation added.",
    };
  } catch (error) {
    return fail(error);
  }
}

export async function removeVacation(input: {
  sheetRow: number;
  originalAgent: string;
  originalStart: string;
  originalEnd: string;
}): Promise<EditResult> {
  const block = await denied();
  if (block) return { ok: false, message: block };
  try {
    const id = requireSheetId();
    const tables = await readTabRows(id, [tabs.vacation]);
    const current = openVacationsFrom(tables.get(tabs.vacation) ?? []).find(
      (row) => row.sheetRow === input.sheetRow,
    );
    if (
      !current ||
      current.agent !== input.originalAgent ||
      current.start !== input.originalStart ||
      current.end !== input.originalEnd
    ) {
      return { ok: false, message: "That vacation changed. Refresh and try again." };
    }
    await deleteSheetRow(tabs.vacation, input.sheetRow);
    return { ok: true, sheetRow: input.sheetRow, message: "Vacation removed." };
  } catch (error) {
    return fail(error);
  }
}
