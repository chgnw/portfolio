import { Overview } from "@/components/dashboard/screens/Overview";
import { requireUser } from "@/lib/auth/session";

export default async function Page() {
  await requireUser();
  return <Overview />;
}
