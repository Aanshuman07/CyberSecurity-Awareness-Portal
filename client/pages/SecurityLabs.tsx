import { useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Terminal,
  MailWarning,
  KeyRound,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  Eye,
  EyeOff,
} from "lucide-react";

interface PhishingScenario {
  id: string;
  sender: string;
  replyTo: string;
  subject: string;
  body: string;
  attachment: string | null;
  linkDisplay: string;
  linkActual: string;
  isPhishing: boolean;
  redFlags: string[];
}

const PHISHING_SCENARIOS: PhishingScenario[] = [
  {
    id: "phish-1",
    sender: "security-alert@micr0soft-support.com",
    replyTo: "urgent-desk@mail-verify.ru",
    subject: "URGENT: Your corporate mailbox will be suspended in 2 hours",
    body: "Dear User, unusual sign-in activity was detected. Confirm your password immediately using the portal link below or lose access.",
    attachment: "Account_Verification_Form.html",
    linkDisplay: "https://login.microsoftonline.com/verify",
    linkActual: "https://micr0soft-support.com/oauth-capture",
    isPhishing: true,
    redFlags: [
      "Typosquatted domain ('micr0soft-support.com' uses zero instead of 'o')",
      "Reply-To domain mismatch ('mail-verify.ru')",
      "False urgency ('suspended in 2 hours') and generic greeting",
      "Link destination mismatch and suspicious '.html' attachment",
    ],
  },
  {
    id: "phish-2",
    sender: "no-reply@github.com",
    replyTo: "no-reply@github.com",
    subject: "[GitHub] A new SSH public key was added to your account",
    body: "Hello Anshuman, an ED25519 SSH key titled 'Workstation-2026' was added to your account. If this was not you, visit your GitHub security settings directly.",
    attachment: null,
    linkDisplay: "https://github.com/settings/keys",
    linkActual: "https://github.com/settings/keys",
    isPhishing: false,
    redFlags: [
      "Legitimate sender and matching Reply-To domain (github.com)",
      "Personalized greeting with no password prompt or urgency threat",
      "Displayed URL matches actual destination over HTTPS",
    ],
  },
  {
    id: "phish-3",
    sender: "ceo.office@company-exec-mail.net",
    replyTo: "ceo.office@company-exec-mail.net",
    subject: "Confidential Wire Transfer Needed Today",
    body: "Hi, I am currently boarding a flight and cannot take calls. Please process an urgent $18,500 vendor invoice immediately and reply once sent.",
    attachment: "Invoice_Urgent_492.pdf.exe",
    linkDisplay: "No links included",
    linkActual: "N/A",
    isPhishing: true,
    redFlags: [
      "External look-alike domain ('company-exec-mail.net') impersonating executive authority",
      "Out-of-band verification blocked ('cannot take calls') + financial urgency",
      "Double-extension executable attachment ('.pdf.exe')",
    ],
  },
];

function analyzePassword(password: string) {
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^A-Za-z0-9]/.test(password)) pool += 32;

  const entropy =
    password.length > 0 && pool > 0
      ? Math.round(password.length * Math.log2(pool))
      : 0;

  const warnings: string[] = [];
  if (password.length > 0 && password.length < 12) {
    warnings.push("Use at least 12–16 characters (longer passphrases resist brute force).");
  }
  if (/^(password|123456|qwerty|admin|letmein)/i.test(password)) {
    warnings.push("Starts with a common dictionary or breached password pattern.");
  }
  if (/(.)\1{2,}/.test(password)) {
    warnings.push("Contains repeated characters (e.g., 'aaa' or '111').");
  }
  if (pool <= 36 && password.length > 0) {
    warnings.push("Add uppercase, digits, or symbols to expand the character space.");
  }

  let rating: "Weak" | "Fair" | "Strong" | "Very Strong" = "Weak";
  let score = Math.min(100, Math.round((entropy / 90) * 100));
  if (entropy >= 80 && warnings.length === 0) {
    rating = "Very Strong";
  } else if (entropy >= 60) {
    rating = "Strong";
  } else if (entropy >= 40) {
    rating = "Fair";
  }
  if (warnings.some((w) => w.includes("common dictionary"))) {
    rating = "Weak";
    score = Math.min(score, 20);
  }

  return { entropy, pool, score, rating, warnings };
}

