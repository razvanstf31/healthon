import type { Metadata } from "next";
import { FoodScreen } from "./food-screen";

export const metadata: Metadata = { title: "Ce mănânc" };

/** `?scan=1` vine din butonul de scanare din bara de jos: atingerea lui e intenția de a scana, deci pornim camera direct. */
export default async function Page({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { scan } = await searchParams;
  return <FoodScreen autoScan={scan === "1"} />;
}
