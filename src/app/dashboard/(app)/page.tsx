import { Overview } from "@/components/dashboard/screens/Overview";
import { requireUser } from "@/lib/auth/session";
import { defaultLoginIsOpen } from "@/lib/auth/users";

export default async function Page() {
  await requireUser();
  return <Overview defaultLoginOpen={await defaultLoginIsOpen()} />;
}
