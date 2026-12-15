import { NextResponse } from "next/server";
import { readTabs, tabs } from "@/config/sheets";
import { readTabRows, requireSheetId, SheetError } from "@/lib/google-sheets";
import {
  importantDatesFrom,
  listingFilesFrom,
  notaryOptionsFrom,
  openVacationsFrom,
  outstandingNotaryFrom,
  pendingSubjectsFrom,
  statValueFrom,
} from "@/lib/sheet-tables";

export const dynamic = "force-dynamic";

/** Temporary preview-only loader check. Counts and the two stat cells, no row contents. */
export async function GET() {
  if (process.env.VERCEL_ENV !== "preview") {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  try {
    const id = requireSheetId();
    const tables = await readTabRows(id, readTabs);
    const pending = pendingSubjectsFrom(tables.get(tabs.pendingSubjects) ?? []);
    const outstanding = outstandingNotaryFrom(tables.get(tabs.outstandingNotary) ?? []);
    const options = notaryOptionsFrom(tables.get(tabs.notaryOptions) ?? []);
    const files = listingFilesFrom(tables.get(tabs.listingFiles) ?? []);
    const dates = importantDatesFrom(tables.get(tabs.importantDates) ?? []);
    const vacations = openVacationsFrom(tables.get(tabs.vacation) ?? []);
    return NextResponse.json({
      transactionsYtd: statValueFrom(tables.get(tabs.stats) ?? [], "transactions_ytd"),
      teamVolumeYtd: statValueFrom(tables.get(tabs.stats) ?? [], "team_volume_ytd"),
      pendingSubjects: pending.length,
      outstandingNotary: outstanding.length,
      notaryOptions: options.length,
      listingFiles: files.length,
      importantDates: dates.length,
      openVacations: vacations.length,
    });
  } catch (error) {
    const message =
      error instanceof SheetError || error instanceof Error
        ? error.message
        : "The sheet could not be read.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
