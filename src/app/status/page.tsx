import type { Metadata } from "next";
import StatusForm from "./StatusForm";

export const metadata: Metadata = { title: "Check your order | PaperTrail" };

export default function StatusPage() {
  return (
    <main>
      <h1>Check your order</h1>
      <StatusForm />
    </main>
  );
}
