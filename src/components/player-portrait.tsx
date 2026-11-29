import React from "react";
import { UserRound } from "lucide-react";
import { EntityImage } from "./entity-image";
import { cn } from "../lib/utils";

/** A PC's D&D Beyond avatar (a remote URL from the export), or the themed fallback. */
export function PlayerPortrait({ url, name, className }: { url?: string | null; name: string; className?: string }) {
  if (!url) return <EntityImage image={null} alt={name} icon={UserRound} className={className} />;
  return <img src={url} alt={name} loading="lazy" className={cn("h-full w-full object-cover", className)} />;
}
