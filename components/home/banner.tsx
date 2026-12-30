import type { ComponentProps, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import styles from "./banner.module.css";

/** The banners of the first screen, one above the other. */
export function Banners({ children }: { children: ReactNode }) {
  return <div className={styles.banners}>{children}</div>;
}

/** A piece of news on the first screen: a tag, a few words, a link. */
export function Banner({
  href,
  tag,
  children,
}: {
  href: ComponentProps<typeof Link>["href"];
  tag: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={styles.banner}>
      <span className={styles.tag}>{tag}</span> <span>{children}</span>
      <span className={styles.arrow} aria-hidden="true">
        →
      </span>
    </Link>
  );
}
