import { Link } from "gatsby";
import { Shield, Swords } from "lucide-react";
import { partyPath } from "../lib/entity-types";
import { sectionLinks, useParty } from "../lib/party";

interface CampaignFooterProps {
  title: string;
}

export function CampaignFooter({ title }: CampaignFooterProps) {
  const party = useParty();
  const footerLinks = party ? [...sectionLinks(party.slug), { label: "All Parties", href: "/" }] : [];
  return (
    <footer className="border-t border-border/50 py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col items-center gap-6 text-center">
          {/* Logo and title */}
          <Link
            to={party ? partyPath(party.slug) : "/"}
            className="flex items-center gap-2 text-primary transition-colors hover:text-primary/80"
          >
            <Shield className="h-5 w-5" />
            <span className="font-serif text-lg font-semibold tracking-wider uppercase">
              {title}
            </span>
          </Link>

          {/* Nav links */}
          <nav aria-label="Footer navigation" className="flex flex-wrap justify-center gap-6">
            {footerLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className="font-serif text-xs tracking-widest uppercase text-muted-foreground transition-colors hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Decorative divider */}
          <div className="flex items-center gap-3">
            <div className="h-px w-8 bg-border" />
            <Swords className="h-4 w-4 text-muted-foreground" />
            <div className="h-px w-8 bg-border" />
          </div>

          {/* Meta */}
          <div className="mt-4 flex flex-col items-center gap-2 text-xs text-muted-foreground/50">
            <span>
              A player-facing compendium, curated from the campaign vault.
            </span>
            <span>
              Dungeons &amp; Dragons is a trademark of Wizards of the Coast.
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
