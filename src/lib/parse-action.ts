import type { Stage } from "../generated/prisma/enums";
import { STAGE_LABELS } from "./labels";
import type { StageAction } from "./transitions";

type Parsed = { ok: true; actor: string; action: StageAction } | { ok: false; error: string };

const isStage = (value: unknown): value is Stage =>
  typeof value === "string" && Object.hasOwn(STAGE_LABELS, value);

// Anyone can send anything to an API, so check the shape before trusting it.
// Whether the move is allowed is decided later, by applyAction.
export function parseAction(body: unknown): Parsed {
  const fail = (error: string): Parsed => ({ ok: false, error });
  if (typeof body !== "object" || body === null) return fail("Send a JSON object.");

  const { actor, type, expectedStage, to, reason, holdMessage } = body as Record<string, unknown>;

  if (typeof actor !== "string" || !actor.trim()) return fail("Enter your name.");
  if (!isStage(expectedStage)) return fail("expectedStage must be a stage.");

  const done = (action: StageAction): Parsed => ({ ok: true, actor: actor.trim(), action });

  switch (type) {
    case "ADVANCE":
      if (!isStage(to)) return fail("to must be a stage.");
      return done({ type, expectedStage, to });
    case "HOLD":
      if (reason !== undefined && typeof reason !== "string") return fail("reason must be text.");
      if (holdMessage !== undefined && typeof holdMessage !== "string") {
        return fail("holdMessage must be text.");
      }
      // A missing reason becomes "", which applyAction rejects.
      return done({ type, expectedStage, reason: reason ?? "", holdMessage });
    case "RESUME":
      return done({ type, expectedStage });
    default:
      return fail("type must be ADVANCE, HOLD or RESUME.");
  }
}
