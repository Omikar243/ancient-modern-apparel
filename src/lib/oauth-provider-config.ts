// Server configuration. Import this only from server modules.
const providerNames = ["google", "github"] as const;
export type OAuthProvider = (typeof providerNames)[number];

const credentials = {
  google: [process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET],
  github: [process.env.GITHUB_CLIENT_ID, process.env.GITHUB_CLIENT_SECRET],
} as const;

export function configuredSocialProviders() {
  const providers: Partial<Record<OAuthProvider, {
    clientId: string;
    clientSecret: string;
  }>> = {};

  for (const name of providerNames) {
    const [clientId, clientSecret] = credentials[name];
    if (clientId?.trim() && clientSecret?.trim()) {
      providers[name] = { clientId: clientId.trim(), clientSecret: clientSecret.trim() };
    }
  }

  return providers;
}

export function enabledOAuthProviders(): OAuthProvider[] {
  const configured = configuredSocialProviders();
  return providerNames.filter((name) => Boolean(configured[name]));
}
