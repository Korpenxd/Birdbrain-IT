"use client";

import Link from "next/link";

import { CtaStrip, Raven, useLanguage } from "../components/site-shell";
import { insightArticles } from "./articles";

export default function InsightsPage() {
  const { lang } = useLanguage();
  const sv = lang === "sv";
  return (
    <main className="page-shell inner-page">
      <section className="inner-hero with-art raven-return-section">
        <div>
          <h1>{sv ? "Tankar, tips och lärdomar" : "Thoughts, tips and lessons"}</h1>
          <p>
            {sv
              ? "Korta texter om webbutveckling, design och att driva eget."
              : "Short pieces on web development, design and running your own business."}
          </p>
        </div>
        <Raven
          compact
          variant="insights"
          asset="/images/raven-insights-brain.svg"
          priority
        />
      </section>

      <section className="insight-list" aria-label={sv ? "Artiklar" : "Articles"}>
        {insightArticles.map((article) => (
          <article key={article.slug}>
            <div className="insight-list-meta">
              <p>{sv ? article.category.sv : article.category.en}</p>
              <time dateTime={article.publishedAt}>{sv ? article.date.sv : article.date.en}</time>
            </div>
            <div>
              <h2>
                <Link href={`/insikter/${article.slug}`}>{sv ? article.title.sv : article.title.en}</Link>
              </h2>
              <p>{sv ? article.excerpt.sv : article.excerpt.en}</p>
            </div>
            <p className="insight-list-time">{sv ? article.readingTime.sv : article.readingTime.en}</p>
          </article>
        ))}
      </section>
      <CtaStrip
        title={{ sv: "Har du en fråga eller idé?", en: "Have a question or idea?" }}
        text={{
          sv: "Jag tänker gärna högt tillsammans med dig.",
          en: "I’m always happy to think it through with you.",
        }}
      />
    </main>
  );
}
