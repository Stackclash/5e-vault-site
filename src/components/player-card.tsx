import React from "react";
import { Link } from "gatsby";
import { PlayerPortrait } from "./player-portrait";
import { entityPath } from "../lib/entity-types";

export interface PlayerCardData {
  party: string;
  name: string;
  slug: string;
  entityType: string;
  portraitUrl?: string | null;
  details: readonly { label: string; values: readonly string[] }[];
}

/** A PC's roster card: portrait, name, race and class. */
export function PlayerCard({ pc }: { pc: PlayerCardData }) {
  const classLine = pc.details.find((d) => d.label === "Class" || d.label === "Classes")?.values.join(" / ");
  const race = pc.details.find((d) => d.label === "Race")?.values[0];
  return (
    <Link
      to={entityPath(pc.party, pc.entityType, pc.slug) ?? "/"}
      className="group flex flex-col overflow-hidden rounded-lg border border-border/50 bg-card transition-colors hover:border-primary/30"
    >
      <div className="aspect-square overflow-hidden">
        <PlayerPortrait url={pc.portraitUrl} name={pc.name} className="transition-transform duration-500 group-hover:scale-105" />
      </div>
      <div className="flex flex-col gap-1 p-5">
        <h3 className="font-serif text-xl text-foreground group-hover:text-primary">{pc.name}</h3>
        {(race || classLine) && <p className="text-sm text-muted-foreground">{[race, classLine].filter(Boolean).join(" · ")}</p>}
      </div>
    </Link>
  );
}
