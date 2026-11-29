import type { Metadata } from "next";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageHero from "@/components/PageHero";
import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";
import Icon from "@/components/Icon";

export const metadata: Metadata = { title: "About Us" };

const stats = [
  { value: "10+", label: "Years of experience" },
  { value: "5,000+", label: "Happy travellers" },
  { value: "50+", label: "Destinations covered" },
  { value: "24/7", label: "Travel support" },
];

const values = [
  { icon: "map" as const, title: "Local roots", desc: "A team born and based in Nepal, with first-hand knowledge of every destination." },
  { icon: "star" as const, title: "Personal service", desc: "We plan each journey around you, never a one-size-fits-all template." },
  { icon: "shield" as const, title: "Reliability", desc: "Trusted partners, transparent pricing and support at every step." },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <PageHero
          image="/images/about.jpg"
          alt="A scenic mountain village in Nepal"
          eyebrow="About us"
          title="Your journey starts with trust"
          description="Bookingnear Travels & Tour is a Nepal-based travel company crafting memorable journeys at home and abroad."
        />

        {/* Story */}
        <section className="section-padding bg-white">
          <div className="container-width grid items-center gap-10 lg:grid-cols-2">
            <Reveal>
              <div className="image-zoom relative h-72 w-full overflow-hidden rounded-2xl sm:h-96">
                <Image
                  src="/images/domestic.jpg"
                  alt="A Himalayan temple landscape in Nepal"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </Reveal>
            <Reveal delay={1}>
              <SectionHeading
                align="left"
                eyebrow="Our story"
                title="Travel, done the Bookingnear way"
              />
              <div className="mt-5 space-y-4 text-base leading-relaxed text-muted">
                <p>
                  We started with a simple belief: a great trip is about more
                  than tickets and hotels — it is about how a place makes you
                  feel. From the lakes of Pokhara to the base of Everest, we
                  design journeys that stay with you.
                </p>
                <p>
                  Today we help thousands of travellers explore Nepal and the
                  world with flights, tours, stays and on-the-ground support,
                  all from one trusted partner.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Stats */}
        <section className="bg-cream section-padding">
          <div className="container-width grid grid-cols-2 gap-5 lg:grid-cols-4">
            {stats.map((s, i) => (
              <Reveal key={s.label} delay={((i % 4) + 1) as 1 | 2 | 3 | 4}>
                <div className="rounded-2xl border border-line bg-surface p-6 text-center">
                  <p className="text-3xl font-extrabold text-brand sm:text-4xl">
                    {s.value}
                  </p>
                  <p className="mt-1 text-sm text-muted">{s.label}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Values */}
        <section className="section-padding bg-white">
          <div className="container-width">
            <SectionHeading
              eyebrow="What we stand for"
              title="Values that guide every trip"
            />
            <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-3">
              {values.map((v, i) => (
                <Reveal key={v.title} delay={((i % 3) + 1) as 1 | 2 | 3}>
                  <div className="card-hover h-full rounded-2xl border border-line bg-surface p-6">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <Icon name={v.icon} className="h-6 w-6" />
                    </span>
                    <h3 className="mt-4 text-lg font-bold text-ink">{v.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{v.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}