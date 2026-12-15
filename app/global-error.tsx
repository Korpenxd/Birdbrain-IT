"use client";

/** Last resort, when not even the page frame works. Depends on nothing else. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="sv">
      <body
        style={{
          display: "grid",
          minHeight: "100vh",
          margin: 0,
          padding: 24,
          placeContent: "center",
          background: "#03050b",
          color: "#f5f7fb",
          fontFamily: "Arial, Helvetica, sans-serif",
          lineHeight: 1.6,
        }}
      >
        <title>Sidan kunde inte visas | Birdbrain IT</title>
        <h1 style={{ margin: 0 }}>Sidan kunde inte visas.</h1>
        <p>
          Försök igen, eller mejla{" "}
          <a href="mailto:Hello@birdbrain.it" style={{ color: "#7ab5ff" }}>Hello@birdbrain.it</a>.
        </p>
        <p lang="en">The page could not be shown. Try again, or send an email.</p>
        <button type="button" onClick={reset} style={{ justifySelf: "start", minHeight: 48, padding: "0 20px", font: "inherit" }}>
          Försök igen / Try again
        </button>
      </body>
    </html>
  );
}
