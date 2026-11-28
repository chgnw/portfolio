import { Account } from "@/components/dashboard/screens/Account";
import { requireUser } from "@/lib/auth/session";
import { listUsers } from "@/lib/auth/users";

export default async function Page() {
  const user = await requireUser();
  return <Account logins={await listUsers()} currentUserId={user.userId} />;
}
