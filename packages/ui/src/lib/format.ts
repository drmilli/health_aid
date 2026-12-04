const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" });

/** Money is stored as integer kobo. Never pass floats. */
export function formatNaira(kobo: number): string {
  if (!Number.isInteger(kobo)) throw new TypeError("Amount must be an integer number of kobo");
  return naira.format(kobo / 100);
}

/** Timestamps are UTC on the wire; display in Lagos time unless the user chooses otherwise. */
export function formatDateTime(isoUtc: string, timeZone = "Africa/Lagos"): string {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone }).format(
    new Date(isoUtc),
  );
}

export function formatDate(isoDate: string, timeZone = "Africa/Lagos"): string {
  return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone }).format(new Date(isoDate));
}
