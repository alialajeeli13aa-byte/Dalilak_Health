import { z } from "zod";
import { recordEvent } from "@/lib/data/mutations";

const eventSchema = z.object({
  facilityId: z.string().min(1).max(64),
  kind: z.enum(["view", "call", "directions"]),
});

/** إدراج فقط. ما نسجلوش أي بيانات عن الزائر (لا IP ولا معرّف) */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return new Response(null, { status: 400 });
  const saved = recordEvent(parsed.data.facilityId, parsed.data.kind);
  return new Response(null, { status: saved ? 204 : 404 });
}
