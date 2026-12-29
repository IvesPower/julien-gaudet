import type { RecapFilm, Recap } from "../schemas.ts";

/**
 * Reads the CSV files of a Letterboxd data export (Settings → Data → Export).
 * Format checked on a real export (21 December 2026): a list file starts with
 * "Letterboxd list export v7", a block describing the list, a blank line, then
 * the films under "Position,Name,Year,URL,Description".
 */

export type ExportFilm = {
  position: number;
  name: string;
  year: number;
  url: string;
};

/** RFC 4180: quoted fields, doubled quotes, commas and line breaks in quotes, CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const FILMS_HEADER = ["Position", "Name", "Year", "URL"];

/** The films of a list export, in list order. */
export function parseListExport(text: string): ExportFilm[] {
  const rows = parseCsv(text);
  const header = rows.findIndex((row) =>
    FILMS_HEADER.every((name, i) => row[i] === name),
  );
  if (rows[0]?.[0] !== "Letterboxd list export v7" || header === -1) {
    throw new Error("not a Letterboxd list export");
  }
  return rows
    .slice(header + 1)
    .filter((row) => row.length >= 4 && row[0] !== "")
    .map(([position = "", name = "", year = "", url = ""]) => ({
      position: Number(position),
      name,
      year: Number(year),
      url,
    }));
}

/** `ratings.csv`: film link (`https://boxd.it/…`) → rating out of 5. */
export function parseRatings(text: string): Map<string, number> {
  const [header = [], ...rows] = parseCsv(text);
  const uri = header.indexOf("Letterboxd URI");
  const rating = header.indexOf("Rating");
  return new Map(
    rows
      .filter((row) => row[uri] && row[rating])
      .map((row) => [row[uri] ?? "", Number(row[rating])]),
  );
}

function toRecapFilm(
  film: ExportFilm,
  ratings: Map<string, number>,
): RecapFilm {
  const rating = ratings.get(film.url);
  return {
    rank: film.position,
    title: film.name,
    year: film.year,
    url: film.url,
    ...(rating === undefined ? {} : { rating }),
  };
}

/** The recap of a year, without covers. */
export function buildRecap(
  top: ExportFilm[],
  catchUps: ExportFilm[],
  ratings: Map<string, number>,
): Recap {
  return {
    topFilms: top.map((film) => toRecapFilm(film, ratings)),
    catchUps: catchUps.map((film) => toRecapFilm(film, ratings)),
  };
}
