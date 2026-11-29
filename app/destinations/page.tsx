import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageHero from "@/components/PageHero";
import DestinationCard from "@/components/DestinationCard";
import Reveal from "@/components/Reveal";
import { destinations } from "@/lib/content";

export const metadata: Metadata = { title: "Destinations" };

export default function DestinationsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <PageHero
          image="/images/destinations-hero.jpg"
          alt="A collage of famous world travel landmarks"
          eyebrow="Destinations"
          title="Find your next adventure"
          description="Explore the places our travellers love, from the Himalayas to the world beyond."
        />
        <section className="section-padding">
          <div className="container-width">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {destinations.map((d, i) => (
                <Reveal key={d.name} delay={((i % 3) + 1) as 1 | 2 | 3}>
                  <DestinationCard destination={d} />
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