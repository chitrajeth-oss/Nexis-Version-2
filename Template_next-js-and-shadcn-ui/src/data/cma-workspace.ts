export interface CmaCloseRow {
  id: string;
  address: string;
  /** Shown after address, e.g. "0.7 mi" */
  distanceLabel: string;
  soldDate: string;
  beds: number;
  baths: number;
  sqft: number;
  price: number;
  /** Same as distance in mock (Δ mi column) */
  deltaMi: number;
}

export interface CmaWorkspaceModel {
  id: string;
  sidebarLabel: string;
  /** Page eyebrow / context */
  clientLine: string;
  propertyLine: string;
  /** Lead id for “Back to conversation” */
  backLeadId: string;
  adjusted: {
    title: string;
    sub: string;
    band: string;
    body: string;
    footer: string;
  };
  snippet: {
    title: string;
    sub: string;
    boxTitle: string;
    bullets: string[];
  };
  table: {
    title: string;
    sub: string;
    closes: CmaCloseRow[];
    averageLabel: string;
    averagePrice: number;
  };
}

const fmtMoney = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function formatCmaPrice(n: number) {
  return fmtMoney(n);
}

export const CMA_WORKSPACE_HAWTHORNE: CmaWorkspaceModel = {
  id: "hawthorne",
  sidebarLabel: "Taylor — Hawthorne Pl",
  clientLine: "For Taylor Kim — synthesized guidance only — integrations intentionally omitted.",
  propertyLine: "1842 Hawthorne Pl • Laurelhurst, Portland",
  backLeadId: "9",
  adjusted: {
    title: "Adjusted range",
    sub: "Rough client-facing envelope",
    band: "$1.38M — $1.46M adjusted for condition + yard premiums",
    body: "Seller motivation moderate; fenced rear yard aligns with comps under contract last 45 days.",
    footer: "Median comp $1,428,333",
  },
  snippet: {
    title: "Client-ready CMA snippet",
    sub: "Copy/paste teaser block — expandable layout later.",
    boxTitle: "Neighbourhood recap",
    bullets: [
      "Hawthorne micro-pocket trades inside a disciplined $1.38m — $1.46m adjusted for condition + yard premiums band.",
      "Walkability + fenced yards command ~1–3% uplift vs trims lacking pet amenities.",
      "Strategy: pairing weekend showing with underwriting clarity keeps seriousness high.",
    ],
  },
  table: {
    title: "Comparable closes",
    sub: "Radius-weighted mocks — spreadsheet export not wired.",
    averageLabel: "Illustrative average",
    averagePrice: 1428333,
    closes: [
      {
        id: "cc1",
        address: "612 NE Brazee St",
        distanceLabel: "0.7 mi",
        soldDate: "2026-03-29",
        beds: 3,
        baths: 2,
        sqft: 2140,
        price: 1415000,
        deltaMi: 0.7,
      },
      {
        id: "cc2",
        address: "1915 NE Hancock St",
        distanceLabel: "0.9 mi",
        soldDate: "2026-04-06",
        beds: 3,
        baths: 2,
        sqft: 2260,
        price: 1398000,
        deltaMi: 0.9,
      },
      {
        id: "cc3",
        address: "2235 NE Brazee St",
        distanceLabel: "1.1 mi",
        soldDate: "2026-04-27",
        beds: 4,
        baths: 2,
        sqft: 2390,
        price: 1472000,
        deltaMi: 1.1,
      },
    ],
  },
};

const workspaces: Record<string, CmaWorkspaceModel> = {
  hawthorne: CMA_WORKSPACE_HAWTHORNE,
};

export function getCmaWorkspace(id?: string | null): CmaWorkspaceModel {
  if (id && workspaces[id]) return workspaces[id];
  return CMA_WORKSPACE_HAWTHORNE;
}
