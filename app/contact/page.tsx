import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageHero from "@/components/PageHero";
import ContactForm from "@/components/ContactForm";
import Reveal from "@/components/Reveal";
import Icon from "@/components/Icon";

export const metadata: Metadata = { title: "Contact" };
export const instant = false;

const details = [
  {
    icon: "map" as const,
    title: "Visit us",
    lines: ["Kathmandu, Nepal"],
  },
  {
    icon: "headset" as const,
    title: "Call us",
    lines: ["+977 9800000000"],
  },
  {
    icon: "plane" as const,
    title: "Email us",
    lines: ["info@bookingnear.com"],
  },
];

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <PageHero
          image="/images/cta.jpg"
          alt="Prayer flags against a Himalayan sky"
          eyebrow="Contact"
          title="Let's plan your next journey"
          description="Have a question or a trip in mind? Our team is here to help."
        />

        <section className="section-padding">
          <div className="container-width grid gap-10 lg:grid-cols-5">
            {sp.sent && (
              <div className="lg:col-span-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                Thank you — your message has been received. Our team will reply soon.
              </div>
            )}
            {sp.error && (
              <div className="lg:col-span-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                Please fill in your name, email and message.
              </div>
            )}
            <div className="lg:col-span-2">
              <Reveal>
                <h2 className="text-2xl font-bold text-ink sm:text-3xl">
                  Get in touch
                </h2>
                <p className="mt-3 text-muted">
                  Reach out any time — we usually respond within one business day.
                </p>
              </Reveal>
              <div className="mt-8 space-y-4">
                {details.map((d, i) => (
                  <Reveal key={d.title} delay={((i % 3) + 1) as 1 | 2 | 3}>
                    <div className="flex items-start gap-4 rounded-2xl border border-line bg-surface p-5">
                      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                        <Icon name={d.icon} className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-ink">{d.title}</h3>
                        {d.lines.map((l) => (
                          <p key={l} className="text-sm text-muted">{l}</p>
                        ))}
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
            <div className="lg:col-span-3">
              <Reveal delay={1}>
                <ContactForm />
              </Reveal>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}