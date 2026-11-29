import Image from "next/image";
import Reveal from "@/components/Reveal";

type PageHeroProps = {
  image: string;
  alt: string;
  eyebrow: string;
  title: string;
  description: string;
};

export default function PageHero({
  image,
  alt,
  eyebrow,
  title,
  description,
}: PageHeroProps) {
  return (
    <section className="relative">
      <div className="relative h-[300px] w-full sm:h-[360px]">
        <Image
          src={image}
          alt={alt}
          fill
          preload
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/60" />
        <div className="container-width relative flex h-full flex-col justify-center">
          <Reveal className="max-w-2xl">
            <span className="inline-block rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur">
              {eyebrow}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              {title}
            </h1>
            <p className="mt-3 max-w-xl text-white/90">{description}</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}