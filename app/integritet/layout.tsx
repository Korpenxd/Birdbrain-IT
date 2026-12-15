import type { Metadata } from "next";
import { createPageMetadata } from "../lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Integritetspolicy | Birdbrain IT",
  description: "Hur Birdbrain IT hanterar personuppgifter vid kontakt, offerter, uppdrag och kontakt med företag, och vilka rättigheter du har.",
  path: "/integritet",
  absoluteTitle: true,
});

export default function PrivacyLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
