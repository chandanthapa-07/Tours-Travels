import Image from "next/image";
import Link from "next/link";

const columns = [
  {
    title: "Explore",
    links: [
      { label: "Destinations", href: "/destinations" },
      { label: "Tour Packages", href: "/packages" },
      { label: "Flights", href: "/flights" },
      { label: "About Us", href: "/about" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Contact", href: "/contact" },
      { label: "Why Bookingnear", href: "/#why" },
      { label: "Travel Services", href: "/#services" },
      { label: "Offers", href: "/#offers" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "FAQs", href: "/contact" },
      { label: "Privacy Policy", href: "/contact" },
      { label: "Terms & Conditions", href: "/contact" },
      { label: "Customer Portal", href: "/login" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-brand-deep text-white/75">
      <div className="container-width grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/images/Toursandtravls.jpg"
              alt="Bookingnear Travels & Tour logo"
              width={48}
              height={48}
              className="h-11 w-11 rounded-xl object-cover ring-1 ring-white/20"
            />
            <span className="flex flex-col leading-none">
              <span className="text-lg font-extrabold tracking-tight text-white">
                Bookingnear
              </span>
              <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-gold">
                Travels &amp; Tour
              </span>
            </span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed">
            Your trusted partner for flights, tours, hotels and travel services
            across Nepal and the world.
          </p>
          <div className="mt-5 flex gap-2">
            {["Facebook", "Instagram", "Twitter"].map((s) => (
              <span
                key={s}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-white"
                title={s}
              >
                {s[0]}
              </span>
            ))}
          </div>
        </div>

        {columns.map((col) => (
          <div key={col.title}>
            <h4 className="text-sm font-semibold uppercase tracking-wide text-white">
              {col.title}
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className="transition-colors hover:text-gold"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10">
        <div className="container-width flex flex-col items-center justify-between gap-3 py-5 text-xs sm:flex-row">
          <p>© 2026 Bookingnear Travels &amp; Tour. All rights reserved.</p>
          <p className="flex items-center gap-4">
            <span>Kathmandu, Nepal</span>
            <span className="hidden sm:inline text-white/30">•</span>
            <a href="mailto:info@bookingnear.com" className="hover:text-gold">
              info@bookingnear.com
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}