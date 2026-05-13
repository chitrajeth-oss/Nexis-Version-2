"use client";

/** Original sidebar mark: gradient tile + stroke “N”. */
export function NexisClassicMark() {
  return (
    <span className="sidebar-brand">
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <g stroke="currentColor" strokeLinecap="butt" strokeLinejoin="miter">
          <path strokeWidth="4.1" d="M8 3.5V28.5" />
          <path strokeWidth="4.1" d="M24 3.5V28.5" />
          <path strokeWidth="4" d="M10.2 3.5L21.8 28.5" />
          <path strokeWidth="1.35" d="M10.2 28.5L21.8 3.5" />
        </g>
      </svg>
    </span>
  );
}

/** Original mark + “Nexis” with a small lowercase **x** and orange slash. */
export function NexisWordmarkLogo({ layout }: { layout: "horizontal" | "stacked" }) {
  const word = (
    <span className="nexis-logo__word">
      <span className="nexis-logo__w1">Ne</span>
      <span className="nexis-logo__x-wrap">
        <span className="nexis-logo__x-letter">x</span>
        <span className="nexis-logo__x-slash" aria-hidden="true" />
      </span>
      <span className="nexis-logo__w2">is</span>
    </span>
  );

  return (
    <span className={`nexis-logo nexis-logo--${layout}`} aria-label="Nexis">
      <NexisClassicMark />
      {word}
    </span>
  );
}
