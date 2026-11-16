import { Overview } from "@/components/dashboard/screens/Overview";
import { requireUser } from "@/lib/auth/session";
import { getVisitSummary } from "@/lib/visits";

export default async function Page() {
  await requireUser();
  const visits = await getVisitSummary().catch((err) => {
    console.error("Failed to load visitor statistics", err);
    return null;
  });
  return <Overview visits={visits} />;
}
