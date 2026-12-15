"use client";

import Link from "next/link";

import { Arrow, Raven, useLanguage } from "./components/site-shell";

export default function NotFound() {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  return (
    <main className="page-shell not-found">
      <Raven compact variant="lost" priority />
      <h1>{sv ? "Den här sidan finns inte." : "This page doesn’t exist."}</h1>
      <p>{sv ? "Länken kan vara gammal eller felstavad." : "The link may be old or misspelled."}</p>
      <Link className="button button-primary" href="/">
        {sv ? "Till startsidan" : "Back home"} <Arrow />
      </Link>
    </main>
  );
}
