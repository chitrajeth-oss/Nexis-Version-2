import type { ReactNode } from "react";

import { Inter } from "next/font/google";

import { NexisChrome } from "@/components/nexis/nexis-chrome";
import { NexisInboxRefreshListener } from "@/components/nexis/nexis-inbox-refresh-listener";

import "@/styles/nexis-shell.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export default function NexisLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <NexisChrome fontClassName={inter.className}>
      <NexisInboxRefreshListener />
      {children}
    </NexisChrome>
  );
}
