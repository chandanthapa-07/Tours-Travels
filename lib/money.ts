export function toPaise(npr: number): number {
  return Math.round(npr * 100);
}

export function fromPaise(paise: number | null | undefined): number {
  return (paise ?? 0) / 100;
}

export function formatNpr(paise: number | null | undefined): string {
  const n = fromPaise(paise);
  return `NPR ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function formatDate(unixSeconds: number | null | undefined): string {
  if (!unixSeconds) return "—";
  return new Date(unixSeconds * 1000).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(unixSeconds: number | null | undefined): string {
  if (!unixSeconds) return "—";
  return new Date(unixSeconds * 1000).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}