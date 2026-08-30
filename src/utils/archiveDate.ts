import { SITE } from "@/config";

const archiveDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: SITE.timezone,
  year: "numeric",
  month: "2-digit",
});

export interface ArchiveDateParts {
  year: number;
  month: number;
}

export function getArchiveDateParts(date: Date): ArchiveDateParts {
  const parts = archiveDateFormatter.formatToParts(date);
  const year = Number(parts.find(part => part.type === "year")?.value);
  const month = Number(parts.find(part => part.type === "month")?.value);

  if (!year || !month) {
    throw new RangeError(`Invalid archive date: ${date.toISOString()}`);
  }

  return { year, month };
}
