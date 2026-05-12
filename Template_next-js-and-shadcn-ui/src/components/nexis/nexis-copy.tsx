"use client";

export function NexisCopy({ text, label = "Copy" }: { text: string; label?: string }) {
  return (
    <button
      type="button"
      className="breadcrumb-actions"
      onClick={() => {
        void navigator.clipboard.writeText(text);
      }}
    >
      {label}
    </button>
  );
}
