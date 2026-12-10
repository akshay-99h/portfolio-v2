import { NextResponse } from "next/server";
import { Resend } from "resend";

import { CONTACT_LIMITS, isContactEmail } from "@/lib/contact";

const BODY_LIMIT = 24_576;
const RATE_LIMIT_WINDOW_MS = 60_000;
const INSTANCE_SEND_LIMIT = 20;
const VISITOR_SEND_LIMIT = 4;

let windowEndsAt = 0;
let totalSends = 0;
const sendsByVisitor = new Map<string, number>();

function reserveSend(request: Request) {
  const now = Date.now();
  if (now >= windowEndsAt) {
    windowEndsAt = now + RATE_LIMIT_WINDOW_MS;
    totalSends = 0;
    sendsByVisitor.clear();
  }

  // Vercel overwrites this header at its proxy. Other deployments use the
  // instance-wide budget and should rate limit this route at their proxy.
  const visitor = process.env.VERCEL
    ? request.headers.get("x-vercel-forwarded-for")?.split(",", 1)[0]?.trim()
    : undefined;
  const visitorSends = visitor ? (sendsByVisitor.get(visitor) ?? 0) : 0;
  if (totalSends >= INSTANCE_SEND_LIMIT || visitorSends >= VISITOR_SEND_LIMIT) {
    return Math.ceil((windowEndsAt - now) / 1000);
  }

  totalSends += 1;
  if (visitor) sendsByVisitor.set(visitor, visitorSends + 1);
  return 0;
}

async function readBody(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError();

  const bytes = new Uint8Array(BODY_LIMIT);
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > BODY_LIMIT) {
        void reader.cancel().catch(() => {});
        throw new RangeError();
      }
      bytes.set(value, length);
      length += value.length;
    }
  } finally {
    reader.releaseLock();
  }

  return JSON.parse(new TextDecoder().decode(bytes.subarray(0, length)));
}

function parseContact(payload: unknown) {
  if (typeof payload !== "object" || !payload) return null;
  const { name, email, message } = payload as Record<string, unknown>;
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof message !== "string"
  ) {
    return null;
  }

  const contact = {
    name: name.trim(),
    email: email.trim(),
    message: message.trim(),
  };
  const validLength = Object.entries(contact).every(
    ([field, value]) =>
      value.length > 0 &&
      value.length <= CONTACT_LIMITS[field as keyof typeof CONTACT_LIMITS],
  );
  if (
    !validLength ||
    /[\r\n]/.test(contact.name) ||
    !isContactEmail(contact.email)
  )
    return null;
  return contact;
}

/** Escape user input before it lands in the email HTML. */
function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json(
      { error: "Open the contact page to send an inquiry." },
      { status: 403 },
    );
  }
  const type = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase();
  if (type !== "application/json") {
    return NextResponse.json(
      { error: "Expected a JSON inquiry." },
      { status: 415 },
    );
  }
  if (Number(request.headers.get("content-length")) > BODY_LIMIT) {
    return NextResponse.json(
      { error: "The inquiry is too large." },
      { status: 413 },
    );
  }

  let payload: unknown;
  try {
    payload = await readBody(request);
  } catch (error) {
    if (error instanceof RangeError) {
      return NextResponse.json(
        { error: "The inquiry is too large." },
        { status: 413 },
      );
    }
    return NextResponse.json(
      { error: "The inquiry could not be read." },
      { status: 400 },
    );
  }
  const contact = parseContact(payload);
  if (!contact) {
    return NextResponse.json(
      {
        error:
          "Enter a name, a valid email address, and a message within the field limits.",
      },
      { status: 400 },
    );
  }

  const resendKey = process.env.RESEND_API_KEY;
  const contactEmail = process.env.CONTACT_EMAIL;

  if (!resendKey || !contactEmail) {
    return NextResponse.json(
      { error: "Please use the direct email link to send your inquiry." },
      { status: 503 },
    );
  }

  const retryAfter = reserveSend(request);
  if (retryAfter) {
    return NextResponse.json(
      { error: "Too many inquiries. Please try again in a minute." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  try {
    const { name, email, message } = contact;
    const resend = new Resend(resendKey);
    const from =
      process.env.CONTACT_FROM ?? "Portfolio Contact <onboarding@resend.dev>";

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\n/g, "<br />");

    const { error } = await resend.emails.send({
      from,
      to: [contactEmail],
      replyTo: email,
      subject: `Portfolio inquiry from ${name}`,
      text: `New portfolio inquiry\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2>New portfolio inquiry</h2>
          <p><strong>Name:</strong> ${safeName}</p>
          <p><strong>Email:</strong> ${safeEmail}</p>
          <p><strong>Message:</strong></p>
          <p>${safeMessage}</p>
        </div>
      `,
    });

    if (error) {
      console.error("Contact email provider error", error.name);
      return NextResponse.json(
        { error: "Could not send your message. Please try again." },
        { status: 502 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(
      "Contact form error",
      error instanceof Error ? error.name : "UnknownError",
    );
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
