// Client-side fetch wrapper for the LeadLine API. It reads localStorage and
// redirects with window.location, so call it only from Client Components.
// Never log the token.

const API_BASE_URL = "http://localhost:4000";
const TOKEN_KEY = "token";

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);

  let token: string | null = null;
  try {
    token = localStorage.getItem(TOKEN_KEY);
  } catch {
    // Storage unavailable: send the request without a token.
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, { ...options, headers });

  if (res.status === 401) {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Storage unavailable: nothing to clear.
    }
    // A full page load, because a plain function can't use useRouter().
    // Replace, so Back doesn't return to a page that will 401 again.
    if (window.location.pathname !== "/login") {
      window.location.replace("/login");
    }
  }

  return res;
}
