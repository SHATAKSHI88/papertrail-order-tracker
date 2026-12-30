"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Nav() {
  const path = usePathname();
  // Customers use /status, so they don't see the staff links.
  if (path.startsWith("/status")) return null;

  return (
    <nav aria-label="Main">
      <Link href="/" aria-current={path === "/" || path.startsWith("/orders") ? "page" : undefined}>Orders</Link>
      <Link href="/today" aria-current={path === "/today" ? "page" : undefined}>Today&rsquo;s 10</Link>
      <Link href="/status">Customer status</Link>
    </nav>
  );
}
