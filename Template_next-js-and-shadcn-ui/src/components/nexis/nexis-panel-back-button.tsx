"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

function IconBackArrow() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path d="M19 12H5M12 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function NexisPanelBackButton({ className }: { className?: string }) {
  const router = useRouter();

  const goBack = useCallback(() => {
    router.back();
  }, [router]);

  return (
    <button
      type="button"
      className={className ? `nexis-panel-back-btn ${className}` : "nexis-panel-back-btn"}
      onClick={goBack}
      aria-label="Go back"
      title="Back"
    >
      <IconBackArrow />
    </button>
  );
}
