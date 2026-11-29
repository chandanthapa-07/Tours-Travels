import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Image from "next/image";

const destinations = [
  { name: "Pokhara", region: "Nepal", desc: "Lakes & mountains" },
  { name: "Kathmandu", region: "Nepal", desc: "Heritage & culture" },
  { name: "Chitwan", region: "Nepal", desc: "Jungle safari" },
  { name: "Lumbini", region: "Nepal", desc: "Birthplace of Buddha" },
  { name: "Everest Region", region: "Nepal", desc: "Himalayan trekking" },
  { name: "International", region: "Worldwide", desc: "Global holidays" },
];

const packages = [
  { name: "Kathmandu Valley Tour", price: "NPR 12,500", days: "3 Days", desc: "Temples, heritage sites and local culture." },
  { name: "Pokhara Getaway", price: "NPR 18,000", days: "4 Days", desc: "Lakes, caves and mountain views." },
  { name: "Everest Base Camp", price: "NPR 1,20,000", days: "14 Days", desc: "Iconic Himalayan trekking adventure." },
];

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />
      <section className="relative bg-primary text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-5xl font-bold leading-tight">Discover Your Next Journey with Bookingnear</h1>
            <p className="mt-4 text-blue-100 text-lg">Flights, tours, hotels and travel services — all in one place.</p>
          </div>
          <form className="mt-8 bg-white rounded-2xl p-4 sm:p-6 shadow-xl text-slate-900">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input className="border rounded-lg px-3 py-2" placeholder="From" />
              <input className="border rounded-lg px-3 py-2" placeholder="To" />
              <input type="date" className="border rounded-lg px-3 py-2" />
              <select className="border rounded-lg px-3 py-2">
                <option>1 Passenger</option>
                <option>2 Passengers</option>
              </select>
            </div>
            <button type="submit" className="mt-4 w-full sm:w-auto rounded-lg bg-primary px-6 py-2 font-semibold text-white hover:bg-primary-dark">
              Search Flights
            </button>
          </form>
        </div>
      </section>
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-16 flex-1">
        <section>
          <h2 className="text-2xl font-bold text-text-primary">Popular Destinations</h2>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {destinations.map((d) => (
              <div key={d.name} className="rounded-xl bg-surface border border-border p-4 text-center">
                <Image src="/images/Toursandtravls.jpg" alt={d.name} width={80} height={80} className="mx-auto h-16 w-16 rounded-full object-contain" />
                <p className="mt-2 font-medium text-text-primary">{d.name}</p>
                <p className="text-xs text-text-secondary">{d.region}</p>
                <p className="text-xs text-text-secondary">{d.desc}</p>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-text-primary">Featured Packages</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((p) => (
              <div key={p.name} className="rounded-xl border border-border bg-surface p-5 shadow-sm">
                <Image src="/images/Toursandtravls.jpg" alt={p.name} width={400} height={200} className="w-full h-40 object-contain rounded-lg bg-slate-50" />
                <h3 className="mt-3 font-semibold text-text-primary">{p.name}</h3>
                <p className="text-sm text-text-secondary mt-1">{p.days}</p>
                <p className="text-sm text-text-secondary mt-1">{p.desc}</p>
                <p className="mt-3 font-bold text-primary">{p.price}</p>
                <button className="mt-3 text-sm text-primary font-medium">View Details →</button>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2 className="text-2xl font-bold text-text-primary">Why Choose Bookingnear</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {["Travel assistance", "Customized itineraries", "Booking support", "Customer service"].map((t) => (
              <div key={t} className="rounded-xl bg-surface border border-border p-5 text-center">
                <p className="font-medium text-text-primary">{t}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
