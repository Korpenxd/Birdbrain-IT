import { Resend } from "resend";

import {
  buildContactEmail,
  contactEmailPattern,
  errorType,
  logContactEvent,
  providerErrorSummary,
  readContactConfig,
  singleLineName,
} from "../../lib/contact-email";
import { getWebsitePackage } from "../../lib/packages";
import { CAPABILITIES } from "../../lib/release-profile";

interface ContactPayload {
  name?: unknown;
  email?: unknown;
  message?: unknown;
  packageId?: unknown;

  // Honeypot field. Real visitors leave this empty.
  website?: unknown;
}

/** Well above the longest valid message, far below what would cost anything to read. */
const maxBodyLength = 32_000;

/** Never cached by browsers, Vercel's CDN or other proxies, so a broken setup shows at once. */
const noStore = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "Vercel-CDN-Cache-Control": "no-store",
};

/**
 * Configuration readiness check for uptime monitoring: 200 {"ok":true} when the
 * required settings are present and valid, otherwise 503 {"ok":false}.
 * It does not send email, call Resend or test delivery, and never says which
 * setting is wrong (that goes to the server log as name and reason only).
 */
export async function GET() {
  const configured = readContactConfig(process.env, process.env.NODE_ENV === "production").ok;
  return Response.json(
    { ok: configured },
    { status: configured ? 200 : 503, headers: noStore },
  );
}

/**
 * Reads at most `limit` bytes. Stops and cancels the stream as soon as the
 * limit is passed, so an oversized or endless body is never held in memory.
 */
async function readLimitedText(request: Request, limit: number): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > limit) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

export async function POST(request: Request) {
  // Evaluation branch: enquiries are switched off. The body is never read, sent or logged.
  if (!CAPABILITIES.contactSubmissions) {
    void request;
    return Response.json({ ok: true, demo: true }, { headers: { "Cache-Control": "no-store" } });
  }
  const configuration = readContactConfig(
    process.env,
    process.env.NODE_ENV === "production",
  );

  if (!configuration.ok) {
    // Names and reason codes only, never values.
    logContactEvent("error", "configuration invalid", {
      variables: configuration.problems.map(
        (problem) => `${problem.name}:${problem.reason}`,
      ),
    });

    return Response.json(
      { error: "Contact form is not configured." },
      { status: 500 },
    );
  }

  // A JSON content type makes browsers ask first when another site tries to post here.
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return Response.json(
      { error: "Invalid form data." },
      { status: 415 },
    );
  }

  if (Number(request.headers.get("content-length") ?? 0) > maxBodyLength) {
    return Response.json(
      { error: "The message is too long." },
      { status: 413 },
    );
  }

  const { apiKey, to: contactTo, from: contactFrom } = configuration.config;

  let body: ContactPayload;

  try {
    // The header check above does not cover a client that sends no Content-Length.
    const raw = await readLimitedText(request, maxBodyLength);
    if (raw === null) {
      return Response.json(
        { error: "The message is too long." },
        { status: 413 },
      );
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) throw new TypeError("Expected an object.");
    body = parsed;
  } catch (error) {
    logContactEvent("warn", "malformed JSON", { errorType: errorType(error) });

    return Response.json(
      { error: "Invalid form data." },
      { status: 400 },
    );
  }

  try {
    if (typeof body !== "object" || body === null) {
      return Response.json(
        { error: "Invalid form data." },
        { status: 400 },
      );
    }

    // Silently accept likely bot submissions.
    if (
      typeof body.website === "string" &&
      body.website.trim().length > 0
    ) {
      return Response.json({ success: true });
    }

    if (
      typeof body.name !== "string" ||
      typeof body.email !== "string" ||
      typeof body.message !== "string"
    ) {
      return Response.json(
        { error: "Invalid form data." },
        { status: 400 },
      );
    }

    const name = singleLineName(body.name);
    const email = body.email.trim().toLowerCase();
    const message = body.message.trim();
    const selectedPackage = getWebsitePackage(body.packageId);

    if (
      name.length < 2 ||
      name.length > 100 ||
      email.length > 254 ||
      !contactEmailPattern.test(email) ||
      message.length < 10 ||
      message.length > 5000
    ) {
      return Response.json(
        { error: "Please check the entered information." },
        { status: 400 },
      );
    }

    const resend = new Resend(apiKey);
    const content = buildContactEmail({
      name,
      email,
      message,
      packageName: selectedPackage?.name.sv,
    });

    const { data, error } = await resend.emails.send({
      from: contactFrom,
      to: [contactTo],

      // Clicking Reply will reply to the visitor.
      replyTo: email,

      subject: content.subject,
      text: content.text,
      html: content.html,
    });

    if (error) {
      // Resend's own message can contain addresses, so only its code is kept.
      logContactEvent("error", "provider rejected email", providerErrorSummary(error));

      return Response.json(
        { error: "The email could not be sent." },
        { status: 502 },
      );
    }

    return Response.json({
      success: true,
      id: data?.id,
    });
  } catch (error) {
    logContactEvent("error", "unexpected failure", { errorType: errorType(error) });

    return Response.json(
      { error: "Something went wrong." },
      { status: 500 },
    );
  }
}
