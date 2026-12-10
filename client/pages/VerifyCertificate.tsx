import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import type { CertificateRecord } from "@shared/api";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Award,
} from "lucide-react";
import { findLocalCertificate } from "@/lib/progressStorage";
import { api } from "@/lib/api";

export default function VerifyCertificate() {
  const { credentialId: paramId } = useParams<{ credentialId?: string }>();
  const [queryId, setQueryId] = useState(paramId || "");
  const [record, setRecord] = useState<CertificateRecord | null>(null);
  const [searched, setSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const runVerification = async (idToCheck: string) => {
    const cleaned = idToCheck.trim();
    if (!cleaned) return;
    setIsLoading(true);
    setSearched(true);

    try {
      const serverRes = await api.verifyCertificate(cleaned);
      if (serverRes.verified && serverRes.certificate) {
        setRecord(serverRes.certificate);
        setIsLoading(false);
        return;
      }
    } catch {
      // Fall back to local browser registry
    }

    const local = findLocalCertificate(cleaned);
    setRecord(local);
    setIsLoading(false);
  };

  useEffect(() => {
    if (paramId) {
      setQueryId(paramId);
      runVerification(paramId);
    }
  }, [paramId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runVerification(queryId);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="container px-4 py-14 flex-1 max-w-xl">
        <Button
          variant="ghost"
          size="sm"
          className="mb-6 h-8 px-2 text-xs text-muted-foreground"
          asChild
        >
          <Link to="/dashboard">
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
            Back to Dashboard
          </Link>
        </Button>

        <div className="text-center mb-8 animate-fade-up">
          <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/25 text-primary flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            Credential Verification
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Verify CyberSafe Academy completion certificates by Credential ID
          </p>
        </div>

        <Card className="border border-border/80 bg-card mb-6">
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                placeholder="Enter Credential ID (e.g. CS-CYBERSECFUND-DEMO)"
                value={queryId}
                onChange={(e) => setQueryId(e.target.value)}
                className="h-9 text-xs font-mono"
              />
              <Button type="submit" size="sm" className="h-9 px-4 text-xs" disabled={isLoading}>
                <Search className="h-3.5 w-3.5 mr-1.5" />
                Verify
              </Button>
            </form>
          </CardContent>
        </Card>

        {searched && !isLoading && (
          <Card className="border border-border/80 bg-card animate-fade-up">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                {record ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    <span>Valid Credential</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-rose-400" />
                    <span>Credential Not Found</span>
                  </>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-3">
              {record ? (
                <div className="space-y-2.5 divide-y divide-border/60">
                  <div className="flex justify-between py-1.5">
                    <span className="text-muted-foreground">Credential ID</span>
                    <span className="font-mono font-semibold text-foreground">
                      {record.credentialId}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-muted-foreground">Recipient</span>
                    <span className="font-medium text-foreground">
                      {record.recipientName}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-muted-foreground">Course Completed</span>
                    <Badge variant="outline" className="text-[11px]">
                      <Award className="h-3 w-3 mr-1 text-primary" />
                      {record.courseTitle}
                    </Badge>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-muted-foreground">Issued On</span>
                    <span className="text-foreground">
                      {new Date(record.issuedAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground leading-relaxed">
                  No certificate matched <span className="font-mono text-foreground">{queryId}</span>. Ensure the certificate was generated/downloaded first and check for typos.
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </main>
      <Footer />
    </div>
  );
}
