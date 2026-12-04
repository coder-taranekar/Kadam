import { NextResponse } from "next/server";
import {
  createSessionCookieValue,
  isRequestAuthenticated,
  SESSION_COOKIE_NAME,
  verifyPasscode,
} from "@/lib/auth";

export async function GET() {
  const authenticated = await isRequestAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(req: Request) {
  let body: { passcode?: string } = {};
  try {
    body = (await req.json()) as { passcode?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!verifyPasscode(String(body.passcode ?? ""))) {
    return NextResponse.json({ error: "Wrong passcode" }, { status: 401 });
  }

  try {
    const token = createSessionCookieValue();
    const res = NextResponse.json({ authenticated: true });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server auth config error" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
