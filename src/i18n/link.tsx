"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useI18n } from "./client";

/** رابط داخلي يضيف بادئة اللغة تلقائياً (/en/...). الروابط الخارجية تمر كما هي */
export function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  const { href: localize } = useI18n();
  const localized = typeof href === "string" ? localize(href) : href;
  return <NextLink href={localized} {...props} />;
}

export default Link;
