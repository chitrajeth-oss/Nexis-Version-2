import Link from "next/link";

type Props = {
  message: string;
  showSettingsLink?: boolean;
};

export function NexisLeadsEmptyState({ message, showSettingsLink = true }: Props) {
  return (
    <div className="nexis-panel" style={{ marginTop: 12 }}>
      <p className="muted" style={{ marginBottom: showSettingsLink ? 12 : 0 }}>
        {message}
      </p>
      {showSettingsLink ? (
        <Link href="/settings#gmail-connect" className="nexis-btn-primary">
          Connect Gmail
        </Link>
      ) : null}
    </div>
  );
}
