"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { submitLead } from "@/lib/submit-lead";

type Status = { kind: "idle" | "sending" | "ok" | "error"; message?: string };
type Errors = Partial<Record<"name" | "email" | "message", string>>;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function validate(name: string, email: string, message: string): Errors {
  const e: Errors = {};
  if (!name.trim()) e.name = "Please tell us your name.";
  else if (name.length > 120) e.name = "That name is too long.";
  if (!EMAIL.test(email.trim())) e.email = "That email doesn't look right - check for the @.";
  if (!message.trim()) e.message = "Please write a short message.";
  else if (message.length > 5000) e.message = "Please keep it under 5,000 characters.";
  return e;
}

export default function Contact({ email: address, reply }: { email: string; reply: string }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [errors, setErrors] = useState<Errors>({});
  const openedAt = useRef(0);
  useEffect(() => {
    openedAt.current = Date.now(); // when the visitor could first see the form
  }, []);

  async function onSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (status.kind === "sending") return;
    const form = ev.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "");
    const email = String(data.get("email") ?? "");
    const message = String(data.get("message") ?? "");

    const found = validate(name, email, message);
    setErrors(found);
    if (Object.keys(found).length) return;

    // The trap is filled, or it went very fast: probably a robot, but maybe autofill. Never pretend it was sent.
    const trap = form.elements.namedItem("leave_blank") as HTMLInputElement | null;
    if (trap?.value || Date.now() - openedAt.current < 2500) {
      if (trap) trap.value = "";
      setStatus({ kind: "error", message: 'Nothing is sent yet. Please press "Send enquiry" once more.' });
      return;
    }

    setStatus({ kind: "sending" });
    // Saves to Supabase, or to NEXT_PUBLIC_LEADS_ENDPOINT (PHP/MySQL on cPanel, WordPress) when that is set.
    const result = await submitLead({ name, email, message }, Date.now() - openedAt.current);
    if (result.ok) {
      form.reset();
      setStatus({ kind: "ok" });
      return;
    }
    if (result.reason === "invalid" && result.errors) {
      setErrors(result.errors as Errors);
      setStatus({ kind: "idle" });
      return;
    }
    const messages = {
      not_connected: `The form isn't connected yet. Please email ${address}.`,
      rate_limited: `You've sent a few messages already - please wait a few minutes, or email ${address}.`,
      failed: `That didn't send. Please try again, or email ${address}.`,
      invalid: "Please check the fields above.",
    } as const;
    setStatus({ kind: "error", message: messages[result.reason] });
  }

  const field =
    "mt-2 w-full rounded-md border border-ink/25 bg-cream px-4 py-3 text-ink placeholder:text-muted/70 focus:border-ember focus:outline-none";

  return (
    <section id="contact" className="py-24 md:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 md:grid-cols-2 md:px-8">
        <div className="reveal">
          <h2 className="font-display text-3xl font-semibold md:text-5xl">Order or ask us anything</h2>
          <p className="mt-4 max-w-md text-muted">
            Tell us which coffee and how you brew it. We reply {reply}.
          </p>
        </div>

        {status.kind === "ok" ? (
          <div role="status" className="rounded-md border border-ink/15 p-8">
            <p className="font-display text-2xl font-semibold">Thank you - it&apos;s with us.</p>
            <p className="mt-2 text-muted">We&apos;ll reply {reply}.</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="name" className="text-sm font-medium">Name</label>
              <input id="name" name="name" autoComplete="name" className={field} aria-invalid={!!errors.name} aria-describedby="name-err" />
              {errors.name && <p id="name-err" className="mt-1 text-sm text-ember">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="email" className="text-sm font-medium">Email</label>
              <input id="email" name="email" type="email" autoComplete="email" className={field} aria-invalid={!!errors.email} aria-describedby="email-err" />
              {errors.email && <p id="email-err" className="mt-1 text-sm text-ember">{errors.email}</p>}
            </div>
            <div>
              <label htmlFor="message" className="text-sm font-medium">Message</label>
              <textarea id="message" name="message" rows={5} className={field} aria-invalid={!!errors.message} aria-describedby="message-err" />
              {errors.message && <p id="message-err" className="mt-1 text-sm text-ember">{errors.message}</p>}
            </div>
            {/* Hidden from people, tempting to bots. A name like "company" gets filled in by autofill, and a real message would be lost. */}
            <div aria-hidden="true" className="absolute -left-[9999px]">
              <label htmlFor="leave_blank">Leave this empty</label>
              <input id="leave_blank" name="leave_blank" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" />
            </div>
            <button
              type="submit"
              disabled={status.kind === "sending"}
              className="rounded-md bg-ember px-6 py-3 font-medium text-cream transition-transform hover:-translate-y-0.5 disabled:opacity-60"
            >
              {status.kind === "sending" ? "Sending…" : "Send enquiry"}
            </button>
            <p className="text-sm text-muted">
              We use your details only to answer you. <a href="/privacy" className="underline underline-offset-4 hover:text-ink">Privacy</a>
            </p>
            {status.kind === "error" && (
              <p role="alert" className="text-sm text-ember">{status.message}</p>
            )}
          </form>
        )}
      </div>
    </section>
  );
}
