"use client";

import type { ReactNode } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import type { StaticPathname } from "@/lib/alternates";

/** A navigation link marked `aria-current="page"` inside its section. */
export function NavLink({
  href,
  className,
  children,
}: {
  href: StaticPathname;
  className?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const current =
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      className={className}
      aria-current={current ? "page" : undefined}
      // The header survives client navigations: close the phone menu.
      onClick={(event) =>
        event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover()
      }
    >
      {children}
    </Link>
  );
}
