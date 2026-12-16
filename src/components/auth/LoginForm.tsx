"use client";

import { useState } from "react";
import { SocialSignIn } from "@/components/auth/SocialSignIn";
import type { OAuthProvider } from "@/lib/oauth-provider-config";
import { useRouter, useSearchParams } from "next/navigation";
import { safePostAuthPath } from "@/lib/post-auth-redirect";
import { authClient, clearClientAuthState, hydrateBearerTokenFromServer } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { Eye, EyeOff } from "lucide-react";

function getAuthErrorMessage(error: unknown) {
  if (!error) {
    return "Login failed. Please try again.";
  }

  if (typeof error === "string") {
    return error;
  }

  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "object") {
    const candidate = error as {
      code?: string;
      message?: string;
      error?: {
        message?: string;
        statusText?: string;
      };
      statusText?: string;
      status?: number;
    };

    if (candidate.code === "BAD_EMAIL_PASSWORD") {
      return "Invalid email or password. Please make sure you have already registered an account and try again.";
    }

    return (
      candidate.message ||
      candidate.error?.message ||
      candidate.error?.statusText ||
      candidate.statusText ||
      (candidate.status ? `Login failed with status ${candidate.status}.` : null) ||
      "Login failed. Please try again."
    );
  }

  return "Login failed. Please try again.";
}

export const LoginForm = ({ oauthProviders = [] }: { oauthProviders?: OAuthProvider[] }) => {
  const router = useRouter();
  const search = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const { refetch } = useSession();
  
  const redirectTo = safePostAuthPath(search.get("redirect"));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please enter your email and password");
      return;
    }
    setLoading(true);
    try {
      // Sign in
      const { data, error } = await authClient.signIn.email({
        email,
        password,
        rememberMe,
      });
      
      if (error) {
        clearClientAuthState();
        toast.error(getAuthErrorMessage(error));
        setLoading(false);
        return;
      }
      
      // Extract session token from response
      const sessionToken = (data as any)?.session?.token || (data as any)?.token || (data as any)?.sessionToken;
      
      if (sessionToken) {
        // Store token for API requests
        localStorage.setItem("bearer_token", sessionToken);
        
        // Also set as cookie for any server-side needs
        document.cookie = `bearer_token=${sessionToken}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
      } else {
        await hydrateBearerTokenFromServer();
      }
      
      // Mark login as successful and trigger session refresh
      setLoginSuccess(true);
      const refreshedSession = await refetch();

      if (refreshedSession?.user) {
        toast.success("Logged in successfully!");
        router.replace(redirectTo);
        router.refresh();
        return;
      }

      clearClientAuthState();
      setLoginSuccess(false);
      setLoading(false);
      toast.error("Login did not create a valid session. Please try again.");
      
    } catch (err) {
      console.error("Login error:", err);
      clearClientAuthState();
      setLoginSuccess(false);
      toast.error(getAuthErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto">
      {/* Subtle background */}
      <div className="relative bg-gradient-to-br from-background to-muted/30 rounded-3xl p-8 border border-border/20 shadow-xl backdrop-blur-sm">
        {search.get("registered") === "true" && (
          <div className="mb-6 p-4 bg-accent/10 rounded-2xl text-sm text-accent-foreground">
            Account created successfully! Please log in to continue.
          </div>
        )}
        <Card className="border-0 bg-transparent">
          <CardHeader className="text-center space-y-2">
            <CardTitle className="text-4xl font-serif font-bold text-foreground">Welcome Back</CardTitle>
            <CardDescription className="text-lg text-muted-foreground leading-relaxed">
              Sign in to your account to continue
            </CardDescription>
          </CardHeader>
          {search.has("error") && (
            <p role="alert" className="px-6 pb-4 text-sm text-muted-foreground">
              Social sign-in did not complete. Try again or sign in with your existing email and password.
            </p>
          )}
          <form onSubmit={onSubmit} className="space-y-6">
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-base font-medium text-foreground">Email</Label>
                <Input 
                  id="email" 
                  type="email" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  required 
                  autoComplete="email" 
                  className="h-12 rounded-xl text-lg bg-card/50 border-border/50 focus:border-primary focus:ring-primary/20"
                  placeholder="Enter your email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-base font-medium text-foreground">Password</Label>
                <div className="relative">
                  <Input 
                    id="password" 
                    type={showPassword ? "text" : "password"} 
                    value={password} 
                    onChange={(e) => setPassword(e.target.value)} 
                    required 
                    autoComplete="off" 
                    className="h-12 rounded-xl pr-12 text-lg bg-card/50 border-border/50 focus:border-primary focus:ring-primary/20"
                    placeholder="Enter your password"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 h-10 w-10 -translate-y-1/2 rounded-lg text-muted-foreground hover:text-foreground"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-muted/20 rounded-xl">
                <Checkbox id="remember" checked={rememberMe} onCheckedChange={(v) => setRememberMe(!!v)} className="border-foreground/30" />
                <Label htmlFor="remember" className="text-sm text-muted-foreground font-medium leading-relaxed">
                  Remember me
                </Label>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-4 pt-0">
              <Button 
                type="submit" 
                className="w-full h-14 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 text-lg font-serif font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105" 
                disabled={loading || loginSuccess}
              >
                {loading || loginSuccess ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground mr-2"></div>
                    {loginSuccess ? "Redirecting..." : "Signing in..."}
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
              {oauthProviders.length > 0 && (
                <div className="w-full">
                  <SocialSignIn providers={oauthProviders} returnTo={redirectTo} disabled={loading || loginSuccess} />
                </div>
              )}
              <p className="text-center text-sm text-muted-foreground">
                Don't have an account? <Link className="text-primary hover:underline font-medium transition-colors" href="/register">Sign up</Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
};
