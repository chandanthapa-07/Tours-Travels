import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Footer from "@/components/Footer";

const destinations = ["Kathmandu", "Pokhara", "Everest", "Lumbini", "Chitwan"];
const packages = [
  { name: "Kathmandu Valley Tour", price: "NPR 12,500", days: "3 Days" },
  { name: "Pokhara Getaway", price: "NPR 18,000", days: "4 Days" },
  { name: "Everest Base Camp", price: "NPR 1,20,000", days: "14 Days" },
];

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <Hero />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-16 flex-1">
        <section>
          <h2 className="text-2xl font-bold text-slate-900">Popular Destinations</h2>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {destinations.map((d) => (
              <div key={d} className="rounded-xl bg-slate-100 p-4 text-center font-medium text-slate-800">{d}</div>
            ))}
          </div>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-slate-900">Featured Packages</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((p) => (
              <div key={p.name} className="rounded-xl border border-slate-200 p-5">
                <h3 className="font-semibold text-slate-900">{p.name}</h3>
                <p className="text-sm text-slate-500 mt-1">{p.days}</p>
                <p className="mt-3 font-bold text-blue-700">{p.price}</p>
                <button className="mt-3 text-sm text-blue-700 font-medium">View Details →</button>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-slate-900">Why Choose Us</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {["Trusted Service", "Best Prices", "24/7 Support"].map((t) => (
              <div key={t} className="rounded-xl bg-blue-50 p-5 text-center font-medium text-blue-900">{t}</div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
