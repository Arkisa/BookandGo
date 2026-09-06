import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const { pathname } = req.nextUrl;

  if (!token) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const roleForPath: Record<string, string> = {
    "/dashboard/admin": "ADMIN",
    "/dashboard/provider": "PROVIDER",
    "/dashboard/customer": "CUSTOMER",
  };

  const matchedPrefix = Object.keys(roleForPath).find((prefix) =>
    pathname.startsWith(prefix)
  );

  if (matchedPrefix && token.role !== roleForPath[matchedPrefix]) {
    return NextResponse.redirect(new URL("/access-denied", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
