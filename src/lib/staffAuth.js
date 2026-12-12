import crypto from "node:crypto";
import { connect } from "@/lib/mongodb";
import User from "@/models/userSchema";

const SECRET =
  process.env.JWTSECRET || process.env.NEXTAUTH_SECRET || "HarisAlam1203";

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input) {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64").toString("utf-8");
}

export function signStaffToken(payload, expiresInSeconds = 30 * 24 * 60 * 60) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + expiresInSeconds,
    })
  );
  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(`${header}.${body}`)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  return `${header}.${body}.${sig}`;
}

export function verifyStaffToken(token) {
  if (!token) return null;
  const parts = String(token).split(".");
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", SECRET)
    .update(`${header}.${body}`)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(body));
    if (parsed.exp && Math.floor(Date.now() / 1000) > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function authenticateStaffRequest(request) {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const decoded = verifyStaffToken(token);
  if (!decoded?.userName) return null;

  await connect();
  const user = await User.findOne({ userName: decoded.userName })
    .select("userName role assignedClasses assignedCampus allowedPages")
    .lean();
  if (!user) return null;

  const roleLower = String(user.role || "").toLowerCase();
  if (roleLower !== "admin" && roleLower !== "teacher") {
    return null;
  }

  return {
    id: String(user._id),
    userName: user.userName,
    role: roleLower,
    assignedClasses: Array.isArray(user.assignedClasses) ? user.assignedClasses : [],
    assignedCampus: user.assignedCampus || "All",
    allowedPages: Array.isArray(user.allowedPages) ? user.allowedPages : [],
  };
}
