import React, { createContext, useContext } from "react";
import { partyPath } from "./entity-types";

// The party whose section a page belongs to; null on the party picker and the 404 page.
export interface PartyRef {
  slug: string;
  name: string;
}

const PartyContext = createContext<PartyRef | null>(null);

export function PartyProvider({ party, children }: { party: PartyRef | null; children: React.ReactNode }) {
  return <PartyContext.Provider value={party}>{children}</PartyContext.Provider>;
}

export function useParty(): PartyRef | null {
  return useContext(PartyContext);
}

/** A party section's top-level pages, for the nav and footer. */
export function sectionLinks(party: string): { label: string; href: string }[] {
  return [
    { label: "The Party", href: partyPath(party, "players") },
    { label: "Locations", href: partyPath(party, "locations") },
    { label: "NPCs", href: partyPath(party, "npcs") },
    { label: "Sessions", href: partyPath(party, "sessions") },
    { label: "Quests", href: partyPath(party, "quests") },
    { label: "Lore", href: partyPath(party, "lore") },
  ];
}
