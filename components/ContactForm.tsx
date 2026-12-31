import { submitContactAction } from "@/app/actions";

export default function ContactForm() {
  const field =
    "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70";

  return (
    <form action={submitContactAction} className="space-y-4 rounded-2xl border border-line bg-surface p-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink" htmlFor="c-name">Name</label>
          <input id="c-name" name="name" required className={field} placeholder="Your name" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink" htmlFor="c-email">Email</label>
          <input id="c-email" name="email" type="email" required className={field} placeholder="you@example.com" />
        </div>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-ink" htmlFor="c-subject">Subject</label>
        <input id="c-subject" name="subject" className={field} placeholder="How can we help?" />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-ink" htmlFor="c-msg">Message</label>
        <textarea id="c-msg" name="message" required rows={5} className={field} placeholder="Tell us about your travel plans" />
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