import Image from "next/image";
import Link from "next/link";
import type { Destination } from "@/lib/content";

export default function DestinationCard({
  destination,
}: {
  destination: Destination;
}) {
  return (
    <Link
      href="/destinations"
      className="group card-hover block overflow-hidden rounded-2xl border border-line bg-surface"
    >
      <div className="image-zoom relative h-56 w-full sm:h-64">
        <Image
          src={destination.image}
          alt={`${destination.name} — ${destination.desc}`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-brand shadow-sm backdrop-blur">
          {destination.region}
        </span>
        <div className="absolute inset-x-4 bottom-4">
          <h3 className="text-xl font-bold text-white drop-shadow-sm">
            {destination.name}
          </h3>
        </div>
      </div>
      <div className="p-5">
        <p className="text-sm leading-relaxed text-muted">{destination.desc}</p>
        <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand">
          Explore
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform duration-300 group-hover:translate-x-1"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>
    </Link>
  );
}