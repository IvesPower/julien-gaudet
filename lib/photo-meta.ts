import type { AppLocale } from "@/i18n/routing";
import type { ResolvedPhoto, ResolvedText } from "@/lib/content";

export type PhotoMeta = {
  place?: ResolvedText;
  /** `iso` for `<time dateTime>`, `text` as shown ("31 juillet 2023"). */
  date?: { iso: string; text: string };
};

/** The place and the date of a photo, shown on one line under it. */
export function photoMeta(
  photo: Pick<ResolvedPhoto, "place" | "takenAt">,
  locale: AppLocale,
): PhotoMeta {
  const meta: PhotoMeta = {};
  if (photo.place) meta.place = photo.place;
  if (photo.takenAt) {
    meta.date = {
      iso: photo.takenAt,
      text: new Intl.DateTimeFormat(locale, {
        dateStyle: "long",
        timeZone: "UTC",
      }).format(new Date(photo.takenAt)),
    };
  }
  return meta;
}
