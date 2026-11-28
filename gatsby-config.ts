import type { GatsbyConfig } from "gatsby";

const config: GatsbyConfig = {
  pathPrefix: "/",
  graphqlTypegen: {
    typesOutputPath: "src/types/gatsby-types.d.ts",
  },
  siteMetadata: {
    title: "The Hunt for Vecna | Campaign Compendium",
    description:
      "A player-facing compendium for the Hunt for Vecna — a D&D 5e campaign. NPCs, locations, session recaps, and quests the party has uncovered.",
    theme: {
      backgroundImage: "/images/hero-banner.jpg",
      fonts: {
        heading: "'Cinzel', 'Times New Roman', serif",
        body: "'Crimson Text', 'Georgia', serif",
      },
      colors: {
        background: "oklch(0.14 0.005 60)",
        foreground: "oklch(0.88 0.02 80)",
        primary: "oklch(0.75 0.12 70)",
        accent: "oklch(0.65 0.15 45)",
        card: "oklch(0.18 0.008 60)",
        border: "oklch(0.28 0.015 55)",
        muted: "oklch(0.22 0.01 50)",
        mutedForeground: "oklch(0.58 0.03 60)",
      },
    },
  },
  plugins: [
    "gatsby-plugin-postcss",
    "gatsby-plugin-image",
    "gatsby-plugin-sharp",
    "gatsby-transformer-sharp",
    {
      // The vault exporter's output (see scripts/export-vault.mjs) — the site's only content input.
      resolve: "gatsby-source-filesystem",
      options: {
        name: "export",
        path: `${__dirname}/data`,
      },
    },
    {
      resolve: "gatsby-source-filesystem",
      options: {
        name: "images",
        path: `${__dirname}/static/images`,
      },
    },
  ],
};

export default config;
