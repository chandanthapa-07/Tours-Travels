import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";
import DestinationCard from "@/components/DestinationCard";
import PackageCard from "@/components/PackageCard";
import FlightSearch from "@/components/FlightSearch";
import Icon from "@/components/Icon";
import {
  destinations,
  packages,
  services,
  testimonials,
} from "@/lib/content";

const whyItems = [
  {
    icon: "map" as const,
    title: "Local Expertise",
    desc: "Born in Nepal, we know every trail, temple and hidden gem.",
  },
  {
    icon: "star" as const,
    title: "Tailor-Made Trips",
    desc: "Itineraries crafted around your interests, pace and budget.",
  },
  {
    icon: "headset" as const,
    title: "24/7 Support",
    desc: "A dedicated team by your side before, during and after travel.",
  },
  {
    icon: "wallet" as const,
    title: "Trusted Value",
    desc: "Transparent pricing and handpicked partners you can rely on.",
  },
];

const gallery = [
  { src: "/images/gallery-1.jpg", alt: "Trekkers on a Himalayan trail in Nepal" },
  { src: "/images/gallery-2.jpg", alt: "A colourful temple festival in Kathmandu" },
  { src: "/images/gallery-3.jpg", alt: "Paragliding over Pokhara" },
  { src: "/images/gallery-4.jpg", alt: "Safari in the Chitwan jungle" },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />

      {/* 1. HERO */}
      <section className="relative">
        <div className="relative h-[560px] w-full sm:h-[620px] lg:h-[680px]">
          <Image
            src="/images/hero.jpg"
            alt="A serene Himalayan lake framed by snow-capped mountains in Nepal"
            fill
            preload
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/60" />
          <div className="container-width relative flex h-full flex-col justify-center">
            <Reveal className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                Nepal &amp; the world
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Discover Your Next Journey
              </h1>
              <p className="mt-5 max-w-xl text-lg text-white/90">
                Explore Nepal and the world with Bookingnear — flights, tours and
                travel services, all in one place.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/destinations"
                  className="btn-primary rounded-full bg-brand px-7 py-3.5 text-sm font-semibold text-white"
                >
                  Explore Destinations
                </Link>
                <Link
                  href="/packages"
                  className="btn-outline rounded-full border border-white/60 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/20"
                >
                  Discover Packages
                </Link>
              </div>
            </Reveal>
          </div>
        </div>

        {/* Overlapping search panel */}
        <div className="container-width relative z-10 -mt-20 sm:-mt-24">
          <Reveal delay={1}>
            <FlightSearch />
          </Reveal>
        </div>
      </section>

      {/* 2. POPULAR DESTINATIONS */}
      <section className="section-padding bg-white">
        <div className="container-width">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              align="left"
              eyebrow="Popular destinations"
              title="Where will you go next?"
              description="From Himalayan peaks to tropical shores, find a place that moves you."
            />
            <Reveal delay={1}>
              <Link
                href="/destinations"
                className="btn-outline hidden shrink-0 items-center gap-1 rounded-full border border-line px-5 py-2.5 text-sm font-semibold text-brand hover:border-brand sm:inline-flex"
              >
                View all destinations
              </Link>
            </Reveal>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {destinations.map((d, i) => (
              <Reveal key={d.name} delay={((i % 3) + 1) as 1 | 2 | 3}>
                <DestinationCard destination={d} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FEATURED PACKAGES */}
      <section className="section-padding bg-cream">
        <div className="container-width">
          <SectionHeading
            eyebrow="Featured packages"
            title="Handpicked journeys"
            description="Thoughtfully designed itineraries for every kind of traveller."
          />
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {packages.slice(0, 3).map((p, i) => (
              <Reveal key={p.title} delay={((i % 3) + 1) as 1 | 2 | 3}>
                <PackageCard pkg={p} />
              </Reveal>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link
              href="/packages"
              className="btn-primary inline-flex rounded-full bg-brand px-7 py-3 text-sm font-semibold text-white"
            >
              Browse all packages
            </Link>
          </div>
        </div>
      </section>

      {/* 4. DOMESTIC NEPAL TOURS */}
      <section className="section-padding bg-white">
        <div className="container-width">
          <SectionHeading
            eyebrow="Domestic Nepal tours"
            title="Explore closer to home"
            description="Discover the best of Nepal, from lakeside towns to the roof of the world."
          />
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {destinations.slice(0, 4).map((d, i) => (
              <Reveal key={d.name} delay={((i % 4) + 1) as 1 | 2 | 3 | 4}>
                <Link
                  href="/packages"
                  className="group card-hover block overflow-hidden rounded-2xl border border-line bg-surface"
                >
                  <div className="image-zoom relative h-40 w-full">
                    <Image
                      src={d.image}
                      alt={`${d.name} tour`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    <h3 className="absolute inset-x-4 bottom-3 text-lg font-bold text-white">
                      {d.name}
                    </h3>
                  </div>
                  <div className="flex items-center justify-between p-4">
                    <span className="text-sm text-muted">{d.region}</span>
                    <span className="text-sm font-semibold text-brand transition-transform group-hover:translate-x-1">
                      →
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. INTERNATIONAL HOLIDAYS */}
      <section className="section-padding bg-cream">
        <div className="container-width">
          <SectionHeading
            eyebrow="International holidays"
            title="Beyond borders"
            description="Curated international escapes with the same care and local insight."
          />
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                image: "/images/international.jpg",
                title: "Greek Island Getaway",
                desc: "Santorini sunsets and Aegean blues.",
              },
              {
                image: "/images/international-holidays.jpg",
                title: "Maldives Escape",
                desc: "Overwater villas and turquoise lagoons.",
              },
              {
                image: "/images/pkg-international.jpg",
                title: "Bali Discovery",
                desc: "Temples, terraces and tropical calm.",
              },
            ].map((d, i) => (
              <Reveal key={d.title} delay={((i % 3) + 1) as 1 | 2 | 3}>
                <Link
                  href="/packages"
                  className="group card-hover relative block h-72 overflow-hidden rounded-2xl"
                >
                  <Image
                    src={d.image}
                    alt={d.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute inset-x-5 bottom-5">
                    <h3 className="text-xl font-bold text-white">{d.title}</h3>
                    <p className="mt-1 text-sm text-white/85">{d.desc}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. WHY CHOOSE */}
      <section id="why" className="section-padding bg-white">
        <div className="container-width">
          <SectionHeading
            eyebrow="Why choose Bookingnear"
            title="Travel with confidence"
            description="A local team that treats your journey like their own."
          />
          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {whyItems.map((w, i) => (
              <Reveal key={w.title} delay={((i % 4) + 1) as 1 | 2 | 3 | 4}>
                <div className="card-hover h-full rounded-2xl border border-line bg-surface p-6">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Icon name={w.icon} className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-ink">{w.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {w.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. TRAVEL SERVICES */}
      <section id="services" className="section-padding bg-cream">
        <div className="container-width">
          <SectionHeading
            eyebrow="Travel services"
            title="Everything for your trip"
            description="One partner for every step of your journey."
          />
          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s, i) => (
              <Reveal key={s.title} delay={((i % 3) + 1) as 1 | 2 | 3}>
                <div className="card-hover flex h-full items-start gap-4 rounded-2xl border border-line bg-surface p-6">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                    <Icon name={s.icon} className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-ink">{s.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      {s.desc}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 8. SPECIAL OFFERS */}
      <section id="offers" className="bg-white">
        <div className="container-width section-padding">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl">
              <Image
                src="/images/cta.jpg"
                alt="Prayer flags fluttering against a Himalayan backdrop"
                fill
                sizes="100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-brand-deep/95 via-brand-deep/80 to-brand-deep/40" />
              <div className="relative flex flex-col items-start gap-6 p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-xl">
                  <span className="inline-block rounded-full bg-gold px-4 py-1 text-xs font-bold uppercase tracking-wide text-ink">
                    Special offers
                  </span>
                  <h2 className="mt-4 text-3xl font-extrabold text-white sm:text-4xl">
                    Early-bird Himalayan escapes
                  </h2>
                  <p className="mt-3 text-white/85">
                    Book ahead for selected departures and enjoy added value on
                    flights, stays and guided tours.
                  </p>
                </div>
                <Link
                  href="/packages"
                  className="btn-primary shrink-0 rounded-full bg-gold px-7 py-3.5 text-sm font-bold text-ink"
                >
                  View offers
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 9. TESTIMONIALS */}
      <section className="section-padding bg-cream">
        <div className="container-width">
          <SectionHeading
            eyebrow="Happy travellers"
            title="Stories from the road"
            description="Real experiences from the people who travelled with us."
          />
          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {testimonials.map((t, i) => (
              <Reveal key={t.name} delay={((i % 3) + 1) as 1 | 2 | 3}>
                <figure className="card-hover flex h-full flex-col rounded-2xl border border-line bg-surface p-6">
                  <div className="flex gap-0.5 text-gold">
                    {Array.from({ length: 5 }).map((_, k) => (
                      <Icon key={k} name="star" className="h-5 w-5 fill-gold" />
                    ))}
                  </div>
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-ink/90">
                    “{t.quote}”
                  </blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                      {t.initials}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-ink">
                        {t.name}
                      </span>
                      <span className="block text-xs text-muted">
                        {t.location}
                      </span>
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 10. GALLERY / INSPIRATION */}
      <section className="section-padding bg-white">
        <div className="container-width">
          <SectionHeading
            eyebrow="Travel inspiration"
            title="A glimpse of the journey"
            description="Moments that make travel unforgettable."
          />
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {gallery.map((g, i) => (
              <Reveal
                key={g.src}
                delay={((i % 4) + 1) as 1 | 2 | 3 | 4}
                className={i === 0 || i === 3 ? "lg:col-span-1" : ""}
              >
                <div className="image-zoom relative h-44 w-full overflow-hidden rounded-2xl sm:h-56">
                  <Image
                    src={g.src}
                    alt={g.alt}
                    fill
                    sizes="(max-width: 1024px) 50vw, 25vw"
                    className="object-cover"
                  />
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 11. FOOTER */}
      <Footer />
    </div>
  );
}