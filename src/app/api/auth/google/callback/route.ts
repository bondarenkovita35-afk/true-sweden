import bcrypt from "bcryptjs";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signToken, USER_COOKIE } from "@/lib/auth";

const GOOGLE_STATE_COOKIE = "google_oauth_state";

type GoogleUserInfo = {
  sub: string;
  email: string;
  email_verified?: boolean;
  given_name?: string;
  family_name?: string;
  name?: string;
};

export async function GET(req: NextRequest) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;
    const appUrl = process.env.APP_URL || "http://localhost:3000";

    if (!clientId || !clientSecret || !redirectUri) {
      return NextResponse.redirect(new URL("/login?error=google_not_configured", appUrl));
    }

    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const stateCookie = req.cookies.get(GOOGLE_STATE_COOKIE)?.value;

    if (!code || !state || !stateCookie || state !== stateCookie) {
      return NextResponse.redirect(new URL("/login?error=google_state_invalid", appUrl));
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();

    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(new URL("/login?error=google_token_failed", appUrl));
    }

    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    const profile = (await profileRes.json()) as GoogleUserInfo;

    if (!profileRes.ok || !profile.email) {
      return NextResponse.redirect(new URL("/login?error=google_profile_failed", appUrl));
    }

    let user = await prisma.user.findUnique({
      where: { email: profile.email.toLowerCase() },
    });

    if (user?.isBlocked) {
      return NextResponse.redirect(new URL("/login?error=forbidden", appUrl));
    }

    if (!user) {
      const randomPassword = crypto.randomBytes(32).toString("hex");
      const passwordHash = await bcrypt.hash(randomPassword, 10);

      const firstName =
        profile.given_name?.trim() ||
        profile.name?.split(" ")[0]?.trim() ||
        "";

      const lastName =
        profile.family_name?.trim() ||
        profile.name?.split(" ").slice(1).join(" ").trim() ||
        "";

      user = await prisma.user.create({
        data: {
          email: profile.email.toLowerCase(),
          password: passwordHash,
          firstName,
          lastName,
          emailVerifiedAt: new Date(),
        },
      });
    } else if (!user.emailVerifiedAt) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { emailVerifiedAt: new Date() },
      });
    }

    const sessionToken = crypto.randomBytes(24).toString("hex");

    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        sessionToken,
        sessionUpdatedAt: new Date(),
      },
    });

    const jwt = signToken({
      userId: user.id,
      sessionToken,
      sessionVersion: user.sessionVersion,
    });

    const res = NextResponse.redirect(new URL("/account", appUrl));

    res.cookies.set(USER_COOKIE, jwt, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    res.cookies.set(GOOGLE_STATE_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });

    return res;
  } catch {
    const appUrl = process.env.APP_URL || "http://localhost:3000";
    return NextResponse.redirect(new URL("/login?error=google_unexpected", appUrl));
  }
}