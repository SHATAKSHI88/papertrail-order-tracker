import Link from "next/link";
import { TODAY } from "@/lib/config";
import { db } from "@/lib/db";
import { formatDay, SERVICE_LABELS, STAGE_LABELS } from "@/lib/labels";
import { filterRows, parseFilters, toRows } from "@/lib/order-list";

type Props = { searchParams: Promise<{ stage?: string | string[]; status?: string | string[] }> };

export default async function OrderListPage({ searchParams }: Props) {
  // Reading searchParams also makes Next.js build this page on every request.
  const filters = parseFilters(await searchParams);
  const all = toRows(await db.order.findMany(), TODAY);
  const rows = filterRows(all, filters);

  return (
    <main>
      <h1>Orders</h1>
      <p className="lede">Today is {formatDay(TODAY)}.</p>

      <nav className="summary" aria-label="Quick filters">
        <Link href="/" aria-current={!filters.stage && !filters.status ? "true" : undefined}>
          <strong>{all.length}</strong>All orders
        </Link>
        <Link href="/?status=LATE" className="is-late" aria-current={filters.status === "LATE" ? "true" : undefined}>
          <strong>{all.filter((row) => row.urgency === "LATE").length}</strong>Late
        </Link>
        <Link href="/?status=AT_RISK" className="is-risk" aria-current={filters.status === "AT_RISK" ? "true" : undefined}>
          <strong>{all.filter((row) => row.urgency === "AT_RISK").length}</strong>At risk
        </Link>
      </nav>

      {/* A plain GET form: the filters end up in the URL, with no client code. */}
      <form key={`${filters.stage}-${filters.status}`} className="filters">
        <label>
          Stage{" "}
          <select name="stage" defaultValue={filters.stage ?? ""}>
            <option value="">All</option>
            {Object.entries(STAGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          Status{" "}
          <select name="status" defaultValue={filters.status ?? ""}>
            <option value="">All</option>
            <option value="LATE">Late</option>
            <option value="AT_RISK">At risk</option>
          </select>
        </label>
        <button type="submit">Filter</button>
        <a href="/">Clear</a>
      </form>

      <p>Showing {rows.length} of {all.length} orders.</p>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Reference</th>
              <th>Customer</th>
              <th>Service</th>
              <th>Stage</th>
              <th>Due</th>
              <th>Needed by</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.reference}>
                <td data-label="Reference">
                  <Link href={`/orders/${row.reference}`}>{row.reference}</Link>
                  {row.possibleDuplicate && <div className="tag">Possible duplicate</div>}
                </td>
                <td data-label="Customer">{row.customerName}</td>
                <td data-label="Service">{SERVICE_LABELS[row.service]}</td>
                <td data-label="Stage">
                  {STAGE_LABELS[row.stage]}
                  {row.stage === "ON_HOLD" && (
                    <div className="note">
                      {row.heldFrom && <>From: {STAGE_LABELS[row.heldFrom]}<br /></>}
                      {row.holdReason ?? "No reason recorded"}
                    </div>
                  )}
                </td>
                <td data-label="Due">{formatDay(row.due)}</td>
                <td data-label="Needed by" className={row.neededBeforeDue ? "warning" : undefined}>
                  {row.neededBy ? formatDay(row.neededBy) : "–"}
                  {row.neededBeforeDue && <div className="note">Needed before due date</div>}
                </td>
                <td data-label="Status">
                  {row.urgency === "LATE" && <span className="badge late">Late</span>}
                  {row.urgency === "AT_RISK" && <span className="badge at-risk">At risk</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p>No orders match these filters.</p>}
    </main>
  );
}
