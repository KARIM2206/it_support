export function averageResolutionMinutes(
  tickets: ReadonlyArray<{ createdAt: Date; resolvedAt: Date | null }>
): number | null {
  let sumMin = 0;
  let count = 0;

  for (const t of tickets) {
    if (!t.resolvedAt) continue;
    const diffMin = (t.resolvedAt.getTime() - t.createdAt.getTime()) / 60_000;
    if (diffMin >= 0) {
      sumMin += diffMin;
      count++;
    }
  }

  if (count === 0) return null;
  return Math.round(sumMin / count);
}

export function formatDurationMinutes(minutes: number | null): string {
  if (minutes === null || !Number.isFinite(minutes)) return "—";
  if (minutes < 60) return `${Math.round(minutes)}m`;

  const totalHours = Math.floor(minutes / 60);
  const remMins = Math.round(minutes % 60);

  if (totalHours < 24) {
    return remMins > 0 ? `${totalHours}h ${remMins}m` : `${totalHours}h`;
  }

  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}
