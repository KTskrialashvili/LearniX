let refreshPromise = null;

function saveSession(data) {
  if (data.token) localStorage.setItem("learnix_token", data.token);
  if (data.refreshToken) {
    localStorage.setItem("learnix_refresh_token", data.refreshToken);
  }
}

export function clearSession() {
  localStorage.removeItem("learnix_token");
  localStorage.removeItem("learnix_refresh_token");
}

export function storeSession(data) {
  saveSession(data);
}

async function refreshSession() {
  const refreshToken = localStorage.getItem("learnix_refresh_token");
  if (!refreshToken) return false;

  if (!refreshPromise) {
    refreshPromise = fetch("/api/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (response) => {
        if (!response.ok) return false;
        const data = await response.json();
        saveSession(data);
        return true;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function api(path, options = {}, canRetry = true) {
  const token = localStorage.getItem("learnix_token");
  let response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      "The application server is unavailable. Start the project with “npm run dev” and try again.",
    );
  }

  if (
    response.status === 401 &&
    canRetry &&
    !["/auth/login", "/auth/register", "/auth/refresh"].includes(path) &&
    (await refreshSession())
  ) {
    return api(path, options, false);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) clearSession();
    throw new Error(data.message || "The request could not be completed.");
  }
  return data;
}
