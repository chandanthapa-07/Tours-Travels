export default function Hero() {
  return (
    <section className="relative bg-gradient-to-b from-blue-900 to-blue-700 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-5xl font-bold leading-tight">
            Discover Your Next Journey with Bookingnear
          </h1>
          <p className="mt-4 text-blue-100 text-lg">
            Flights, tours, hotels and travel services — all in one place.
          </p>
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
          <button type="submit" className="mt-4 w-full sm:w-auto rounded-lg bg-blue-700 px-6 py-2 font-semibold text-white hover:bg-blue-800">
            Search Flights
          </button>
        </form>
      </div>
    </section>
  );
}
