"use client";

import type { ReactNode, SyntheticEvent } from "react";

const INTERACTIVE_SELECTOR =
  "button, a[href], input, select, textarea, label, [role='button'], [role='tab']";

function blockInteraction(event: SyntheticEvent) {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }
  if (target.closest(INTERACTIVE_SELECTOR)) {
    event.preventDefault();
    event.stopPropagation();
  }
}

export function NexisV1PreviewSurface({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`nexis-v1-preview-surface${className ? ` ${className}` : ""}`}
      data-v1-preview
      onClickCapture={blockInteraction}
      onKeyDownCapture={blockInteraction}
    >
      {children}
    </div>
  );
}
