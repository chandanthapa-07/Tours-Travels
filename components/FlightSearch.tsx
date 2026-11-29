"use client";

import { useState } from "react";

type TripType = "round" | "oneway" | "multi";

export default function FlightSearch({ variant = "hero" }: { variant?: "hero" | "page" }) {
  const [trip, setTrip] = useState<TripType>("round");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [depart, setDepart] = useState("");
  const [ret, setRet] = useState("");
  const [pax, setPax] = useState("1");
  const [result, setResult] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!from || !to || !depart) {
      setResult("Please fill in From, To and Departure date to search.");
      return;
    }
    setResult(
      `Preview search: ${from} → ${to} · ${depart}${
        trip === "round" && ret ? ` – ${ret}` : ""
      } · ${pax} passenger(s). Live fares will appear once our flight engine is connected.`
    );
  }

  const field =
    "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70";
  const label = "mb-1.5 block text-xs font-semibold text-ink";

  return (
    <div
      className={
        variant === "hero"
          ? "rounded-2xl border border-line bg-white p-5 shadow-[0_24px_60px_-24px_rgba(23,43,58,0.35)] sm:p-6"
          : "rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6"
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(
          [
            ["round", "Round trip"],
            ["oneway", "One way"],
            ["multi", "Multi-city"],
          ] as [TripType, string][]
        ).map(([val, text]) => (
          <button
            key={val}
            type="button"
            onClick={() => setTrip(val)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              trip === val
                ? "bg-brand text-white"
                : "bg-brand-soft text-brand hover:bg-brand/10"
            }`}
          >
            {text}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-2">
          <label className={label} htmlFor="from">From</label>
          <input
            id="from"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={field}
            placeholder="City or airport"
          />
        </div>
        <div className="lg:col-span-2">
          <label className={label} htmlFor="to">To</label>
          <input
            id="to"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={field}
            placeholder="City or airport"
          />
        </div>
        <div className="lg:col-span-2">
          <label className={label} htmlFor="depart">Departure</label>
          <input
            id="depart"
            type="date"
            value={depart}
            onChange={(e) => setDepart(e.target.value)}
            className={field}
          />
        </div>
        <div className="lg:col-span-2">
          <label className={label} htmlFor="return">Return</label>
          <input
            id="return"
            type="date"
            value={ret}
            onChange={(e) => setRet(e.target.value)}
            disabled={trip !== "round"}
            className={`${field} disabled:cursor-not-allowed disabled:bg-cream disabled:text-muted`}
          />
        </div>
        <div className="lg:col-span-2">
          <label className={label} htmlFor="pax">Passengers</label>
          <select
            id="pax"
            value={pax}
            onChange={(e) => setPax(e.target.value)}
            className={field}
          >
            {["1", "2", "3", "4", "5", "6"].map((n) => (
              <option key={n} value={n}>
                {n} {n === "1" ? "Passenger" : "Passengers"}
              </option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-2 lg:flex lg:items-end">
          <button
            type="submit"
            className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            Search Flights
          </button>
        </div>
      </form>

      {result && (
        <p
          role="status"
          className="mt-4 rounded-xl border border-brand/20 bg-brand-soft px-4 py-3 text-sm text-brand-dark"
        >
          {result}
        </p>
      )}
    </div>
  );
}