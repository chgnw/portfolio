import { Visitors } from "@/components/dashboard/screens/Visitors";
import { requireUser } from "@/lib/auth/session";
import { getVisitStats } from "@/lib/visits";

export default async function Page() {
  await requireUser();
  const stats = await getVisitStats().catch((err) => {
    console.error("Failed to load visitor statistics", err);
    return null;
  });
  return <Visitors stats={stats} />;
}
