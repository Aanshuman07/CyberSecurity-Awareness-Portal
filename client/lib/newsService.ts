import { api } from "./api";
import type { NewsArticle } from "@shared/api";

export type { NewsArticle };

class NewsService {
  async fetchLatestCyberSecurityNews(
    forceRefresh = false,
  ): Promise<{ articles: NewsArticle[]; source: string }> {
    try {
      const data = await api.getNews({ refresh: forceRefresh });
      return { articles: data.articles, source: data.source };
    } catch (error) {
      console.error("Failed to fetch news from API:", error);
      return {
        articles: this.getOfflineFallbackNews(),
        source: "offline-fallback",
      };
    }
  }

  async searchNews(query: string, category?: string): Promise<NewsArticle[]> {
    try {
      const data = await api.getNews({ q: query, category });
      return data.articles;
    } catch {
      const q = query.toLowerCase();
      return this.getOfflineFallbackNews().filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q),
      );
    }
  }

  async generateOverview(article: NewsArticle): Promise<string> {
    try {
      const res = await api.generateNewsOverview({
        title: article.title,
        summary: article.summary,
        category: article.category,
        severity: article.severity,
      });
      return res.overview;
    } catch {
      return this.getFallbackOverview(article);
    }
  }

  getFallbackOverview(article: NewsArticle): string {
    return `${article.severity}-severity ${article.category} advisory: ${article.summary} Prioritize vendor patching, monitor relevant telemetry, and verify compensating access controls.`;
  }

  private getOfflineFallbackNews(): NewsArticle[] {
    return [
      {
        id: "offline-cisa-kev",
        title: "CISA KEV Advisory: Prioritize Edge & VPN Vulnerability Patching",
        summary:
          "Actively exploited perimeter appliances remain a top initial access vector for ransomware operations.",
        content:
          "Apply vendor security updates immediately, restrict management ports from public internet exposure, and review authentication logs.",
        overview:
          "Patch internet-facing appliances immediately and enforce phishing-resistant MFA on administrative portals.",
        category: "Vulnerability",
        severity: "Critical",
        source: "CISA KEV",
        url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
        publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        views: 1840,
      },
      {
        id: "offline-owasp-api",
        title: "OWASP Top 10: Enforcing Server-Side Authorization Across APIs",
        summary:
          "Object-level authorization checks prevent unauthorized cross-tenant and horizontal data access.",
        content:
          "Validate user identity, role, and resource ownership on every backend API handler rather than trusting client state.",
        overview:
          "Audit every API route for server-side schema validation and per-object authorization checks.",
        category: "Cloud Security",
        severity: "High",
        source: "OWASP",
        url: "https://owasp.org/Top10/",
        publishedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        views: 1320,
      },
    ];
  }
}

export const newsService = new NewsService();
export default newsService;
