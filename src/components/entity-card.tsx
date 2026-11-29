import React from "react";
import { Link } from "gatsby";
import type { LucideIcon } from "lucide-react";
import { EntityImage } from "./entity-image";
import { entityPath } from "../lib/entity-types";
import { stripLinks } from "../lib/entity-text";
import { cn } from "../lib/utils";

export interface EntityCardData {
  party: string;
  name: string;
  slug: string;
  entityType: string;
  summary?: string | null;
  image?: Parameters<typeof EntityImage>[0]["image"];
}

interface EntityCardProps {
  entity: EntityCardData;
  icon: LucideIcon;
  eyebrow?: string | null;
  /** Tailwind aspect class for the image area; omit for a text-only card. */
  imageAspect?: string;
}

export function EntityCard({ entity, icon, eyebrow, imageAspect }: EntityCardProps) {
  return (
    <Link
      to={entityPath(entity.party, entity.entityType, entity.slug) ?? "/"}
      className="group flex flex-col overflow-hidden rounded-lg border border-border/50 bg-card transition-colors hover:border-primary/30"
    >
      {imageAspect && (
        <div className={cn("overflow-hidden", imageAspect)}>
          <EntityImage image={entity.image} alt={entity.name} icon={icon} />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        {eyebrow && <p className="mb-1 text-xs tracking-wider uppercase text-muted-foreground">{eyebrow}</p>}
        <h3 className="mb-2 font-serif text-lg font-bold tracking-wide text-foreground">{entity.name}</h3>
        {entity.summary && (
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{stripLinks(entity.summary)}</p>
        )}
      </div>
    </Link>
  );
}
