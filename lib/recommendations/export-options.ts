import { homedir } from "node:os";
import { join } from "node:path";

/** Options shared by the scripts that read a Letterboxd export. */

/** `--poster <rank>=<image>` flags: rank → image URL or local file. */
export function parsePosterFlags(values: string[]): Map<number, string> {
  return new Map(
    values.map((value) => {
      const match = /^(\d+)=(.+)$/.exec(value);
      if (!match?.[1] || !match[2]) {
        throw new Error(`Invalid --poster "${value}".`);
      }
      return [Number(match[1]), match[2]];
    }),
  );
}

/** Expands a leading `~`, which the shell leaves alone inside quotes. */
export const expandHome = (folder: string): string =>
  folder === "~" || folder.startsWith("~/")
    ? join(homedir(), folder.slice(1))
    : folder;
