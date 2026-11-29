import React from "react";
import { Link } from "gatsby";
import { stripLinks } from "../lib/entity-text";
import { sessionRange } from "../lib/sessions";
import { partyPath } from "../lib/entity-types";
import { useParty } from "../lib/party";

interface CampaignPartRef {
  name: string;
  slug: string;
  status: string | null;
  summary: string | null;
  firstSession: number | null;
  lastSession: number | null;
}

/** The party's campaigns in play order, each linking to its group on /sessions. Hidden for a single campaign. */
export function CampaignParts({ campaigns }: { campaigns: readonly CampaignPartRef[] }) {
  const party = useParty();
  if (campaigns.length < 2) return null;

  return (
    <section id="campaigns" className="pb-24">
      <div className="mx-auto max-w-7xl px-6">
        <p className="mb-8 text-center font-serif text-sm tracking-[0.3em] uppercase text-primary">Campaigns</p>
        <div className="grid gap-6 md:grid-cols-2">
          {campaigns.map((c) => {
            const range = sessionRange(c.firstSession, c.lastSession);
            return (
              <Link
                key={c.slug}
                to={`${party ? partyPath(party.slug, "sessions") : ""}#${c.slug}`}
                className="group flex flex-col rounded-lg border border-border/50 bg-card p-8 transition-colors hover:border-primary/30"
              >
                <div className="mb-2 flex flex-wrap items-center gap-3">
                  <h3 className="font-serif text-xl font-bold tracking-wide text-foreground">{c.name}</h3>
                  {c.status && (
                    <span className="rounded-sm border border-border/60 px-2 py-0.5 text-xs tracking-wider uppercase text-muted-foreground">
                      {c.status}
                    </span>
                  )}
                </div>
                {range && <p className="mb-3 text-xs tracking-wider uppercase text-primary">{range}</p>}
                {c.summary && <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">{stripLinks(c.summary)}</p>}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
