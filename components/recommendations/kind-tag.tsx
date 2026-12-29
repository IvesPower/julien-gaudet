import type { ReactNode } from "react";
import { type Kind, KindIcon } from "./kind-icon";
import styles from "./kind-tag.module.css";

/** Tells a film from a book, a series, a game or a playlist at a glance. */
export function KindTag({
  kind,
  children,
}: {
  kind: Kind;
  children: ReactNode;
}) {
  return (
    <span className={`${styles.tag} ${styles[kind]}`}>
      <KindIcon kind={kind} size={15} />
      {children}
    </span>
  );
}
