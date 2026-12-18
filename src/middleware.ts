import { NextResponse, type NextRequest } from "next/server";

// Lightweight gate only: sends visitors without a session cookie to /login.
// The real check (valid session, active account, role) happens on the server in every page and API route.
export function middleware(req: NextRequest) {
  const hasCookie = req.cookies.has("ac_session");
  const { pathname } = req.nextUrl;
  if (!hasCookie && pathname !== "/login") {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:jpg|jpeg|png|webp|svg)$).*)"],
};
