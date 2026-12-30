import { redirect } from "next/navigation";
import { getVerifiedOwner } from "../lib/supabase/server";

export default async function Home() {
  const { configured, user } = await getVerifiedOwner();
  if (!configured || !user) redirect("/login");
  redirect("/dashboard");
}
