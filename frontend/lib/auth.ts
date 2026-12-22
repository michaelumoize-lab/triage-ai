import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/prisma";

const BETTER_AUTH_SECRET = process.env.BETTER_AUTH_SECRET;
if (!BETTER_AUTH_SECRET) {
  throw new Error("BETTER_AUTH_SECRET environment variable is required");
}

function getTrustedOrigins(): string[] {
  const origins = new Set<string>(["http://localhost:3000"]);

  const envUrls = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.BETTER_AUTH_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
  ];

  for (const url of envUrls) {
    if (url) {
      origins.add(url.replace(/\/+$/, ""));
    }
  }

  if (process.env.TRUSTED_ORIGINS) {
    for (const origin of process.env.TRUSTED_ORIGINS.split(",")) {
      const cleaned = origin.trim().replace(/\/+$/, "");
      if (cleaned) origins.add(cleaned);
    }
  }

  return Array.from(origins);
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secret: BETTER_AUTH_SECRET,
  trustedOrigins: getTrustedOrigins(),

  // Email & Password Authentication
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    async sendResetPassword({ user, url }) {
      const resendApiKey = process.env.RESEND_API_KEY;
      const fromEmail =
        process.env.EMAIL_FROM || "TriageAI <onboarding@resend.dev>";

      if (!resendApiKey) {
        if (process.env.NODE_ENV !== "production") {
          console.info(`[TriageAI Auth] Password reset link for ${user.email}: ${url}`);
        } else {
          console.error(
            "RESEND_API_KEY is not configured; cannot send password reset email.",
          );
        }
        return;
      }

      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [user.email],
          subject: "Reset your TriageAI password",
          html: `<p>Hello Dr. ${user.name || ""},</p><p>Click the link below to reset your TriageAI password:</p><p><a href="${url}">Reset Password</a></p><p>If you did not request this, you can safely ignore this email.</p>`,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Failed to send password reset email via Resend:", errorText);
        throw new Error("Failed to send password reset email");
      }
    },
  },

  // Social Providers - Google Only
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },

  // Session Configuration
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
  },

  // Account Configuration
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
    },
  },

  // User Configuration - Custom fields for doctors
  user: {
    additionalFields: {
      specialty: {
        type: "string",
        required: false,
        defaultValue: null,
      },
      phone: {
        type: "string",
        required: false,
        defaultValue: null,
      },
      isActive: {
        type: "boolean",
        required: true,
        defaultValue: true,
      },
      lastLoginAt: {
        type: "date",
        required: false,
        defaultValue: null,
      },
    },
  },
});
