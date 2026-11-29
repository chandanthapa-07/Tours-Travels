import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageHero from "@/components/PageHero";
import PackageCard from "@/components/PackageCard";
import Reveal from "@/components/Reveal";
import { packages } from "@/lib/content";

export const metadata: Metadata = { title: "Tour Packages" };

export default function PackagesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <PageHero
          image="/images/packages-hero.jpg"
          alt="A trekking trail winding through the Himalayas"
          eyebrow="Tour packages"
          title="Journeys worth taking"
          description="Browse our curated itineraries across Nepal and beyond. Every trip can be tailored to you."
        />
        <section className="section-padding">
          <div className="container-width">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((p, i) => (
                <Reveal key={p.title} delay={((i % 3) + 1) as 1 | 2 | 3}>
                  <PackageCard pkg={p} />
                </Reveal>
              ))}
            </div>
            <Reveal>
              <p className="mt-10 text-center text-sm text-muted">
                Prices and availability are confirmed on enquiry. All packages
                can be customised to your dates and interests.
              </p>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}