export default function SecurityLabs() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [verdict, setVerdict] = useState<"phishing" | "legit" | null>(null);
  const [testPassword, setTestPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  const scenario = PHISHING_SCENARIOS[scenarioIdx];
  const passwordReport = useMemo(
    () => analyzePassword(testPassword),
    [testPassword],
  );

  const isCorrectVerdict =
    verdict !== null &&
    ((verdict === "phishing" && scenario.isPhishing) ||
      (verdict === "legit" && !scenario.isPhishing));

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="container px-4 py-12 flex-1 max-w-5xl">
        <div className="text-center max-w-2xl mx-auto mb-10 animate-fade-up">
          <div className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium bg-muted/50 text-muted-foreground border-border/60 mb-4">
            <Terminal className="mr-1.5 h-3.5 w-3.5 text-primary" />
            Hands-On Defense Simulators
          </div>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-4 text-foreground">
            Interactive Security Labs
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Practice spotting phishing headers and evaluating credential entropy
            in a safe, client-side sandbox.
          </p>
        </div>

        <Tabs defaultValue="phishing" className="space-y-6">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 h-10 bg-muted/60 p-1">
            <TabsTrigger value="phishing" className="text-xs">
              <MailWarning className="h-3.5 w-3.5 mr-1.5" />
              Phishing Inspector
            </TabsTrigger>
            <TabsTrigger value="password" className="text-xs">
              <KeyRound className="h-3.5 w-3.5 mr-1.5" />
              Password Analyzer
            </TabsTrigger>
          </TabsList>

          {/* Lab 1: Phishing Email Inspector */}
          <TabsContent value="phishing" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                {PHISHING_SCENARIOS.map((item, idx) => (
                  <Button
                    key={item.id}
                    size="sm"
                    variant={idx === scenarioIdx ? "default" : "outline"}
                    className="h-8 text-xs"
                    onClick={() => {
                      setScenarioIdx(idx);
                      setVerdict(null);
                    }}
                  >
                    Scenario #{idx + 1}
                  </Button>
                ))}
              </div>
              <Badge variant="outline" className="text-xs font-mono">
                Email Triage Drill
              </Badge>
            </div>

            <Card className="border border-border/80 bg-card">
              <CardHeader className="border-b border-border/60 bg-muted/20">
                <div className="space-y-1.5 text-xs font-mono">
                  <div>
                    <span className="text-muted-foreground">From: </span>
                    <span className="text-foreground">{scenario.sender}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Reply-To: </span>
                    <span className="text-foreground">{scenario.replyTo}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Subject: </span>
                    <span className="font-semibold text-foreground">
                      {scenario.subject}
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                <p className="text-sm text-foreground/90 leading-relaxed">
                  {scenario.body}
                </p>

                <div className="p-3.5 rounded-lg bg-muted/30 border border-border/60 space-y-1.5 text-xs font-mono">
                  <div>
                    <span className="text-muted-foreground">
                      Displayed Link:{" "}
                    </span>
                    <span>{scenario.linkDisplay}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      Hover Target URL:{" "}
                    </span>
                    <span className="text-primary">{scenario.linkActual}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Attachment: </span>
                    <span>{scenario.attachment || "None"}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button
                    variant={verdict === "phishing" ? "destructive" : "outline"}
                    size="sm"
                    onClick={() => setVerdict("phishing")}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 mr-1.5" />
                    Report as Phishing
                  </Button>
                  <Button
                    variant={verdict === "legit" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setVerdict("legit")}
                  >
                    <ShieldCheck className="h-3.5 w-3.5 mr-1.5" />
                    Mark Legitimate
                  </Button>
                </div>

                {verdict !== null && (
                  <div
                    className={`p-4 rounded-xl border text-xs space-y-2 ${
                      isCorrectVerdict
                        ? "border-emerald-500/30 bg-emerald-500/5"
                        : "border-rose-500/30 bg-rose-500/5"
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      {isCorrectVerdict ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          <span>
                            Correct Assessment (
                            {scenario.isPhishing
                              ? "Phishing Attempt"
                              : "Legitimate Email"}
                            )
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-rose-400" />
                          <span>
                            Incorrect — This is{" "}
                            {scenario.isPhishing
                              ? "a Phishing Attempt"
                              : "a Legitimate Notification"}
                          </span>
                        </>
                      )}
                    </div>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                      {scenario.redFlags.map((flag, i) => (
                        <li key={i}>{flag}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Lab 2: Password Strength & Entropy Analyzer */}
          <TabsContent value="password">
            <Card className="border border-border/80 bg-card">
              <CardHeader>
                <CardTitle className="text-base">
                  Client-Side Password & Passphrase Entropy Analyzer
                </CardTitle>
                <CardDescription className="text-xs">
                  Evaluated 100% locally in your browser — nothing is logged or
                  sent over the network.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="relative">
                  <Input
                    type={showPass ? "text" : "password"}
                    placeholder="Type a sample passphrase to evaluate..."
                    value={testPassword}
                    onChange={(e) => setTestPassword(e.target.value)}
                    className="pr-10 h-10 text-sm font-mono"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                    onClick={() => setShowPass((v) => !v)}
                  >
                    {showPass ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      Strength Rating
                    </span>
                    <Badge
                      variant={
                        passwordReport.rating === "Weak"
                          ? "destructive"
                          : "default"
                      }
                    >
                      {testPassword ? passwordReport.rating : "Enter Input"}
                    </Badge>
                  </div>
                  <Progress value={passwordReport.score} className="h-2" />
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-lg border border-border/60 bg-muted/20">
                    <div className="text-lg font-bold font-mono">
                      {testPassword.length}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Length
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-border/60 bg-muted/20">
                    <div className="text-lg font-bold font-mono">
                      {passwordReport.entropy} bits
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Est. Entropy
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-border/60 bg-muted/20">
                    <div className="text-lg font-bold font-mono">
                      {passwordReport.pool}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Charset Pool
                    </div>
                  </div>
                </div>

                {passwordReport.warnings.length > 0 && (
                  <div className="p-3.5 rounded-lg border border-amber-500/30 bg-amber-500/5 text-xs space-y-1">
                    <p className="font-semibold text-amber-400">
                      Hardening Recommendations
                    </p>
                    <ul className="list-disc list-inside text-muted-foreground space-y-1">
                      {passwordReport.warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
}
