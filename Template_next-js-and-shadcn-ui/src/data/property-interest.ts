/** V1 mock — listing rail + workspace (Rancho Mission / Mission Center reference cards). */

export type PropIntUnit = {
  id: string;
  label: string;
  beds: number;
  baths: number;
};

export type PropertyInterestRow = {
  id: string;
  name: string;
  address: string;
  locality: string;
  listPrice: string;
  beds: number;
  baths: number;
  sqft: number;
  agentName: string;
  agentTitle: string;
  badges: string[];
  listingCaption: string;
  /** e.g. `1 bd | 1 ba | 667 sqft | House for sale` */
  specsLine: string;
  brokerage: string;
  photoLayout: "hero" | "grid";
  heroImage: string;
  gallery: string[];
  units: PropIntUnit[];
};

export type SuiteTabId = "suite" | "lease" | "property" | "maintenance" | "marketing";

export type SuiteDetail = {
  id: string;
  title: string;
  subtitle: string;
  suiteNumber: string;
  areaSqft: string;
  defaultRent: string;
  propertyType: string;
  parking: string;
  insuranceExpiration: string;
  violations: string;
  camPct: string;
  keypad: boolean;
  elevator: boolean;
  mobileHome: boolean;
  siteNotesCollapsed: boolean;
  marketingBlurb: string;
  amenities: string[];
  photos: string[];
  slideGradients: string[];
};

/** Unsplash mock photos — internal / demo use only (`images.unsplash.com`). */
const imgPool =
  "https://images.unsplash.com/photo-1576610613826-53f1bc6256a0?auto=format&fit=crop&w=1200&q=80";
const imgBuildingA =
  "https://images.unsplash.com/photo-1486406146926-c627a92ad188?auto=format&fit=crop&w=1200&q=80";
const imgBuildingB =
  "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80";
const imgKitchen =
  "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=1200&q=80";
const imgLiving =
  "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80";
const imgAlt =
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80";
const imgAlt2 =
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80";

function mockUnit(id: string, label: string, beds: number, baths: number): PropIntUnit {
  return { id, label, beds, baths };
}

/** City only (drops state + ZIP) — e.g. `…, San Diego`. */
export function listingAddressLine(p: PropertyInterestRow): string {
  const cityOnly = p.locality.replace(/,\s*[A-Z]{2}(\s+\d{5}(-\d{4})?)?\s*$/i, "").trim();
  return `${p.address}, ${cityOnly}`;
}

