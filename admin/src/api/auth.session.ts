
const TOKEN_KEY = "bookora_admin_access_token";

export const ADMIN_SESSION_EVENT =
  "bookora:admin-session-changed";

function notifySessionChanged(): void {
  window.dispatchEvent(
    new Event(ADMIN_SESSION_EVENT),
  );
}

export const adminSession = {
  getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  },

  setToken(token: string): void {
    sessionStorage.setItem(TOKEN_KEY, token);
    notifySessionChanged();
  },

  clear(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    notifySessionChanged();
  },

  hasToken(): boolean {
    return Boolean(
      sessionStorage.getItem(TOKEN_KEY),
    );
  },
};
