import type { ComponentProps } from "react";
import type { MDXComponents } from "mdx/types";
import { ExternalLink } from "@/components/ui/external-link";
import { isExternalHref } from "@/lib/external-href";

// Required by @next/mdx with the App Router. A link to another site opens
// in a new tab, like everywhere else on the site.
const components: MDXComponents = {
  a: ({ href, children, ...props }: ComponentProps<"a">) =>
    href && isExternalHref(href) ? (
      <ExternalLink href={href} {...props}>
        {children}
      </ExternalLink>
    ) : (
      <a href={href} {...props}>
        {children}
      </a>
    ),
};

export function useMDXComponents(): MDXComponents {
  return components;
}
