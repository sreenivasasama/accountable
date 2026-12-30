/** Money is held as whole cents. Cents are shown only when they are not zero. */
export function money(cents: number): string {
  const whole = cents % 100 === 0;
  return `US$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  })}`;
}

/** "US$11k", for places too narrow for the full figure. */
export function shortMoney(cents: number): string {
  const dollars = cents / 100;
  return dollars < 1000
    ? money(cents)
    : `US$${Math.round(dollars / 1000).toLocaleString("en-US")}k`;
}

/** Dollars typed by the user, as cents. Null if it is not an amount of zero or more. */
export function parseMoney(text: string): number | null {
  const match = text
    .replaceAll(",", "")
    .trim()
    .match(/^(\d{1,11})(?:\.(\d{1,2}))?$/);
  return match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : null;
}
