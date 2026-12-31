import type { Page } from "@playwright/test";
import sharp from "sharp";

/** Linear value of an sRGB channel, from 0 to 255. */
function linear(value = 0) {
  const channel = value / 255;
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance (WCAG) of a color. */
function luminance([r, g, b]: Iterable<number>) {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function contrast(a: Iterable<number>, b: Iterable<number>) {
  const [first, second] = [luminance(a), luminance(b)];
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

/**
 * Lowest contrast of each text of the header (the burger's icon included)
 * with the pixels really painted behind it. axe cannot tell: the glass blurs
 * whatever the page scrolls behind it.
 */
export async function headerContrasts(page: Page) {
  // The final colors, not those of a transition.
  await page.addStyleTag({
    content: "header *, header *::before { transition: none !important; }",
  });
  const texts = await page
    .locator("header a, header button")
    .filter({ visible: true })
    .evaluateAll((nodes) =>
      nodes.map((node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        const { x, y, width, height } = range.getBoundingClientRect();
        const channels = getComputedStyle(node).color.match(/[\d.]+/g) ?? [];
        return {
          name: node.textContent.trim() || node.ariaLabel || "",
          color: channels.slice(0, 3).map(Number),
          box: { x, y, width, height },
        };
      }),
    );
  // The same header without its texts: what is left is their background.
  const hidden = await page.addStyleTag({
    content:
      ":root:root:root body header :is(a, button) { color: transparent !important; }",
  });
  const { data, info } = await sharp(await page.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  await hidden.evaluate((style: HTMLStyleElement) => style.remove());

  return texts.map(({ name, color, box }) => {
    let lowest = Infinity;
    for (let y = Math.floor(box.y); y < box.y + box.height; y += 1) {
      for (let x = Math.floor(box.x); x < box.x + box.width; x += 1) {
        const start = (y * info.width + x) * info.channels;
        const pixel = data.subarray(start, start + 3);
        lowest = Math.min(lowest, contrast(color, pixel));
      }
    }
    return { name, contrast: Math.round(lowest * 100) / 100 };
  });
}
