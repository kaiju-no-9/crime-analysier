import { env } from "../../config/env.js";

interface TokenIntrospection {
  active: boolean;
  sub: string;
  email?: string;
  preferred_username?: string;
  realm_access?: { roles: string[] };
  resource_access?: Record<string, { roles: string[] }>;
  exp: number;
  iat: number;
  iss: string;
  scope?: string;
}

interface KeycloakUser {
  id: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  enabled: boolean;
  realmRoles?: string[];
}

let adminToken: { token: string; expiresAt: number } | null = null;

async function getAdminToken(): Promise<string> {
  if (adminToken && adminToken.expiresAt > Date.now() + 5000) {
    return adminToken.token;
  }

  const res = await fetch(
    `${env.KEYCLOAK_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: env.KEYCLOAK_CLIENT_ID,
        client_secret: env.KEYCLOAK_CLIENT_SECRET,
      }),
    },
  );

  if (!res.ok) {
    throw new Error(`Keycloak admin token failed: ${res.status}`);
  }

  const data = await res.json() as { access_token: string; expires_in: number };
  adminToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return adminToken.token;
}

export async function loginViaKeycloak(
  username: string,
  password: string,
): Promise<{ access_token: string; refresh_token: string; expires_in: number }> {
  const res = await fetch(
    `${env.KEYCLOAK_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "password",
        client_id: env.KEYCLOAK_CLIENT_ID,
        client_secret: env.KEYCLOAK_CLIENT_SECRET,
        username,
        password,
      }),
    },
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Keycloak login failed: ${res.status} ${err}`);
  }

  return res.json() as Promise<{ access_token: string; refresh_token: string; expires_in: number }>;
}

export async function refreshKeycloakToken(
  refreshToken: string,
): Promise<{ access_token: string; refresh_token: string; expires_in: number }> {
  const res = await fetch(
    `${env.KEYCLOAK_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: env.KEYCLOAK_CLIENT_ID,
        client_secret: env.KEYCLOAK_CLIENT_SECRET,
        refresh_token: refreshToken,
      }),
    },
  );

  if (!res.ok) {
    throw new Error(`Keycloak refresh failed: ${res.status}`);
  }

  return res.json() as Promise<{ access_token: string; refresh_token: string; expires_in: number }>;
}

export async function logoutKeycloak(refreshToken: string): Promise<void> {
  await fetch(
    `${env.KEYCLOAK_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/logout`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env.KEYCLOAK_CLIENT_ID,
        client_secret: env.KEYCLOAK_CLIENT_SECRET,
        refresh_token: refreshToken,
      }),
    },
  ).catch(() => {});
}

export async function introspectToken(token: string): Promise<TokenIntrospection> {
  const res = await fetch(
    `${env.KEYCLOAK_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/token/introspect`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        token,
        client_id: env.KEYCLOAK_CLIENT_ID,
        client_secret: env.KEYCLOAK_CLIENT_SECRET,
      }),
    },
  );

  if (!res.ok) {
    return { active: false, sub: "", exp: 0, iat: 0, iss: "" };
  }

  return res.json() as Promise<TokenIntrospection>;
}

export async function getKeycloakUser(userId: string): Promise<KeycloakUser> {
  const adminTokenVal = await getAdminToken();
  const res = await fetch(
    `${env.KEYCLOAK_URL}/admin/realms/${env.KEYCLOAK_REALM}/users/${userId}`,
    {
      headers: { Authorization: `Bearer ${adminTokenVal}` },
    },
  );

  if (!res.ok) {
    throw new Error(`Keycloak user fetch failed: ${res.status}`);
  }

  const user = await res.json() as KeycloakUser;

  // Fetch realm roles
  const rolesRes = await fetch(
    `${env.KEYCLOAK_URL}/admin/realms/${env.KEYCLOAK_REALM}/users/${userId}/role-mappings/realm`,
    { headers: { Authorization: `Bearer ${adminTokenVal}` } },
  );

  if (rolesRes.ok) {
    const roles = await rolesRes.json() as Array<{ name: string }>;
    user.realmRoles = roles.map((r) => r.name);
  }

  return user;
}

export async function updateKeycloakUserRole(
  userId: string,
  roleName: string,
): Promise<void> {
  const adminTokenVal = await getAdminToken();

  // Get role representation
  const roleRes = await fetch(
    `${env.KEYCLOAK_URL}/admin/realms/${env.KEYCLOAK_REALM}/roles/${roleName}`,
    { headers: { Authorization: `Bearer ${adminTokenVal}` } },
  );

  if (!roleRes.ok) throw new Error(`Role "${roleName}" not found in Keycloak`);
  const role = await roleRes.json() as { id: string; name: string };

  // First remove all existing realm roles
  const existingRolesRes = await fetch(
    `${env.KEYCLOAK_URL}/admin/realms/${env.KEYCLOAK_REALM}/users/${userId}/role-mappings/realm`,
    { headers: { Authorization: `Bearer ${adminTokenVal}` } },
  );

  if (existingRolesRes.ok) {
    const existingRoles = await existingRolesRes.json() as Array<{ id: string; name: string }>;
    if (existingRoles.length > 0) {
      await fetch(
        `${env.KEYCLOAK_URL}/admin/realms/${env.KEYCLOAK_REALM}/users/${userId}/role-mappings/realm`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${adminTokenVal}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(existingRoles),
        },
      );
    }
  }

  // Assign new role
  const assignRes = await fetch(
    `${env.KEYCLOAK_URL}/admin/realms/${env.KEYCLOAK_REALM}/users/${userId}/role-mappings/realm`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${adminTokenVal}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([role]),
    },
  );

  if (!assignRes.ok && assignRes.status !== 204) {
    throw new Error(`Failed to assign role: ${assignRes.status}`);
  }
}

export async function listKeycloakUsers(
  first = 0,
  max = 20,
): Promise<{ users: KeycloakUser[]; total: number }> {
  const adminTokenVal = await getAdminToken();

  const [usersRes, countRes] = await Promise.all([
    fetch(
      `${env.KEYCLOAK_URL}/admin/realms/${env.KEYCLOAK_REALM}/users?first=${first}&max=${max}`,
      { headers: { Authorization: `Bearer ${adminTokenVal}` } },
    ),
    fetch(
      `${env.KEYCLOAK_URL}/admin/realms/${env.KEYCLOAK_REALM}/users/count`,
      { headers: { Authorization: `Bearer ${adminTokenVal}` } },
    ),
  ]);

  const users = usersRes.ok ? (await usersRes.json() as KeycloakUser[]) : [];
  const total = countRes.ok ? (await countRes.json() as number) : 0;

  // Enrich with realm roles
  for (const user of users) {
    try {
      const fullUser = await getKeycloakUser(user.id);
      user.realmRoles = fullUser.realmRoles;
    } catch {
      user.realmRoles = [];
    }
  }

  return { users, total };
}

export function extractRealmRoles(introspection: TokenIntrospection): string[] {
  return introspection.realm_access?.roles ?? [];
}

export function getUserRole(introspection: TokenIntrospection): "officer" | "analyst" | "supervisor" | "admin" {
  const roles = extractRealmRoles(introspection);
  if (roles.includes("admin")) return "admin";
  if (roles.includes("supervisor")) return "supervisor";
  if (roles.includes("analyst")) return "analyst";
  return "officer";
}
