import { PlannerPage } from "@/components/planner-page";
import type { Query } from "@/lib/db";
export const metadata = {
  title: "اسمبل سیستم",
  alternates: { canonical: "/builder" },
};
export default function Builder({ searchParams }: { searchParams: Query }) {
  return <PlannerPage searchParams={searchParams} build />;
}
