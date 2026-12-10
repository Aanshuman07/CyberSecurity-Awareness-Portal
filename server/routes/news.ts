import type { RequestHandler } from "express";
import { z } from "zod";
import type { NewsArticle, NewsResponse } from "@shared/api";
import { callGemini } from "../lib/gemini";

const CISA_KEV_URL =
  "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

const CACHE_TTL_MS = 30 * 60 * 1000;

let cachedFeed: {
  articles: NewsArticle[];
  source: "cisa-kev" | "curated-fallback";
  fetchedAt: number;
} | null = null;

const CATEGORY_IMAGES: Record<string, string> = {
  "Data Breach":
    "https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=400",
  Ransomware:
    "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=400",
  Phishing:
    "https://images.unsplash.com/photo-1571171637578-41bc2dd41cd2?w=400",
  Vulnerability:
    "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=400",
  Malware:
    "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=400",
  APT: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=400",
  "Cloud Security":
    "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400",
};

function inferCategory(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("ransomware")) return "Ransomware";
  if (lower.includes("phish") || lower.includes("credential")) return "Phishing";
  if (lower.includes("cloud") || lower.includes("aws") || lower.includes("azure")) {
    return "Cloud Security";
  }
  if (lower.includes("breach") || lower.includes("exfiltrat")) return "Data Breach";
  if (lower.includes("malware") || lower.includes("trojan") || lower.includes("backdoor")) {
    return "Malware";
  }
  if (lower.includes("apt") || lower.includes("nation") || lower.includes("espionage")) {
    return "APT";
  }
  return "Vulnerability";
}

function inferSeverity(
  text: string,
  knownRansomwareCampaignUse?: string,
): "Critical" | "High" | "Medium" | "Low" {
  const lower = text.toLowerCase();
  if (
    knownRansomwareCampaignUse === "Known" ||
    lower.includes("remote code execution") ||
    lower.includes("unauthenticated") ||
    lower.includes("zero-day")
  ) {
    return "Critical";
  }
  if (
    lower.includes("privilege escalation") ||
    lower.includes("authentication bypass") ||
    lower.includes("arbitrary code")
  ) {
    return "High";
  }
  return "Medium";
}

