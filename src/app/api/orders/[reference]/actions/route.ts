import { parseAction } from "@/lib/parse-action";
import { performAction } from "@/lib/perform-action";

type Context = { params: Promise<{ reference: string }> };

export async function POST(request: Request, { params }: Context) {
  const { reference } = await params;
  const body: unknown = await request.json().catch(() => null);

  const parsed = parseAction(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  const outcome = await performAction(reference, parsed.actor, parsed.action);
  if (outcome.status !== 200) {
    return Response.json({ error: outcome.error }, { status: outcome.status });
  }
  return Response.json({ ok: true });
}
