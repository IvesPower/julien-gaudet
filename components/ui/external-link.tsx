import { type ComponentProps, useId } from "react";
import { useTranslations } from "next-intl";

/**
 * A link to another site: it opens in a new tab, so the visitor keeps this
 * site open. Screen readers hear "opens in a new tab" as the link's
 * description, so its name stays the visible text.
 */
export function ExternalLink({
  children,
  ...props
}: Omit<ComponentProps<"a">, "target" | "rel"> & { href: string }) {
  const t = useTranslations("Layout");
  const hint = useId();
  return (
    <a
      {...props}
      target="_blank"
      rel="noopener noreferrer"
      aria-describedby={hint}
    >
      {children}
      {/* Hidden text still serves as a description (aria-describedby). */}
      <span id={hint} hidden>
        {t("newTab")}
      </span>
    </a>
  );
}
