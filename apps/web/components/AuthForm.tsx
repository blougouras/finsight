"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { login, register } from "../lib/api";

type Props = { mode: "login" | "register" };

export default function AuthForm({ mode }: Props) {
  const router = useRouter();
  const isLogin = mode === "login";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (!isLogin) await register(email, password);
      await login(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-xl border border-gray-300 p-6 shadow-sm dark:border-gray-700"
      >
        <h1 className="text-2xl font-bold">
          {isLogin ? "Sign in to FinSight" : "Create your account"}
        </h1>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-transparent p-2 dark:border-gray-600"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Password</span>
          <input
            type="password"
            required
            minLength={isLogin ? undefined : 8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-transparent p-2 dark:border-gray-600"
          />
          {!isLogin && <span className="text-xs text-gray-500">At least 8 characters</span>}
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-emerald-600 p-2 font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {loading ? "Please wait..." : isLogin ? "Sign in" : "Sign up"}
        </button>

        <p className="text-center text-sm">
          {isLogin ? (
            <>
              No account?{" "}
              <Link href="/register" className="text-emerald-600 underline">
                Sign up
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link href="/login" className="text-emerald-600 underline">
                Sign in
              </Link>
            </>
          )}
        </p>
      </form>
    </main>
  );
}