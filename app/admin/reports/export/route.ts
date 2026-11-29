import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/roles";

export const instant = false;

function csvCell(v: unknown) {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const range = sp.range || "30";
  const days = range === "all" ? null : parseInt(range, 10);
  const since = days ? Math.floor(Date.now() / 1000) - days * 86400 : 0;
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT b.reference, b.packageName, b.destinationName, b.travelDate, b.adults, b.children, b.totalPricePaise, b.status, b.paymentStatus, b.createdAt, u.name customer FROM bookings b LEFT JOIN users u ON u.id = b.customerId WHERE b.createdAt >= ? ORDER BY b.createdAt DESC"
    )
    .all(since) as Record<string, unknown>[];

  const header = ["Reference", "Customer", "Package", "Destination", "TravelDate", "Adults", "Children", "TotalNPR", "Status", "PaymentStatus", "CreatedAt"];
  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.reference,
        r.customer,
        r.packageName,
        r.destinationName,
        r.travelDate,
        r.adults,
        r.children,
        r.totalPricePaise ? (Number(r.totalPricePaise) / 100).toFixed(2) : "",
        r.status,
        r.paymentStatus,
        r.createdAt ? new Date(Number(r.createdAt) * 1000).toISOString() : "",
      ]
        .map(csvCell)
        .join(",")
    );
  }

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bookingnear-bookings-${range}.csv"`,
    },
  });
}