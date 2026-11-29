import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid gap-8 md:grid-cols-4">
        <div>
          <Image
            src="/images/Toursandtravls.jpg"
            alt="Bookingnear Travels & Tour Logo"
            width={60}
            height={60}
            className="h-14 w-14 rounded-full object-contain bg-white p-1"
          />
          <p className="mt-3 text-sm">Your trusted partner for flights, tours and travel services.</p>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3">Quick Links</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/about">About Us</Link></li>
            <li><Link href="/services">Services</Link></li>
            <li><Link href="/tours">Tours</Link></li>
            <li><Link href="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3">Support</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/faq">FAQs</Link></li>
            <li><Link href="/privacy">Privacy Policy</Link></li>
            <li><Link href="/terms">Terms & Conditions</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3">Contact</h4>
          <p className="text-sm">Kathmandu, Nepal</p>
          <p className="text-sm">info@bookingnear.com</p>
          <p className="text-sm">+977 9800000000</p>
        </div>
      </div>
      <div className="border-t border-slate-800 text-center text-xs py-4">© 2026 Bookingnear Travels & Tour. All rights reserved.</div>
    </footer>
  );
}
