"use client";

import Link from "next/link";
import { useEffect } from "react";

import { useLanguage } from "./components/site-shell";

/** Shown inside the normal page frame when something on a page fails. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { lang } = useLanguage();
  const sv = lang === "sv";

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="page-shell not-found">
      <h1>{sv ? "Sidan kunde inte visas." : "The page could not be shown."}</h1>
      <p>
        {sv ? "Felet är på webbplatsen. Försök igen, eller mejla " : "The fault is with the website. Try again, or email "}
        <a href="mailto:Hello@birdbrain.it">Hello@birdbrain.it</a>.
      </p>
      <div className="button-row">
        <button className="button button-primary" type="button" onClick={reset}>
          {sv ? "Försök igen" : "Try again"}
        </button>
        <Link className="text-link" href="/">
          {sv ? "Till startsidan" : "Back home"}
        </Link>
      </div>
    </main>
  );
}
