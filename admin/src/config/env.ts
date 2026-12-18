const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000/api/v1";

export const env = {
  API_BASE_URL: apiBaseUrl.replace(/\/+$/, ""),

  APP_NAME:
    import.meta.env.VITE_APP_NAME ||
    "Bookora Admin",
} as const;