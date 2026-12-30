import type { Metadata } from "next";
import Link from "next/link";
import { TODAY } from "@/lib/config";
import { db } from "@/lib/db";
import { formatDay, STAGE_LABELS } from "@/lib/labels";
import { PICK_LIMIT, prioritise } from "@/lib/priority";

export const metadata: Metadata = { title: "Today's 10 | PaperTrail" };

// Without this, Next.js would build the page once and show stale data.
export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const { picks, excluded } = prioritise(await db.order.findMany(), TODAY);

  return (
    <main>
      <p><Link href="/">← All orders</Link></p>
      <h1>Today’s {PICK_LIMIT}</h1>
      <p>{formatDay(TODAY)}: {picks.length} orders to work on.</p>

      <ol>
        {picks.map((pick) => (
          <li key={pick.reference} className="pick">
            <Link href={`/orders/${pick.reference}`}>{pick.reference}</Link> {pick.customerName}
            {" · "}<strong>{pick.action}</strong>
            <div className="note">{STAGE_LABELS[pick.stage]}. {pick.reason}.</div>
          </li>
        ))}
      </ol>

      <h2>Not on the list</h2>
      {excluded.length === 0 && <p>Every open order is on the list.</p>}
      <ul>
        {excluded.map((item) => (
          <li key={item.reference}>
            <Link href={`/orders/${item.reference}`}>{item.reference}</Link> {item.customerName}: {item.reason}
          </li>
        ))}
      </ul>
    </main>
  );
}
