import { ImageResponse } from "next/og";
import { AppIcon } from "@/components/layout/app-icon";

const VARIANTS: Record<string, { size: number; maskable: boolean }> = {
  "192": { size: 192, maskable: false },
  "512": { size: 512, maskable: false },
  "maskable-512": { size: 512, maskable: true },
};

export function generateStaticParams() {
  return Object.keys(VARIANTS).map((size) => ({ size }));
}

export async function GET(_: Request, { params }: RouteContext<"/icons/[size]">) {
  const variant = VARIANTS[(await params).size];
  if (!variant) return new Response(null, { status: 404 });
  return new ImageResponse(<AppIcon size={variant.size} maskable={variant.maskable} />, {
    width: variant.size,
    height: variant.size,
  });
}
