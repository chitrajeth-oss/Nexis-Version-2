"use client";

import { useMemo, useState } from "react";

import {
  PROPERTY_INTEREST_PROPERTIES,
  listingAddressLine,
  type PropertyInterestRow,
  type SuiteDetail,
  type SuiteTabId,
  resolveSuiteDetail,
} from "@/data/property-interest";
import { NexisV1PreviewSurface } from "@/components/nexis/nexis-v1-preview-surface";

function IconDots() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="12" cy="5" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="12" cy="19" r="2" />
    </svg>
  );
}

function IconEllipsisH({ className }: { className?: string }) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  );
}

function IconChevron({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={`nexis-prop-int__chev${open ? " nexis-prop-int__chev--open" : ""}`}
      aria-hidden
    >
      <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" strokeLinecap="round" />
    </svg>
  );
}

function IconHeartLike({ filled }: { filled: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden className="nexis-prop-int__heart-svg">
      <path
        d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
        fill={filled ? "rgba(0, 164, 189, 0.35)" : "none"}
        stroke="currentColor"
        strokeWidth="2.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const TABS: { id: SuiteTabId; label: string }[] = [
  { id: "suite", label: "Suite" },
  { id: "lease", label: "Lease" },
  { id: "property", label: "Property" },
  { id: "maintenance", label: "Maintenance" },
  { id: "marketing", label: "Marketing" },
];

const defaultProperty = PROPERTY_INTEREST_PROPERTIES[0]!;

function listingSlides(p: PropertyInterestRow): string[] {
  const g = p.gallery.length ? p.gallery : [p.heroImage];
  const merged = [p.heroImage, ...g.filter((url) => url !== p.heroImage)];
  return merged.length ? merged : [p.heroImage];
}

function PropListingCard({
  property: p,
  active,
  listIndex,
  onSelect,
}: {
  property: PropertyInterestRow;
  active: boolean;
  /** Used for eager-loading above-the-fold thumbnails. */
  listIndex: number;
  onSelect: () => void;
}) {
  const slides = useMemo(() => listingSlides(p), [p.id]);
  const [imgSlide, setImgSlide] = useState(0);
  const [liked, setLiked] = useState(false);
  const n = p.photoLayout === "grid" ? 1 : slides.length;
  const gridImgs = (() => {
    const g = [...p.gallery];
    while (g.length < 4) g.push(g[g.length - 1] ?? p.heroImage);
    return g.slice(0, 4);
  })();

  return (
    <div
      role="button"
      tabIndex={0}
      className={`nexis-prop-int__listing-card${active ? " nexis-prop-int__listing-card--active" : ""}`}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      aria-current={active ? "true" : undefined}
    >
      <div className="nexis-prop-int__listing-photo">
        {p.photoLayout === "grid" ? (
          <div className="nexis-prop-int__listing-photo-grid" aria-hidden>
            {gridImgs.map((src, i) => (
              <img
                key={i}
                src={src}
                alt=""
                referrerPolicy="no-referrer"
                loading={listIndex < 2 ? "eager" : "lazy"}
                decoding="async"
              />
            ))}
          </div>
        ) : (
          <img
            src={slides[imgSlide % slides.length]!}
            alt=""
            referrerPolicy="no-referrer"
            loading={listIndex < 2 ? "eager" : "lazy"}
            decoding="async"
          />
        )}
        <div className="nexis-prop-int__listing-caption-wrap">
          <span className="nexis-prop-int__listing-caption">{p.listingCaption}</span>
        </div>
        <button
          type="button"
          className="nexis-prop-int__listing-fav"
          aria-label={liked ? "Unlike listing" : "Like listing"}
          aria-pressed={liked}
          onClick={(e) => {
            e.stopPropagation();
            setLiked((v) => !v);
          }}
        >
          <IconHeartLike filled={liked} />
        </button>
        {p.photoLayout !== "grid" && n > 1 ? (
          <div className="nexis-prop-int__listing-dots" role="presentation">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`nexis-prop-int__listing-dot${i === imgSlide % n ? " nexis-prop-int__listing-dot--on" : ""}`}
                aria-label={`Photo ${i + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setImgSlide(i);
                }}
              />
            ))}
          </div>
        ) : null}
      </div>
      <div className="nexis-prop-int__listing-body">
        <div className="nexis-prop-int__listing-price-row">
          <span className="nexis-prop-int__listing-price">{p.listPrice}</span>
          <button
            type="button"
            className="nexis-prop-int__listing-menu"
            aria-label="Listing options"
            onClick={(e) => e.stopPropagation()}
          >
            <IconEllipsisH />
          </button>
        </div>
        <div className="nexis-prop-int__listing-specs">{p.specsLine}</div>
        <div className="nexis-prop-int__listing-addr" title={`${listingAddressLine(p)}.`}>
          {listingAddressLine(p)}.
        </div>
      </div>
    </div>
  );
}

export function NexisPropertyInterestWorkspace() {
  const [propId, setPropId] = useState(defaultProperty.id);
  const [unitId, setUnitId] = useState(defaultProperty.units[0]!.id);
  const [listQuery, setListQuery] = useState("");
  const [tab, setTab] = useState<SuiteTabId>("suite");
  const [slide, setSlide] = useState(0);

  const property = useMemo(
    () => PROPERTY_INTEREST_PROPERTIES.find((p) => p.id === propId) ?? PROPERTY_INTEREST_PROPERTIES[0]!,
    [propId],
  );

  const unit = useMemo(
    () => property.units.find((u) => u.id === unitId) ?? property.units[0]!,
    [property, unitId],
  );

  const suite: SuiteDetail = useMemo(() => resolveSuiteDetail(unit, property), [property, unit]);

  const filteredProperties = useMemo(() => {
    const q = listQuery.trim().toLowerCase();
    if (!q) return PROPERTY_INTEREST_PROPERTIES;
    return PROPERTY_INTEREST_PROPERTIES.filter(
      (p) =>
        p.address.toLowerCase().includes(q) ||
        p.locality.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.listPrice.toLowerCase().includes(q) ||
        p.listingCaption.toLowerCase().includes(q) ||
        p.brokerage.toLowerCase().includes(q) ||
        p.specsLine.toLowerCase().includes(q) ||
        listingAddressLine(p).toLowerCase().includes(q),
    );
  }, [listQuery]);

  const slideCount = suite.photos.length > 0 ? suite.photos.length : suite.slideGradients.length;

  function selectPropertyRow(p: PropertyInterestRow) {
    setPropId(p.id);
    setUnitId(p.units[0]!.id);
    setSlide(0);
  }

  const profileInitials = property.name
    .split(/\s+/)
    .map((w) => w.replace(/^[^0-9A-Za-z]+/, "").charAt(0))
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <NexisV1PreviewSurface className="nexis-prop-int nexis-main-tint">
      <div className="nexis-prop-int__split">
        <aside className="nexis-prop-int__rail" aria-label="Properties">
          <div className="nexis-prop-int__rail-panel">
            <div className="nexis-prop-int__properties-top">
              <button type="button" className="nexis-prop-int__properties-h" aria-expanded="true">
                <span className="nexis-prop-int__properties-h-left">
                  <svg className="chev" viewBox="0 0 24 24" aria-hidden>
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                  Properties
                </span>
              </button>
              <div className="activity-search nexis-prop-int__properties-search">
                <input
                  type="search"
                  placeholder="Search addresses…"
                  value={listQuery}
                  onChange={(e) => setListQuery(e.target.value)}
                  aria-label="Search listings"
                />
                <span className="search-icon" aria-hidden>
                  <IconSearch />
                </span>
              </div>
            </div>
            <div className="nexis-prop-int__listing-scroll">
              {filteredProperties.map((p, i) => (
                <PropListingCard
                  key={p.id}
                  property={p}
                  listIndex={i}
                  active={p.id === property.id}
                  onSelect={() => selectPropertyRow(p)}
                />
              ))}
            </div>
            {filteredProperties.length === 0 ? (
              <p className="muted nexis-prop-int__listing-empty">No listings match this search.</p>
            ) : null}
          </div>
        </aside>

        <div className="nexis-prop-int__main">
          <header className="nexis-prop-int__hero">
            <div className="nexis-prop-int__hero-avatar" aria-hidden>
              {profileInitials}
            </div>
            <div className="nexis-prop-int__hero-text">
              <h1 className="nexis-prop-int__hero-title">{suite.title}</h1>
              <p className="nexis-prop-int__hero-sub muted">{suite.subtitle}</p>
            </div>
            <button type="button" className="nexis-prop-int__icon-btn nexis-prop-int__hero-menu" aria-label="Record menu">
              <IconDots />
            </button>
          </header>

          <div className="nexis-prop-int__tabs" role="tablist" aria-label="Suite sections">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`nexis-prop-int__tab${tab === t.id ? " nexis-prop-int__tab--active" : ""}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "suite" ? (
            <div className="nexis-prop-int__grid">
              <section className="nexis-prop-int__card nexis-prop-int__card--details">
                <button type="button" className="nexis-prop-int__card-h">
                  Details
                  <IconChevron open />
                </button>
                <div className="nexis-prop-int__detail-grid">
                  <div className="nexis-prop-int__kv">
                    <span className="muted">Parcel / MLS</span>
                    <strong>{suite.suiteNumber}</strong>
                  </div>
                  <div className="nexis-prop-int__kv">
                    <span className="muted">Living area</span>
                    <strong>{suite.areaSqft} sqft</strong>
                  </div>
                  <div className="nexis-prop-int__kv">
                    <span className="muted">List price</span>
                    <strong>{suite.defaultRent}</strong>
                  </div>
                  <div className="nexis-prop-int__kv">
                    <span className="muted">Property type</span>
                    <strong>{suite.propertyType}</strong>
                  </div>
                  <div className="nexis-prop-int__kv">
                    <span className="muted">Parking</span>
                    <strong>{suite.parking}</strong>
                  </div>
                  <div className="nexis-prop-int__kv">
                    <span className="muted">Insurance expiration</span>
                    <strong>{suite.insuranceExpiration}</strong>
                  </div>
                  <div className="nexis-prop-int__kv">
                    <span className="muted">Violations</span>
                    <strong>
                      <span style={{ color: "var(--teal)", fontWeight: 700 }}>{suite.violations}</span>
                    </strong>
                  </div>
                  <div className="nexis-prop-int__kv">
                    <span className="muted">HOA / CAM</span>
                    <strong>{suite.camPct}</strong>
                  </div>
                </div>
                <div className="nexis-prop-int__checks">
                  <label className="nexis-prop-int__check">
                    <input type="checkbox" checked onChange={() => undefined} /> Garage
                  </label>
                  <label className="nexis-prop-int__check">
                    <input type="checkbox" checked onChange={() => undefined} /> Finished basement
                  </label>
                  <label className="nexis-prop-int__check">
                    <input type="checkbox" checked={false} onChange={() => undefined} /> Waterfront
                  </label>
                </div>
                <button type="button" className="nexis-prop-int__card-h nexis-prop-int__card-h--sub">
                  Site notes
                  <IconChevron open={false} />
                </button>
              </section>

              <section className="nexis-prop-int__card nexis-prop-int__carousel">
                <div className="nexis-prop-int__carousel-view">
                  {suite.photos.length > 0 ? (
                    <img
                      src={suite.photos[slide % suite.photos.length]}
                      alt=""
                      className="nexis-prop-int__carousel-img"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div
                      className="nexis-prop-int__carousel-fallback"
                      style={{ background: suite.slideGradients[slide % suite.slideGradients.length] }}
                    />
                  )}
                </div>
                <div className="nexis-prop-int__carousel-nav">
                  <button
                    type="button"
                    className="nexis-prop-int__carousel-arrow"
                    aria-label="Previous image"
                    onClick={() => setSlide((s) => (s - 1 + slideCount) % slideCount)}
                  >
                    ‹
                  </button>
                  <div className="nexis-prop-int__carousel-dots" role="tablist" aria-label="Slides">
                    {Array.from({ length: slideCount }).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        className={`nexis-prop-int__dot${i === slide ? " nexis-prop-int__dot--active" : ""}`}
                        aria-label={`Slide ${i + 1}`}
                        aria-current={i === slide}
                        onClick={() => setSlide(i)}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    className="nexis-prop-int__carousel-arrow"
                    aria-label="Next image"
                    onClick={() => setSlide((s) => (s + 1) % slideCount)}
                  >
                    ›
                  </button>
                </div>
              </section>

              <section className="nexis-prop-int__card nexis-prop-int__card--wide">
                <div className="nexis-prop-int__card-h nexis-prop-int__card-h--static">Marketing</div>
                <p className="nexis-prop-int__prose muted">{suite.marketingBlurb}</p>
              </section>

              <section className="nexis-prop-int__card nexis-prop-int__card--tags">
                <div className="nexis-prop-int__card-h nexis-prop-int__card-h--static">Amenities</div>
                <div className="nexis-prop-int__tags">
                  {suite.amenities.map((a) => (
                    <span key={a} className="nexis-prop-int__tag">
                      {a}
                    </span>
                  ))}
                </div>
              </section>
            </div>
          ) : (
            <div className="nexis-prop-int__placeholder card">
              <p className="muted" style={{ margin: 0 }}>
                <strong className="nexis-prop-int__ph-title">{TABS.find((x) => x.id === tab)?.label}</strong> — V1
                placeholder. Wire lease ledger, work orders, or listing kit here.
              </p>
            </div>
          )}
        </div>
      </div>
    </NexisV1PreviewSurface>
  );
}
