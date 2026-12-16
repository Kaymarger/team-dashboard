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
        addedBy: "Kayla Gerak",
        sheetRow: 2,
      },
      {
        agent: "Cassie Kang",
        start: "2026-12-20",
        end: "2026-12-24",
        range: "Dec 20–24, 2026",
        notes: "",
        status: "done",
        addedBy: "",
        sheetRow: 3,
      },
    ],
    listingsError: null,
    dates: [
      {
        date: "Dec 16, 2026",
        title: "Team meeting",
        notes: "Bring listing updates",
        addedBy: "Casey Archibald",
        sortKey: "2026-12-16",
        when: "upcoming",
        sheetRow: 2,
      },
      {
        date: "Dec 19, 2026",
        title: "Dunbar open house",
        notes: "Saturday 2–4",
        addedBy: "",
        sortKey: "2026-12-19",
        when: "upcoming",
        sheetRow: 3,
      },
      {
        date: "Jan 6, 2027",
        title: "Broker tour",
        notes: "West side",
        addedBy: "",
        sortKey: "2027-01-06",
        when: "upcoming",
        sheetRow: 4,
      },
    ],
    listings: [
      { address: "104 3621 W 26th Ave, Vancouver", mls: "R3183291" },
      { address: "64 728 W 14th St, North Vancouver", mls: "R3181182" },
      { address: "1101 2077 Nelson St, Vancouver", mls: "R3175537" },
      { address: "12 1500 Howe St, Vancouver", mls: "R3171001" },
      { address: "408 1333 W Georgia St, Vancouver", mls: "R3171002" },
      { address: "2205 1028 Barclay St, Vancouver", mls: "R3171003" },
      { address: "9 888 W 16th Ave, Vancouver", mls: "R3171004" },
      { address: "1550 555 Jervis St, Vancouver", mls: "R3171005" },
      { address: "33 2100 Cornwall Ave, Vancouver", mls: "R3171006" },
      { address: "701 1488 Hornby St, Vancouver", mls: "R3171007" },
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
      {
        address: "12 1500 Howe St, Vancouver",
        mlsUrl: "https://example.com/mls/r3171001",
        strataUrl: "https://example.com/strata/howe",
        mediaUrl: "https://example.com/media/howe",
      },
      {
        address: "408 1333 W Georgia St, Vancouver",
        mlsUrl: "https://example.com/mls/r3171002",
        strataUrl: "",
        mediaUrl: "https://example.com/media/georgia",
      },
      {
        address: "2205 1028 Barclay St, Vancouver",
        mlsUrl: "https://example.com/mls/r3171003",
        strataUrl: "https://example.com/strata/barclay",
        mediaUrl: "https://example.com/media/barclay",
      },
      {
        address: "9 888 W 16th Ave, Vancouver",
        mlsUrl: "https://example.com/mls/r3171004",
        strataUrl: "https://example.com/strata/sixteenth",
        mediaUrl: "",
      },
      {
        address: "1550 555 Jervis St, Vancouver",
        mlsUrl: "https://example.com/mls/r3171005",
        strataUrl: "",
        mediaUrl: "https://example.com/media/jervis",
      },
      {
        address: "33 2100 Cornwall Ave, Vancouver",
        mlsUrl: "https://example.com/mls/r3171006",
        strataUrl: "https://example.com/strata/cornwall",
        mediaUrl: "https://example.com/media/cornwall",
      },
      {
        address: "701 1488 Hornby St, Vancouver",
        mlsUrl: "https://example.com/mls/r3171007",
        strataUrl: "https://example.com/strata/hornby",
        mediaUrl: "https://example.com/media/hornby",
      },
    ],
    outstandingNotary: [
      {
        address: "410 1234 Main St, Vancouver",
        side: "Buyer",
        closingDate: "Jan 20, 2027",
        buyerMissing: true,
        sellerMissing: false,
      },
      {
        address: "88 Seller Lane, Burnaby",
        side: "Seller",
        closingDate: "Feb 2, 2027",
        buyerMissing: false,
        sellerMissing: true,
      },
      {
        address: "5 Both Sides Ave, Vancouver",
        side: "Both",
        closingDate: "Feb 14, 2027",
        buyerMissing: true,
        sellerMissing: true,
      },
    ],
    notaryOptions: [
      { address: "216 1777 W 7th Ave, Vancouver", side: "Buyer", agent: "Casey Archibald", client: "Lee", completionDate: "Dec 12, 2026" },
      { address: "1907 E 40th Ave, Vancouver", side: "Seller", agent: "Cassie Kang", client: "Nguyen", completionDate: "Dec 20, 2026" },
      { address: "90 Tidewater Way, Lions Bay", side: "Seller", agent: "Kevin Barrett", client: "Patel", completionDate: "Jan 8, 2027" },
      { address: "18 Maple St, Vancouver", side: "Buyer", agent: "Ann-Marie Copping", client: "Singh", completionDate: "Jan 15, 2027" },
      { address: "44 Oak St, Burnaby", side: "Seller", agent: "Doris Stratoberdha", client: "Chen", completionDate: "Jan 22, 2027" },
      { address: "9 Fir St, Vancouver", side: "Buyer", agent: "Chantel Machnik", client: "Ali", completionDate: "Feb 2, 2027" },
      { address: "2 Cedar Ave, Richmond", side: "Seller", agent: "Denisse Moran", client: "Brown", completionDate: "Feb 10, 2027" },
      { address: "15 Spruce St, Vancouver", side: "Buyer", agent: "Casey Archibald", client: "Wong", completionDate: "Feb 18, 2027" },
      { address: "88 Alder St, Burnaby", side: "Seller", agent: "Cassie Kang", client: "Diaz", completionDate: "Feb 26, 2027" },
      { address: "3 Birch Ave, Richmond", side: "Buyer", agent: "Kevin Barrett", client: "Novak", completionDate: "Mar 4, 2027" },
      { address: "21 Pine St, Vancouver", side: "Seller", agent: "Doris Stratoberdha", client: "Ibrahim", completionDate: "Mar 12, 2027" },
      { address: "6 Hemlock Dr, North Vancouver", side: "Buyer", agent: "Chantel Machnik", client: "Sato", completionDate: "Mar 19, 2027" },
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
