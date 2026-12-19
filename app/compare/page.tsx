import { PlannerPage } from "@/components/planner-page";
import type { Query } from "@/lib/db";
export const metadata = { title: "مقایسه محصولات" };
export default function Compare({ searchParams }: { searchParams: Query }) {
  return <PlannerPage searchParams={searchParams} />;
}
