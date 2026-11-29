import React from "react";
import { CampaignNav } from "./campaign-nav";
import { CampaignFooter } from "./campaign-footer";
import { PartyProvider, type PartyRef } from "../lib/party";

interface LayoutProps {
  /** Shown as the brand when the page belongs to no party. */
  title: string;
  party: PartyRef | null;
  children: React.ReactNode;
}

export function Layout({ title, party, children }: LayoutProps) {
  const brand = party?.name ?? title;
  return (
    <PartyProvider party={party}>
      <div className="bg-background font-sans antialiased">
        <CampaignNav title={brand} />
        <main>{children}</main>
        <CampaignFooter title={brand} />
      </div>
    </PartyProvider>
  );
}
