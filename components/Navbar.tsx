import Image from "next/image";
import Link from "next/link";

export default function Navbar() {
  const nav = [
    { label: "Flights", href: "/flights" },
    { label: "Tours", href: "/tours" },
    { label: "Hotels", href: "/hotels" },
    { label: "Visa", href: "/visa" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/images/Toursandtravls.jpg" alt="Bookingnear Travels & Tour Logo" width={44} height={44} className="h-10 w-10 rounded-full object-contain" priority />
            <span className="hidden sm:block font-semibold text-slate-900">Bookingnear</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="text-sm font-medium text-slate-700 hover:text-blue-700">{n.label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-slate-700 hover:text-blue-700">Login</Link>
            <Link href="/register" className="rounded-full bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">Sign Up</Link>
          </div>
        </div>
      </div>
    </header>
  );
}
