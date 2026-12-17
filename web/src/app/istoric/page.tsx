import type { Metadata } from "next";
import { HistoryScreen } from "@/components/istoric/istoric-screen";

export const metadata: Metadata = { title: "Istoric" };

export default function Page() {
  return <HistoryScreen />;
}
