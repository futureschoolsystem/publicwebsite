import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, PATCH, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With, Accept",
};

export const config = {
  matcher: ["/api/:path*", "/student/:path*", "/teacher/:path*", "/admin/:path*", "/login"],
};

export async function middleware(req) {
  const { pathname } = req.nextUrl;

  // 1. Handle CORS for all API routes so mobile apps & browsers can connect freely
  if (pathname.startsWith("/api/")) {
    if (req.method === "OPTIONS") {
      return new NextResponse(null, {
        status: 204,
        headers: {
          ...CORS_HEADERS,
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    const response = NextResponse.next();
    for (const [key, value] of Object.entries(CORS_HEADERS)) {
      response.headers.set(key, value);
    }
    return response;
  }

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const role = typeof token?.role === "string" ? token.role.toLowerCase() : "";

  // Redirect authenticated users away from login page
  if (
    token &&
    (token.userName || token.registrationNo) &&
    pathname.startsWith("/login")
  ) {
    return NextResponse.redirect(new URL(`/${role}`, req.url));
  }

  // Allow unauthenticated access to login page
  if (pathname.startsWith("/login")) {
    return NextResponse.next();
  }

  // Redirect if not authenticated (no token for either user type)
  if (!token || (!token.userName && !token.registrationNo)) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Only allow admins/teachers/students to their parts
  if (pathname.startsWith("/student") && role !== "student") {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (pathname.startsWith("/teacher") && role !== "teacher") {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (pathname.startsWith("/admin") && role !== "admin") {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}
