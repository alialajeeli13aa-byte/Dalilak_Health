import type { NextRequest } from "next/server";
import { z } from "zod";
import { ACTIVE_FACILITY_TYPES } from "@/lib/strings";
import { DEFAULT_RADIUS_KM, MAX_RADIUS_KM, nearbyFacilities, nearbyFacilitiesDb } from "@/lib/data/queries";
import { USE_SUPABASE } from "@/lib/data/store";

const typeEnum = z.enum(ACTIVE_FACILITY_TYPES as [string, ...string[]]);

const paramsSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().positive().max(MAX_RADIUS_KM).default(DEFAULT_RADIUS_KM),
  types: z
    .string()
    .optional()
    .transform((v) => (v ? v.split(",").filter((t) => typeEnum.safeParse(t).success) : [])),
  open: z
    .enum(["0", "1"])
    .optional()
    .transform((v) => v === "1"),
  limit: z.coerce.number().int().min(1).max(200).default(100),
});

/** مقابل RPC nearby_facilities */
export async function GET(request: NextRequest) {
  const parsed = paramsSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return Response.json({ error: "invalid_coordinates" }, { status: 400 });
  }
  const { lat, lng, radius, types, open, limit } = parsed.data;
  const query = { lat, lng, radiusKm: radius, types: types as (typeof ACTIVE_FACILITY_TYPES)[number][], openNow: open, limit };
  const facilities = USE_SUPABASE ? await nearbyFacilitiesDb(query, new Date()) : nearbyFacilities(query, new Date());
  return Response.json({ facilities }, { headers: { "Cache-Control": "no-store" } });
}
