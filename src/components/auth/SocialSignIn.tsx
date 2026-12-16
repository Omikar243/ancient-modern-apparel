"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient, clearClientAuthState } from "@/lib/auth-client";
import type { OAuthProvider } from "@/lib/oauth-provider-config";
import { safePostAuthPath } from "@/lib/post-auth-redirect";

const labels: Record<OAuthProvider, string> = { google: "Google", github: "GitHub" };

export function SocialSignIn({
  providers,
  returnTo = "/",
  disabled = false,
}: {
  providers: OAuthProvider[];
  returnTo?: string;
  disabled?: boolean;
}) {
  const [pending, setPending] = useState<OAuthProvider | null>(null);

  async function start(provider: OAuthProvider) {
    setPending(provider);
    try {
      clearClientAuthState();
      const errorURL = new URL("/login", window.location.origin);
      errorURL.searchParams.set("redirect", safePostAuthPath(returnTo));
      const { error } = await authClient.signIn.social({
        provider,
        callbackURL: safePostAuthPath(returnTo),
        errorCallbackURL: errorURL.pathname + errorURL.search,
      });
      if (error) {
        toast.error(`Could not continue with ${labels[provider]}. Please try again.`);
        setPending(null);
      }
    } catch {
      toast.error(`Could not continue with ${labels[provider]}. Please try again.`);
      setPending(null);
    }
  }

  if (!providers.length) return null;

  return (
    <div className="grid gap-2" aria-label="Other ways to sign in">
      {providers.map((provider) => (
        <Button
          key={provider}
          type="button"
          variant="outline"
          className="h-11 w-full"
          disabled={disabled || pending !== null}
          onClick={() => void start(provider)}
        >
          {pending === provider ? `Opening ${labels[provider]}…` : `Continue with ${labels[provider]}`}
        </Button>
      ))}
    </div>
  );
}
