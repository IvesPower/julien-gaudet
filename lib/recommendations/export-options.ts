import { homedir } from "node:os";
import { join } from "node:path";

/** Options shared by the scripts that read a Letterboxd export. */

/** `--poster <list>:<rank>=<image>` flags: "<list>:<rank>" → URL or local file. */
export function parsePosterFlags(values: string[]): Map<string, string> {
  return new Map(
    values.map((value) => {
      const match = /^([a-z0-9-]+:\d+)=(.+)$/.exec(value);
      if (!match?.[1] || !match[2]) {
        throw new Error(`Invalid --poster "${value}".`);
      }
      return [match[1], match[2]];
    }),
  );
}

/** `--tmdb "<title> (<year>)=<id>"` flags: "<title> (<year>)" → TMDB id. */
export function parseTmdbFlags(values: string[]): Map<string, number> {
  return new Map(
    values.map((value) => {
      const match = /^(.+ \(\d{4}\))=(\d+)$/.exec(value);
      if (!match?.[1] || !match[2]) {
        throw new Error(`Invalid --tmdb "${value}".`);
      }
      return [match[1], Number(match[2])];
    }),
  );
}

/** Expands a leading `~`, which the shell leaves alone inside quotes. */
export const expandHome = (folder: string): string =>
  folder === "~" || folder.startsWith("~/")
    ? join(homedir(), folder.slice(1))
    : folder;
