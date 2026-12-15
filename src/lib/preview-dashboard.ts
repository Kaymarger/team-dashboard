import type { DashboardData } from "@/lib/dashboard";

/**
 * Local screenshot fixture only. Production never reads this: NODE_ENV is
 * production on Vercel, and the flag is not set there.
 */
export function previewDashboard(): DashboardData | null {
  if (process.env.NODE_ENV === "production") return null;
  if (process.env.DASHBOARD_PREVIEW !== "1") return null;

  return {
    sheetError: null,
    transactionsYtd: "85",
    teamVolume: "$90,696,373",
    away: [
      {
        agent: "Casey Archibald",
        start: "2026-12-12",
        end: "2026-12-18",
        range: "Dec 12–18, 2026",
        notes: "",
        status: "new",
        sheetRow: 2,
      },
      {
        agent: "Cassie Kang",
        start: "2026-12-20",
        end: "2026-12-24",
        range: "Dec 20–24, 2026",
        notes: "",
        status: "done",
        sheetRow: 3,
      },
    ],
    listingsError: null,
    dates: [
      {
        date: "Dec 16, 2026",
        title: "Team meeting",
        notes: "Bring listing updates",
        sortKey: "2026-12-16",
        when: "upcoming",
        sheetRow: 2,
      },
      {
        date: "Dec 19, 2026",
        title: "Dunbar open house",
        notes: "Saturday 2–4",
        sortKey: "2026-12-19",
        when: "upcoming",
        sheetRow: 3,
      },
      {
        date: "Jan 6, 2027",
        title: "Broker tour",
        notes: "West side",
        sortKey: "2027-01-06",
        when: "upcoming",
        sheetRow: 4,
      },
    ],
    listings: [
      { address: "104 3621 W 26th Ave, Vancouver", mls: "R3183291" },
      { address: "64 728 W 14th St, North Vancouver", mls: "R3181182" },
      { address: "1101 2077 Nelson St, Vancouver", mls: "R3175537" },
    ],
    listingFiles: [
      {
        address: "104 3621 W 26th Ave, Vancouver",
        mlsUrl: "https://example.com/mls/r3183291",
        strataUrl: "https://example.com/strata/dunbar",
        mediaUrl: "https://example.com/media/dunbar",
      },
      {
        address: "64 728 W 14th St, North Vancouver",
        mlsUrl: "https://example.com/mls/r3181182",
        strataUrl: "",
        mediaUrl: "https://example.com/media/noma",
      },
      {
        address: "1101 2077 Nelson St, Vancouver",
        mlsUrl: "https://example.com/mls/r3175537",
        strataUrl: "https://example.com/strata/nelson",
        mediaUrl: "https://example.com/media/nelson",
      },
    ],
    outstandingNotary: [],
    notaryOptions: [
      { address: "216 1777 W 7th Ave, Vancouver", side: "Buyer", agent: "Casey Archibald", client: "Lee", completionDate: "Dec 12, 2026" },
      { address: "1907 E 40th Ave, Vancouver", side: "Seller", agent: "Cassie Kang", client: "Nguyen", completionDate: "Dec 20, 2026" },
      { address: "90 Tidewater Way, Lions Bay", side: "Seller", agent: "Kevin Barrett", client: "Patel", completionDate: "Jan 8, 2027" },
      { address: "18 Maple St, Vancouver", side: "Buyer", agent: "Ann-Marie Copping", client: "Singh", completionDate: "Jan 15, 2027" },
      { address: "44 Oak St, Burnaby", side: "Seller", agent: "Doris Stratoberdha", client: "Chen", completionDate: "Jan 22, 2027" },
      { address: "9 Fir St, Vancouver", side: "Buyer", agent: "Chantel Machnik", client: "Ali", completionDate: "Feb 2, 2027" },
      { address: "2 Cedar Ave, Richmond", side: "Seller", agent: "Denisse Moran", client: "Brown", completionDate: "Feb 10, 2027" },
      { address: "Presale hold, Vancouver", side: "Buyer", agent: "Anastasiia Borovyk", client: "Kim", completionDate: "" },
    ],
    pendingSubjects: [
      { address: "Queens, Vancouver", agent: "Casey Archibald", subjectRemovalDate: "2026-11-13" },
      { address: "McMullen, Vancouver", agent: "Cassie Kang", subjectRemovalDate: "2026-12-05", notes: "SR extended" },
      { address: "103 108 W Esplanade, North Vancouver", agent: "Kevin Barrett", subjectRemovalDate: "2026-12-18" },
      { address: "9024 Riverside Dr, Whistler", agent: "Doris Stratoberdha", subjectRemovalDate: "2027-01-06" },
    ],
  };
}
