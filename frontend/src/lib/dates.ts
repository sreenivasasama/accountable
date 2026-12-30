/** Dates without a time are YYYY-MM-DD strings, so they never shift between time zones. */

const pad = (n: number) => String(n).padStart(2, "0");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function localDate(value = new Date()): string {
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

/** For a datetime-local input. */
export function localDateTime(value = new Date()): string {
  return `${localDate(value)}T${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

/** "29 Dec", with the year when it is not this year. */
export function formatDate(date: string, today = localDate()): string {
  const [year, month, day] = date.split("-").map(Number);
  const short = `${day} ${MONTHS[month - 1]}`;
  return date.startsWith(today.slice(0, 4)) ? short : `${short} ${String(year).slice(2)}`;
}

export const formatTime = (at: string, today = localDate()) =>
  formatDate(localDate(new Date(at)), today);

export const monthName = (month: string) => MONTHS[Number(month.slice(5, 7)) - 1];

export function followUpStatus(
  date: string,
  today = localDate(),
): "overdue" | "today" | "upcoming" {
  return date < today ? "overdue" : date === today ? "today" : "upcoming";
}
