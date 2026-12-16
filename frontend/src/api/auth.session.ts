import type { Customer } from "./auth.api";

const TOKEN_KEY = "bookora_access_token";
const USER_KEY = "bookora_customer";

export const authSession = {
  save(token: string, user: Customer): void {
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));

    window.dispatchEvent(new Event("bookora-auth-change"));
  },

  getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  },

  getUser(): Customer | null {
    const value = sessionStorage.getItem(USER_KEY);

    if (!value) return null;

    try {
      return JSON.parse(value) as Customer;
    } catch {
      return null;
    }
  },

  clear(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);

    window.dispatchEvent(new Event("bookora-auth-change"));
  },
};