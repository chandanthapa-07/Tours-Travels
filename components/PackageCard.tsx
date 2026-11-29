import Image from "next/image";
import Link from "next/link";
import type { TourPackage } from "@/lib/content";

export default function PackageCard({ pkg }: { pkg: TourPackage }) {
  return (
    <article className="group card-hover flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="image-zoom relative h-52 w-full">
        <Image
          src={pkg.image}
          alt={`${pkg.title} — ${pkg.destination}`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover"
        />
        {pkg.tag && (
          <span className="absolute left-4 top-4 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-ink shadow-sm">
            {pkg.tag}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs font-medium text-muted">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11Z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
          {pkg.destination}
          <span className="text-line">•</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          {pkg.duration}
        </div>
        <h3 className="mt-2 text-lg font-bold text-ink">{pkg.title}</h3>
        <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">
          {pkg.desc}
        </p>
        <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted">
              Starting from
            </p>
            <p className="text-sm font-semibold text-ink">On request</p>
          </div>
          <Link
            href="/packages"
            className="btn-primary inline-flex items-center gap-1 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}