function buildCuratedFallbackArticles(): NewsArticle[] {
  const now = Date.now();
  const entries: Array<
    Omit<NewsArticle, "id" | "views" | "imageUrl" | "publishedAt"> & {
      hoursAgo: number;
    }
  > = [
    {
      title: "CISA KEV Advisory: Patch Known Exploited Edge & VPN Vulnerabilities",
      summary:
        "Organizations should prioritize remediation for actively exploited perimeter VPN and gateway vulnerabilities tracked in the CISA KEV catalog.",
      content:
        "Internet-facing VPN gateways and firewall appliances remain prime initial access targets for ransomware and APT operators. Defenders should verify firmware patch levels, restrict administrative interfaces from public WAN access, and audit authentication logs.",
      overview:
        "Critical perimeter appliances require immediate patching and out-of-band management isolation to prevent unauthorized initial access.",
      category: "Vulnerability",
      severity: "Critical",
      source: "CISA KEV",
      url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
      hoursAgo: 2,
    },
    {
      title: "OWASP Top 10: Mitigating Broken Access Control & API Authorization Flaws",
      summary:
        "Object-level authorization checks (BOLA/IDOR) continue to be the leading cause of enterprise API data exposure.",
      content:
        "Modern single-page applications and microservices rely heavily on REST and GraphQL APIs. Enforcing centralized server-side authorization checks on every resource identifier prevents horizontal and vertical privilege escalation.",
      overview:
        "Verify server-side ownership and role checks on every API endpoint rather than relying on client-side route guards.",
      category: "Cloud Security",
      severity: "High",
      source: "OWASP",
      url: "https://owasp.org/Top10/",
      hoursAgo: 5,
    },
    {
      title: "Adversary-in-the-Middle Phishing Targeting Session Cookies",
      summary:
        "Reverse-proxy phishing toolkits intercept legacy OTP codes and session tokens unless origin-bound MFA is enforced.",
      content:
        "Phishing-resistant FIDO2/WebAuthn passkeys cryptographically bind authentication assertions to the legitimate origin domain, neutralizing AitM proxy interception.",
      overview:
        "Migrate privileged and high-risk accounts from SMS/push prompts to FIDO2 hardware keys or passkeys.",
      category: "Phishing",
      severity: "High",
      source: "CISA Guidance",
      url: "https://www.cisa.gov/MFA",
      hoursAgo: 9,
    },
    {
      title: "Ransomware Containment: Immutable 3-2-1-1-0 Backup Verification",
      summary:
        "Double-extortion groups actively target online backup repositories and domain controllers before encryption.",
      content:
        "Maintaining at least one air-gapped or object-locked immutable backup copy, combined with network microsegmentation and EDR behavioral alerts, drastically shortens recovery timelines.",
      overview:
        "Test offline backup restoration quarterly and enforce separate MFA-protected credentials for backup consoles.",
      category: "Ransomware",
      severity: "Critical",
      source: "NIST / CISA",
      url: "https://www.cisa.gov/stopransomware",
      hoursAgo: 14,
    },
    {
      title: "Open-Source Supply Chain Hardening with Lockfiles and SBOMs",
      summary:
        "Typosquatting and compromised maintainer tokens underscore the need for deterministic dependency pinning.",
      content:
        "Teams should commit lockfiles, run automated SCA audits in CI/CD, verify package provenance, and restrict post-install lifecycle scripts in untrusted build environments.",
      overview:
        "Integrate automated dependency scanning and lockfile integrity verification into CI pipelines.",
      category: "Malware",
      severity: "Medium",
      source: "NVD / NIST",
      url: "https://nvd.nist.gov/",
      hoursAgo: 20,
    },
    {
      title: "Cloud IAM Least-Privilege Auditing Against Token Exfiltration",
      summary:
        "Long-lived static cloud access keys create persistent risk when leaked in repositories or CI logs.",
      content:
        "Replace static IAM user keys with short-lived federated OIDC credentials, enable secret scanning on git pushes, and alert on anomalous CloudTrail STS calls.",
      overview:
        "Eliminate static cloud secrets in favor of ephemeral OIDC tokens and continuous IAM policy least-privilege reviews.",
      category: "Data Breach",
      severity: "High",
      source: "CIS Benchmarks",
      url: "https://www.cisecurity.org/cis-benchmarks",
      hoursAgo: 28,
    },
  ];

  return entries.map((entry, idx) => ({
    id: `curated-${idx + 1}`,
    title: entry.title,
    summary: entry.summary,
    content: entry.content,
    overview: entry.overview,
    category: entry.category,
    severity: entry.severity,
    source: entry.source,
    url: entry.url,
    imageUrl: CATEGORY_IMAGES[entry.category] ?? CATEGORY_IMAGES.Vulnerability,
    publishedAt: new Date(now - entry.hoursAgo * 60 * 60 * 1000).toISOString(),
    views: 1200 + idx * 340,
  }));
}

