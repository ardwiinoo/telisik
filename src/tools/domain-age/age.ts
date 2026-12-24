/** Time between two dates in calendar units, as people say it: "3 years, 2 months". */
export function exactAge(from: string, now = new Date()): string {
  const start = new Date(from);
  let months = (now.getUTCFullYear() - start.getUTCFullYear()) * 12 + now.getUTCMonth() - start.getUTCMonth();
  const after = (count: number) => {
    // The 31st plus one month is the last day of a shorter month, not the start of the next.
    const lastDay = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + count + 1, 0)).getUTCDate();
    return Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + count, Math.min(start.getUTCDate(), lastDay), start.getUTCHours(), start.getUTCMinutes(), start.getUTCSeconds());
  };
  if (after(months) > now.getTime()) months--;
  const days = Math.max(0, Math.floor((now.getTime() - after(months)) / 86_400_000));
  const parts = [[Math.floor(months / 12), "year"], [months % 12, "month"], [days, "day"]] as const;
  const shown = parts.filter(([count]) => count > 0).slice(0, 2).map(([count, unit]) => `${count} ${unit}${count === 1 ? "" : "s"}`);
  return shown.join(", ") || "Less than a day";
}
