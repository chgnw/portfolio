"use server";

import { redirect } from "next/navigation";
import { login } from "@/lib/auth/session";

export type LoginState = { error: string; username: string } | null;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").slice(0, 320);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  if (!username || !password) return { error: "Enter your username and password.", username };

  const result = await login(username, password);
  if (!result.ok) return { error: result.error, username };
  redirect("/dashboard");
}
