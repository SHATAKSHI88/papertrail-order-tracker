import Link from "next/link";
import { notFound } from "next/navigation";
import { TODAY } from "@/lib/config";
import { db } from "@/lib/db";
import { formatDay, SERVICE_LABELS, STAGE_LABELS } from "@/lib/labels";
import { toRows } from "@/lib/order-list";
import { STAGES } from "@/lib/transitions";
import ActionForms from "./ActionForms";

type Props = { params: Promise<{ reference: string }> };

const ACTION_LABELS = { ADVANCE: "Moved", HOLD: "Put on hold", RESUME: "Taken off hold" };

const realTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

export default async function OrderPage({ params }: Props) {
  const { reference } = await params;
  // `include` also loads the related history rows.
  const found = await db.order.findUnique({
    where: { reference },
    include: { events: { orderBy: { id: "desc" } } },
  });
  if (!found) notFound();
  const [order] = toRows([found], TODAY);
  // A held order stays on the trail at the stage it left.
  const at = STAGES.indexOf(order.heldFrom ?? order.stage);

  return (
    <main>
      <p><Link href="/">← All orders</Link></p>
      <h1>{order.reference}: {order.customerName}</h1>
      {order.possibleDuplicate && <p className="tag">Possible duplicate</p>}

      <ol className="trail" aria-label="Progress">
        {STAGES.map((stage, i) => (
          <li
            key={stage}
            className={i === at ? (order.stage === "ON_HOLD" ? "current held" : "current") : i < at ? "done" : undefined}
            aria-current={i === at ? "step" : undefined}
          >
            {STAGE_LABELS[stage]}
            {i === at && order.stage === "ON_HOLD" && <div>On hold</div>}
          </li>
        ))}
      </ol>

      <dl>
        <dt>Email</dt><dd>{order.email}</dd>
        <dt>Service</dt><dd>{SERVICE_LABELS[order.service]}</dd>
        <dt>Stage</dt>
        <dd>
          {STAGE_LABELS[order.stage]}
          {order.heldFrom && ` (from ${STAGE_LABELS[order.heldFrom]})`}
        </dd>
        {order.stage === "ON_HOLD" && (
          <>
            <dt>Internal reason</dt><dd>{order.holdReason ?? "No reason recorded"}</dd>
            <dt>Customer message</dt><dd>{order.holdMessage ?? "None (generic message)"}</dd>
          </>
        )}
        <dt>Received</dt><dd>{formatDay(order.receivedOn)}</dd>
        <dt>Due</dt>
        <dd>
          {formatDay(order.due)}{" "}
          {order.urgency === "LATE" && <span className="badge late">Late</span>}
          {order.urgency === "AT_RISK" && <span className="badge at-risk">At risk</span>}
        </dd>
        <dt>Needed by</dt>
        <dd className={order.neededBeforeDue ? "warning" : undefined}>
          {order.neededBy ? formatDay(order.neededBy) : "–"}
          {order.neededBeforeDue && " (before our due date)"}
        </dd>
      </dl>

      <ActionForms reference={order.reference} stage={order.stage} />

      <h2>History</h2>
      {order.events.length === 0 && <p>No changes made in this app yet.</p>}
      <ul className="history">
        {order.events.map((event) => (
          <li key={event.id}>
            <strong>{ACTION_LABELS[event.action]}</strong> by {event.actor}:{" "}
            {STAGE_LABELS[event.fromStage]} → {STAGE_LABELS[event.toStage]}
            <div className="note">
              {formatDay(event.onDate)} (recorded {realTime.format(event.createdAt)} IST)
              {event.reason && <><br />Internal reason: {event.reason}</>}
              {event.holdMessage && <><br />Customer message: {event.holdMessage}</>}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
