
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: "lcqc-customer-auth",
      storage: window.sessionStorage,
    },
  }
);

export const customerAuth = supabase.auth;

const BASE = "/api/customer/auth";

async function request(path, body, authenticated = false) {
  const headers = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (authenticated) {
    const token = await getCustomerAccessToken();

    if (!token) {
      throw new Error("Please sign in to continue.");
    }

    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers,
    cache: "no-store",
    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {}),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || "Unable to complete your request."
    );
  }

  return data;
}

export function registerCustomer(details) {
  return request("/register", details);
}

export async function loginCustomer(email, password) {
  const result = await request("/login", {
    email,
    password,
  });

  const { error } = await customerAuth.setSession({
    access_token: result.session.access_token,
    refresh_token: result.session.refresh_token,
  });

  if (error) throw error;

  try {
    return await getCustomerProfile();
  } catch (error) {
    await logoutCustomer();
    throw error;
  }
}

export async function getCustomerAccessToken() {
  const { data, error } =
    await customerAuth.getSession();

  if (error) throw error;

  return data.session?.access_token || null;
}

export async function getCustomerProfile() {
  const result = await request(
    "/me",
    undefined,
    true
  );

  return result.customer;
}

export async function getCustomerReservations() {
  const result = await request(
    "/reservations",
    undefined,
    true
  );

  return result.reservations;
}

export function forgotCustomerPassword(email) {
  return request("/forgot-password", { email });
}

export async function logoutCustomer() {
  const { error } = await customerAuth.signOut({
    scope: "local",
  });

  if (error) throw error;
}

export async function consumeCustomerEmailLink() {
  const hash = new URLSearchParams(
    window.location.hash.slice(1)
  );

  const accessToken = hash.get("access_token");
  const refreshToken = hash.get("refresh_token");
  const type = hash.get("type");

  window.history.replaceState(
    null,
    "",
    window.location.pathname
  );

  if (hash.get("error")) {
    throw new Error(
      "This email link is invalid or expired."
    );
  }

  if (!accessToken || !refreshToken) {
    throw new Error(
      "Please open the original verification email link."
    );
  }

  const { error } = await customerAuth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  if (error) throw error;

  return type;
}

export async function resetCustomerPassword(password) {
  const { error } = await customerAuth.updateUser({
    password,
  });

  if (error) throw error;

  await logoutCustomer();
}
