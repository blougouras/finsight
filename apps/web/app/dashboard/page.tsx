"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, getMe, listTransactions, type Transaction, type User } from "../../lib/api";
import { clearToken, getToken } from "../../lib/auth";

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatMoney(amount: string, currency: string): string {
  // Number() is fine for display only; the API keeps the exact value
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(Number(amount));
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const month = currentMonth();

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    Promise.all([getMe(), listTransactions(month)])
      .then(([me, txs]) => {
        setUser(me);
        setTransactions(txs);
        setReady(true);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
        } else {
          setError(err instanceof Error ? err.message : "Unexpected error");
          setReady(true);
        }
      });
  }, [router, month]);

  function handleLogout() {
    clearToken();
    router.replace("/login");
  }

  if (!ready) return <p className="p-8">Loading...</p>;

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">FinSight</h1>
          <p className="text-sm text-gray-500">{user?.email}</p>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-md border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800"
        >
          Log out
        </button>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Transactions in {month}</h2>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {transactions.length === 0 && !error && (
          <p className="text-sm text-gray-500">No transactions this month.</p>
        )}
        <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 dark:divide-gray-700 dark:border-gray-700">
          {transactions.map((t) => (
            <li key={t.id} className="flex items-center justify-between p-3">
              <div>
                <p className="font-medium">{t.description ?? "(no description)"}</p>
                <p className="text-xs text-gray-500">
                  {t.occurred_on}
                  {t.expense_type ? ` · ${t.expense_type}` : ""}
                </p>
              </div>
              <span className={t.kind === "income" ? "text-emerald-600" : "text-red-600"}>
                {t.kind === "income" ? "+" : "-"}
                {formatMoney(t.amount, t.currency)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}