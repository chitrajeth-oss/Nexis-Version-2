import type { ReactNode } from "react";

import { Inter } from "next/font/google";
import { cookies } from "next/headers";

import { NexisChrome } from "@/components/nexis/nexis-chrome";
import { NexisInboxRefreshListener } from "@/components/nexis/nexis-inbox-refresh-listener";
import { getGmailConnection } from "@/lib/nexis/gmail-connection-store";
import { NEXIS_OWNER_COOKIE } from "@/lib/nexis/nexis-leads-data";
import { nexisOwnerWelcomeName, resolveNexisOwnerDisplayName } from "@/lib/nexis/nexis-owner-profile";

import "@/styles/nexis-shell.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export default async function NexisLayout({ children }: Readonly<{ children: ReactNode }>) {
  const jar = await cookies();
  const ownerId = jar.get(NEXIS_OWNER_COOKIE)?.value ?? null;
  const ownerDisplayName = ownerId ? await resolveNexisOwnerDisplayName(ownerId) : null;
  const { connection } = ownerId ? await getGmailConnection(ownerId) : { connection: null };
  const ownerWelcomeName = nexisOwnerWelcomeName(ownerDisplayName);
  const ownerEmail = connection?.google_email ?? null;
  const sidebarUserName = ownerDisplayName?.trim() || ownerWelcomeName;

  return (
    <NexisChrome
      fontClassName={inter.className}
      ownerWelcomeName={ownerWelcomeName}
      ownerUserName={sidebarUserName}
      ownerEmail={ownerEmail}
    >
      <NexisInboxRefreshListener />
      {children}
    </NexisChrome>
  );
}