/** Reference row + extras for a long rail list (all hero carousel). */
export const PROPERTY_INTEREST_PROPERTIES: PropertyInterestRow[] = [
  {
    id: "pi-mission-center-p",
    name: "7970 Mission Center Ct Unit P",
    address: "7970 Mission Center Ct Unit P",
    locality: "San Diego, CA 92108",
    listPrice: "$345,000",
    beds: 0,
    baths: 1,
    sqft: 506,
    agentName: "Arcadia",
    agentTitle: "Listing office",
    badges: [],
    listingCaption: "Sparkling pool",
    specsLine: "Studio | 1 ba | 506 sqft | Condo for sale",
    brokerage: "ARCADIA MORTGAGE & R.E GROUP",
    photoLayout: "hero",
    /* Same URLs as listing #3 (Rancho 59) so the first hero matches a known-good set. */
    heroImage: imgLiving,
    gallery: [imgLiving, imgPool, imgKitchen],
    units: [mockUnit("pi-mission-center-p-main", "Unit P", 0, 1)],
  },
  {
    id: "pi-rancho-101",
    name: "6255 Rancho Mission Rd Unit 101",
    address: "6255 Rancho Mission Rd Unit 101",
    locality: "San Diego, CA 92108",
    listPrice: "$348,000",
    beds: 1,
    baths: 1,
    sqft: 667,
    agentName: "Redfin",
    agentTitle: "Listing office",
    badges: [],
    listingCaption: "Price increase: $19,112 (5/12)",
    specsLine: "1 bd | 1 ba | 667 sqft | House for sale",
    brokerage: "REDFIN CORPORATION",
    photoLayout: "hero",
    heroImage: imgBuildingB,
    gallery: [imgBuildingB, imgBuildingA, imgLiving],
    units: [mockUnit("pi-rancho-101-main", "Unit 101", 1, 1)],
  },
  {
    id: "pi-rancho-59",
    name: "5918 Rancho Mission Rd Unit 59",
    address: "5918 Rancho Mission Rd Unit 59",
    locality: "San Diego, CA 92108",
    listPrice: "$349,999",
    beds: 1,
    baths: 1,
    sqft: 530,
    agentName: "eXp Southern CA",
    agentTitle: "Listing office",
    badges: [],
    listingCaption: "Price cut: $20,000 (4/21)",
    specsLine: "1 bd | 1 ba | 530 sqft | Condo for sale",
    brokerage: "EXP REALTY OF SOUTHERN CALIFORNIA, INC.",
    photoLayout: "hero",
    heroImage: imgLiving,
    gallery: [imgLiving, imgPool, imgKitchen],
    units: [mockUnit("pi-rancho-59-main", "Unit 59", 1, 1)],
  },
  {
    id: "pi-rancho-58",
    name: "5918 Rancho Mission Rd Unit 58",
    address: "5918 Rancho Mission Rd Unit 58",
    locality: "San Diego, CA 92108",
    listPrice: "$339,500",
    beds: 1,
    baths: 1,
    sqft: 530,
    agentName: "eXp Southern CA",
    agentTitle: "Listing office",
    badges: [],
    listingCaption: "New this week",
    specsLine: "1 bd | 1 ba | 530 sqft | Condo for sale",
    brokerage: "EXP REALTY OF SOUTHERN CALIFORNIA, INC.",
    photoLayout: "hero",
    heroImage: imgAlt,
    gallery: [imgAlt, imgKitchen, imgPool],
    units: [mockUnit("pi-rancho-58-main", "Unit 58", 1, 1)],
  },
  {
    id: "pi-mission-center-q",
    name: "7970 Mission Center Ct Unit Q",
    address: "7970 Mission Center Ct Unit Q",
    locality: "San Diego, CA 92108",
    listPrice: "$352,000",
    beds: 0,
    baths: 1,
    sqft: 506,
    agentName: "Arcadia",
    agentTitle: "Listing office",
    badges: [],
    listingCaption: "Corner studio",
    specsLine: "Studio | 1 ba | 506 sqft | Condo for sale",
    brokerage: "ARCADIA MORTGAGE & R.E GROUP",
    photoLayout: "hero",
    heroImage: imgAlt2,
    gallery: [imgAlt2, imgPool, imgLiving],
    units: [mockUnit("pi-mission-center-q-main", "Unit Q", 0, 1)],
  },
  {
    id: "pi-rancho-102",
    name: "6255 Rancho Mission Rd Unit 102",
    address: "6255 Rancho Mission Rd Unit 102",
    locality: "San Diego, CA 92108",
    listPrice: "$355,000",
    beds: 1,
    baths: 1,
    sqft: 667,
    agentName: "Redfin",
    agentTitle: "Listing office",
    badges: [],
    listingCaption: "Updated baths",
    specsLine: "1 bd | 1 ba | 667 sqft | House for sale",
    brokerage: "REDFIN CORPORATION",
    photoLayout: "hero",
    heroImage: imgPool,
    gallery: [imgPool, imgAlt, imgKitchen],
    units: [mockUnit("pi-rancho-102-main", "Unit 102", 1, 1)],
  },
  {
    id: "pi-rancho-60",
    name: "5918 Rancho Mission Rd Unit 60",
    address: "5918 Rancho Mission Rd Unit 60",
    locality: "San Diego, CA 92108",
    listPrice: "$347,500",
    beds: 1,
    baths: 1,
    sqft: 530,
    agentName: "eXp Southern CA",
    agentTitle: "Listing office",
    badges: [],
    listingCaption: "Balcony",
    specsLine: "1 bd | 1 ba | 530 sqft | Condo for sale",
    brokerage: "EXP REALTY OF SOUTHERN CALIFORNIA, INC.",
    photoLayout: "hero",
    heroImage: imgKitchen,
    gallery: [imgKitchen, imgLiving, imgAlt2],
    units: [mockUnit("pi-rancho-60-main", "Unit 60", 1, 1)],
  },
  {
    id: "pi-mission-center-r",
    name: "7970 Mission Center Ct Unit R",
    address: "7970 Mission Center Ct Unit R",
    locality: "San Diego, CA 92108",
    listPrice: "$341,000",
    beds: 0,
    baths: 1,
    sqft: 506,
    agentName: "Arcadia",
    agentTitle: "Listing office",
    badges: [],
    listingCaption: "Investor friendly",
    specsLine: "Studio | 1 ba | 506 sqft | Condo for sale",
    brokerage: "ARCADIA MORTGAGE & R.E GROUP",
    photoLayout: "hero",
    heroImage: imgLiving,
    gallery: [imgLiving, imgAlt, imgPool],
    units: [mockUnit("pi-mission-center-r-main", "Unit R", 0, 1)],
  },
];

const FALLBACK_GRADIENTS = [
  "linear-gradient(135deg, #33475b 0%, #516f8f 50%, #cbd6e2 100%)",
  "linear-gradient(145deg, #00a4bd33 0%, #2d3e50 55%, #eaf0f6 100%)",
];

function buildSuite(unit: PropIntUnit, property: PropertyInterestRow): SuiteDetail {
  const isHouse = property.specsLine.toLowerCase().includes("house");
  return {
    id: unit.id,
    title: property.address,
    subtitle: `${property.locality} · ${property.listPrice}`,
    suiteNumber: "MLS #ND-10482",
    areaSqft: property.sqft.toLocaleString(),
    defaultRent: property.listPrice,
    propertyType: isHouse ? "Single-family" : "Condominium",
    parking: "Assigned / guest",
    insuranceExpiration: "—",
    violations: "0",
    camPct: "HOA TBD",
    keypad: true,
    elevator: false,
    mobileHome: false,
    siteNotesCollapsed: true,
    marketingBlurb: `${property.specsLine}. ${property.listingCaption} — Nexis mock copy for Mission Valley–area listings.`,
    amenities: [
      "In-unit laundry hookups",
      "Community pool",
      "Balcony / patio",
      "Gated parking",
      "HOA managed exterior",
      "Pet-friendly (verify)",
    ],
    photos: property.gallery.length ? property.gallery : [property.heroImage],
    slideGradients: FALLBACK_GRADIENTS,
  };
}

export function resolveSuiteDetail(unit: PropIntUnit, property: PropertyInterestRow): SuiteDetail {
  return buildSuite(unit, property);
}
