import { useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Shield,
  Mail,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { isFirebaseConfigured } from "@/lib/firebase";

export default function ForgotPassword() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      await resetPassword(email);
      setSubmitted(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process password reset request.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/20 flex items-center justify-center p-4">
      <div className="w-full max-w-sm animate-fade-up">
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2 mb-3 group">
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center text-primary transition-transform group-hover:scale-105">
              <Shield className="h-4 w-4" />
            </div>
            <span className="font-bold text-lg tracking-tight text-foreground">
              CyberSafe
            </span>
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Reset Account Password
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Recover access to your security training account
          </p>
        </div>

        <Card className="border border-border/80 shadow-xl bg-card animate-scale-in">
          <CardHeader className="pb-2 pt-5 px-6">
            <Link
              to="/login"
              className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground w-fit"
            >
              <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
              Back to Sign In
            </Link>
          </CardHeader>

          <CardContent className="space-y-4 px-6 pb-6 pt-2">
            {submitted ? (
              <div className="space-y-4 text-center py-2">
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    {isFirebaseConfigured()
                      ? "Reset Link Sent"
                      : "Demo Account Reset Ready"}
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {isFirebaseConfigured()
                      ? `If an account exists for ${email}, a password reset email has been dispatched.`
                      : `Sandbox credentials for ${email} have been reset. You can now sign in with a new password.`}
                  </p>
                </div>
                <Button asChild className="w-full h-9 text-sm font-medium">
                  <Link to="/login">Return to Sign In</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="flex items-start gap-2 p-2.5 rounded-lg bg-destructive/10 text-destructive text-xs border border-destructive/20 leading-relaxed">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="reset-email" className="text-xs font-medium">
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      id="reset-email"
                      type="email"
                      placeholder="operator@cybersafe.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="pl-9 h-9 text-sm"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-9 text-sm font-medium"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    "Send Reset Instructions"
                  )}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-[11px] text-muted-foreground/80 mt-6 flex items-center justify-center gap-1.5">
          <Lock className="h-3 w-3 text-emerald-400" />
          Protected account recovery
        </p>
      </div>
    </div>
  );
}
