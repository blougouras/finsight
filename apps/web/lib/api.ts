import { clearToken, getToken, setToken } from "./auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type User = { id: number; email: string };

export type Transaction = {
  id: number;
  category_id: number;
  amount: string; // the API sends money as text to keep precision
  currency: "BRL" | "USD";
  kind: "income" | "expense";
  expense_type: "fixed" | "variable" | null;
  description: string | null;
  occurred_on: string;
  created_at: string;
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (res.status === 401 && token) clearToken(); // expired or invalid token

  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      if (Array.isArray(body.detail)) {
        message = body.detail.map((d: { msg: string }) => d.msg).join("; ");
      } else if (typeof body.detail === "string") {
        message = body.detail;
      }
    } catch {
      /* response body was not JSON */
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function register(email: string, password: string): Promise<User> {
  return request<User>("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

export async function login(email: string, password: string): Promise<void> {
  // OAuth2 login expects a form (not JSON); "username" carries the email
  const body = new URLSearchParams({ username: email, password });
  const data = await request<{ access_token: string }>("/auth/login", {
    method: "POST",
    body,
  });
  setToken(data.access_token);
}

export function getMe(): Promise<User> {
  return request<User>("/auth/me");
}

export function listTransactions(month?: string): Promise<Transaction[]> {
  const query = month ? `?month=${month}` : "";
  return request<Transaction[]>(`/transactions${query}`);
}