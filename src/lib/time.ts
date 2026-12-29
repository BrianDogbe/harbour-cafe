// Times are shown in the café's own time zone (Ghana), whatever the server or visitor uses.
const CAFE_TIME_ZONE = "Africa/Accra";

export function formatCafeTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: CAFE_TIME_ZONE,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
