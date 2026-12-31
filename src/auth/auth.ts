import * as schema from "../db/auth-schema";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { db } from "../db";
import { env } from "../config/env";

export const auth = betterAuth({
   database: drizzleAdapter(db, { provider: "pg", schema }),
   emailAndPassword: { enabled: true },
   trustedOrigins: [env.clientOrigin],
   advanced: env.clientOrigin.startsWith("https://")
   ? { defaultCookieAttributes: { sameSite: "none", secure: true } }
   : undefined,
});