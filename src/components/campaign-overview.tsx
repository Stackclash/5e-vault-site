import React from "react";
import { Link } from "gatsby";
import { BookOpen, Scroll, Target } from "lucide-react";
import { LinkedProse } from "./linked-text";
import { sessionLabel } from "../lib/sessions";
import { partyPath } from "../lib/entity-types";
import { useParty } from "../lib/party";

interface LatestSession {
  name: string;
  slug: string;
  summary: string | null;
  date: string | null;
  number: number;
  campaignPart?: { name: string } | null;
}

interface QuestRef {
  name: string;
  slug: string;
}

interface CampaignOverviewProps {
  latestSession?: LatestSession | null;
  quests?: readonly QuestRef[];
}

export function CampaignOverview({ latestSession, quests = [] }: CampaignOverviewProps) {
  const party = useParty()?.slug ?? "";
  if (!latestSession && quests.length === 0) return null;

  return (
    <section id="overview" className="relative py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mb-16 text-center">
          <p className="mb-3 font-serif text-sm tracking-[0.3em] uppercase text-primary">Campaign Overview</p>
          <h2 className="mb-4 font-serif text-3xl font-bold tracking-wide text-foreground md:text-5xl">
            The Story So Far
          </h2>
          <div className="mx-auto mt-4 flex items-center justify-center gap-3">
            <div className="h-px w-12 bg-primary/40" />
            <BookOpen className="h-4 w-4 text-primary" />
            <div className="h-px w-12 bg-primary/40" />
          </div>
        </div>

        {latestSession?.summary && (
          <div className="mx-auto mb-16 max-w-3xl">
            <LinkedProse text={latestSession.summary} className="text-lg" />
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {latestSession && (
            <Link
              to={partyPath(party, "sessions", latestSession.slug)}
              className="group rounded-lg border border-border/50 bg-card p-8 transition-colors hover:border-primary/30"
            >
              <Scroll className="mb-4 h-6 w-6 text-accent" />
              <h3 className="mb-2 font-serif text-lg font-semibold tracking-wide text-foreground">Latest Session</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {sessionLabel(latestSession)}: {latestSession.name}
                {latestSession.date && ` — ${latestSession.date}`}
              </p>
            </Link>
          )}

          {quests.length > 0 && (
            <div className="rounded-lg border border-border/50 bg-card p-8">
              <Target className="mb-4 h-6 w-6 text-accent" />
              <h3 className="mb-3 font-serif text-lg font-semibold tracking-wide text-foreground">Recent Quests</h3>
              <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
                {quests.slice(0, 5).map((quest) => (
                  <li key={quest.slug} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    <Link to={partyPath(party, "quests", quest.slug)} className="transition-colors hover:text-primary">
                      {quest.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
