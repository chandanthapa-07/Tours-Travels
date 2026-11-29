"use client";

import { useState } from "react";

export default function ContactForm() {
  const [sent, setSent] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSent(true);
  }

  const field =
    "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70";

  if (sent) {
    return (
      <div className="rounded-2xl border border-brand/20 bg-brand-soft p-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m5 13 4 4L19 7" />
          </svg>
        </span>
        <h3 className="mt-3 text-lg font-bold text-ink">Thank you for reaching out</h3>
        <p className="mt-1 text-sm text-muted">
          This is a preview form. Your message has not been sent to a server yet.
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mt-4 text-sm font-semibold text-brand hover:underline"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-line bg-surface p-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink" htmlFor="c-name">Name</label>
          <input id="c-name" required className={field} placeholder="Your name" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink" htmlFor="c-email">Email</label>
          <input id="c-email" type="email" required className={field} placeholder="you@example.com" />
        </div>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-ink" htmlFor="c-subject">Subject</label>
        <input id="c-subject" className={field} placeholder="How can we help?" />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-ink" htmlFor="c-msg">Message</label>
        <textarea id="c-msg" required rows={5} className={field} placeholder="Tell us about your travel plans" />
      </div>
      <button
        type="submit"
        className="btn-primary w-full rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white sm:w-auto"
      >
        Send message
      </button>
    </form>
  );
}