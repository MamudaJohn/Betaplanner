import { headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  createRemoteJWKSet,
  jwtVerify,
} from "jose";

const host = "admin.beplannerltd.com";

const issuer = "https://mamuda-tech-agency.cloudflareaccess.com";

const audience = "972a9942406635d3a37006b8a4f45436cdd2a0a7fa88213db0adb8d06e881ca9";

export async function adminIdentity() {
  const h = await headers();

  const name = h.get("host")?.toLowerCase();

  // Local development only.
  if (
    process.env.NODE_ENV === "development" &&
    (
      name === "localhost:3001" ||
      name === "127.0.0.1:3001"
    )
  ) {
    return {
      email: null,
      origin: "http://" + name,
    };
  }

  const token = h.get(
    "cf-access-jwt-assertion",
  );

  if (
    name !== host ||
    !token ||
    issuer.includes("YOUR-") ||
    audience.startsWith("YOUR-")
  ) {
    return null;
  }

  try {
    const keys = createRemoteJWKSet(
      new URL(
        issuer + "/cdn-cgi/access/certs",
      ),
    );

    const { payload } = await jwtVerify(
      token,
      keys,
      {
        issuer,
        audience,
        algorithms: ["RS256"],
        requiredClaims: [
          "exp",
          "sub",
          "email",
        ],
      },
    );

    if (
      typeof payload.email !== "string" ||
      !payload.email.trim()
    ) {
      return null;
    }

    return {
      email: payload.email
        .trim()
        .toLowerCase(),

      origin: "https://" + host,
    };
  } catch {
    return null;
  }
}

export async function requireAdminOrigin(
  email?: string,
) {
  const identity = await adminIdentity();

  if (
    !identity ||
    (
      identity.email &&
      email !== undefined &&
      identity.email !==
        email.trim().toLowerCase()
    )
  ) {
    notFound();
  }

  return identity;
}