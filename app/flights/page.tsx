import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageHero from "@/components/PageHero";
import FlightSearch from "@/components/FlightSearch";
import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";
import Icon from "@/components/Icon";

export const metadata: Metadata = { title: "Flights" };

const features = [
  { icon: "wallet" as const, title: "Best fares", desc: "Compare domestic and international options in one place." },
  { icon: "clock" as const, title: "Flexible times", desc: "Choose departure and return dates that suit you." },
  { icon: "headset" as const, title: "Expert help", desc: "Our team assists with changes and special requests." },
];

export default function FlightsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <PageHero
          image="/images/flights-hero.jpg"
          alt="An airplane wing above the clouds"
          eyebrow="Flights"
          title="Find your perfect flight"
          description="Search domestic and international flights with Bookingnear."
        />

        <section className="container-width relative z-10 -mt-14 pb-4">
          <Reveal>
            <FlightSearch variant="page" />
          </Reveal>
        </section>

        <section className="section-padding">
          <div className="container-width">
            <SectionHeading
              eyebrow="Why book with us"
              title="A smoother way to fly"
            />
            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-3">
              {features.map((f, i) => (
                <Reveal key={f.title} delay={((i % 3) + 1) as 1 | 2 | 3}>
                  <div className="card-hover h-full rounded-2xl border border-line bg-surface p-6">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <Icon name={f.icon} className="h-6 w-6" />
                    </span>
                    <h3 className="mt-4 text-lg font-bold text-ink">{f.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.desc}</p>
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