// Syncs a folder of original photos with a photo collection: its JSON file in
// content/ and its served JPEGs in public/.
// Usage: pnpm photos:meta [--collection gallery|conferences] <folder>
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type PhotoCollection,
  photoCollections,
} from "../lib/photos/collections.ts";
import { syncPhotos } from "../lib/photos/sync.ts";

const usage =
  "Usage: pnpm photos:meta [--collection gallery|conferences] <folder>";

const args = process.argv.slice(2);
let collectionName = "gallery";
const collectionFlag = args.indexOf("--collection");
if (collectionFlag !== -1) {
  collectionName = args[collectionFlag + 1] ?? "";
  args.splice(collectionFlag, 2);
}
const isCollection = (name: string): name is PhotoCollection =>
  Object.hasOwn(photoCollections, name);
if (!isCollection(collectionName)) {
  console.error(`Unknown collection "${collectionName}".\n${usage}`);
  process.exit(1);
}
const collection = photoCollections[collectionName];

const folder = args[0];
if (folder === undefined || folder === "") {
  console.error(usage);
  process.exit(1);
}

const sourceDir =
  folder === "~" || folder.startsWith("~/")
    ? join(homedir(), folder.slice(1))
    : folder;

const report = await syncPhotos({
  sourceDir,
  contentDir: fileURLToPath(new URL("../content", import.meta.url)),
  publicDir: fileURLToPath(
    new URL(`../public/${collection.publicSubdir}`, import.meta.url),
  ),
  jsonFileName: collection.json,
});

const lines: Array<[string, string[]]> = [
  ["Added", report.added],
  ["Updated", report.updated],
  ["Renamed", report.renamed.map(({ from, to }) => `${from} -> ${to}`)],
  ["Original missing", report.missing],
  ["Ignored files", report.ignored],
  ["Unknown cameras", report.unknownCameras],
  ["Served files matching no entry", report.orphans],
  [`Missing alt text (fill in ${collection.json})`, report.missingAlt],
];
let printed = false;
for (const [label, items] of lines) {
  if (items.length === 0) continue;
  console.log(`${label} (${items.length}): ${items.join(", ")}`);
  printed = true;
}
if (!printed) console.log("Everything is up to date.");