async function fetchCisaKevArticles(): Promise<NewsArticle[]> {
  const response = await fetch(CISA_KEV_URL, {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`CISA KEV returned ${response.status}`);
  }

  const data = (await response.json()) as {
    vulnerabilities?: Array<{
      cveID: string;
      vendorProject: string;
      product: string;
      vulnerabilityName: string;
      dateAdded: string;
      shortDescription: string;
      requiredAction: string;
      dueDate: string;
      knownRansomwareCampaignUse?: string;
    }>;
  };

  const vulns = (data.vulnerabilities || [])
    .slice()
    .sort((a, b) => (b.dateAdded || "").localeCompare(a.dateAdded || ""))
    .slice(0, 14);

  if (vulns.length === 0) {
    throw new Error("CISA KEV returned no entries");
  }

  return vulns.map((v, idx) => {
    const combinedText = `${v.vulnerabilityName} ${v.shortDescription} ${v.knownRansomwareCampaignUse || ""}`;
    const category =
      v.knownRansomwareCampaignUse === "Known"
        ? "Ransomware"
        : inferCategory(combinedText);
    const severity = inferSeverity(combinedText, v.knownRansomwareCampaignUse);

    return {
      id: `kev-${v.cveID}`,
      cveId: v.cveID,
      title: `${v.cveID}: ${v.vendorProject} ${v.product} — ${v.vulnerabilityName}`,
      summary: v.shortDescription,
      content: `${v.shortDescription} Required Action: ${v.requiredAction} (Remediation due: ${v.dueDate}).`,
      overview: `${v.requiredAction} Due by ${v.dueDate}.${v.knownRansomwareCampaignUse === "Known" ? " Linked to known ransomware campaigns." : ""}`,
      category,
      severity,
      source: "CISA KEV",
      url: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(v.cveID)}`,
      imageUrl: CATEGORY_IMAGES[category] ?? CATEGORY_IMAGES.Vulnerability,
      publishedAt: new Date(v.dateAdded || Date.now()).toISOString(),
      views: 1500 + (14 - idx) * 210,
    };
  });
}

export const handleGetNews: RequestHandler = async (req, res) => {
  const forceRefresh = req.query.refresh === "true";
  const query = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
  const category =
    typeof req.query.category === "string" ? req.query.category.trim() : "";

  const cacheValid =
    cachedFeed && !forceRefresh && Date.now() - cachedFeed.fetchedAt < CACHE_TTL_MS;

  if (!cacheValid) {
    try {
      const liveArticles = await fetchCisaKevArticles();
      cachedFeed = {
        articles: liveArticles,
        source: "cisa-kev",
        fetchedAt: Date.now(),
      };
    } catch {
      cachedFeed = {
        articles: buildCuratedFallbackArticles(),
        source: "curated-fallback",
        fetchedAt: Date.now(),
      };
    }
  }

  let articles = cachedFeed!.articles;
  if (query) {
    articles = articles.filter(
      (a) =>
        a.title.toLowerCase().includes(query) ||
        a.summary.toLowerCase().includes(query) ||
        a.category.toLowerCase().includes(query) ||
        (a.cveId && a.cveId.toLowerCase().includes(query)),
    );
  }
  if (category && category !== "All") {
    articles = articles.filter((a) => a.category === category);
  }

  const response: NewsResponse = {
    articles,
    source: cachedFeed!.source,
    fetchedAt: new Date(cachedFeed!.fetchedAt).toISOString(),
  };
  return res.json(response);
};

const overviewSchema = z.object({
  title: z.string().min(1).max(300),
  summary: z.string().min(1).max(2000),
  category: z.string().min(1).max(100),
  severity: z.enum(["Critical", "High", "Medium", "Low"]),
});

export const handleNewsOverview: RequestHandler = async (req, res) => {
  const parsed = overviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid article payload" });
  }

  const { title, summary, category, severity } = parsed.data;
  const prompt = `Summarize the security impact and immediate defensive action for this advisory in 2 concise sentences (max 80 words):
Title: ${title}
Category: ${category}
Severity: ${severity}
Summary: ${summary}`;

  const result = await callGemini({
    prompt,
    temperature: 0.4,
    maxOutputTokens: 180,
  });

  if (result) {
    return res.json({ overview: result.text, source: "gemini" });
  }

  return res.json({
    overview: `${severity}-severity ${category} advisory: ${summary} Prioritize vendor patching, monitor relevant telemetry, and verify compensating access controls.`,
    source: "fallback",
  });
};
