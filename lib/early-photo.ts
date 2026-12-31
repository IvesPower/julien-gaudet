import { LAST_ARRIVAL_KEY } from "./photo-order";

declare global {
  interface Window {
    /** The photo drawn by the inline script, until the page takes it. */
    earlyPhoto?: { id: string; image: HTMLImageElement };
  }
}

/**
 * Draws the arrival photo and starts fetching it, right after the list of
 * photos in the HTML: the page's scripts would only do it once they have
 * loaded and run. Same rules as the page: the photo named by the link, else
 * any photo but last visit's.
 *
 * It runs as the text of an inline script: it must not use anything from
 * outside its own body.
 */
function drawEarlyPhoto(lastArrivalKey: string): void {
  try {
    const list = document.currentScript?.previousElementSibling;
    const photos = [...(list?.querySelectorAll("figure[id]") ?? [])];
    let last: string | null = null;
    try {
      last = localStorage.getItem(lastArrivalKey);
    } catch {
      // Storage refused: any photo may come up.
    }
    const linked = decodeURIComponent(location.hash.slice(1));
    const others = photos.filter(({ id }) => id !== last);
    const photo =
      photos.find(({ id }) => id === linked) ??
      others[Math.floor(Math.random() * others.length)];
    const source = photo?.querySelector("img");
    if (!photo || !source) return;
    const image = new Image();
    image.fetchPriority = "high";
    image.sizes = source.sizes;
    image.srcset = source.srcset;
    window.earlyPhoto = { id: photo.id, image };
  } catch {
    // The page draws the photo itself once its scripts run.
  }
}

/** The inline script to put right after the list of photos. */
export const EARLY_PHOTO_SCRIPT = `(${drawEarlyPhoto.toString()})(${JSON.stringify(LAST_ARRIVAL_KEY)})`;
