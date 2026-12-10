import type {
  AiChatRequest,
  AiChatResponse,
  AiQuizRequest,
  AiQuizResponse,
  CertificateRecord,
  HealthResponse,
  NewsArticle,
  NewsResponse,
} from "@shared/api";

class ApiService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<T> {
    const response = await fetch(endpoint, {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }

    return (await response.json()) as T;
  }

  async healthCheck(): Promise<HealthResponse> {
    return this.request<HealthResponse>("/api/health");
  }

  async chatWithAi(payload: AiChatRequest): Promise<AiChatResponse> {
    return this.request<AiChatResponse>("/api/ai/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async generateAiQuiz(payload: AiQuizRequest): Promise<AiQuizResponse> {
    return this.request<AiQuizResponse>("/api/ai/quiz", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async getNews(params?: {
    q?: string;
    category?: string;
    refresh?: boolean;
  }): Promise<NewsResponse> {
    const query = new URLSearchParams();
    if (params?.q) query.set("q", params.q);
    if (params?.category) query.set("category", params.category);
    if (params?.refresh) query.set("refresh", "true");
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return this.request<NewsResponse>(`/api/news${suffix}`);
  }

  async generateNewsOverview(
    article: Pick<NewsArticle, "title" | "summary" | "category" | "severity">,
  ): Promise<{ overview: string; source: string }> {
    return this.request("/api/news/overview", {
      method: "POST",
      body: JSON.stringify(article),
    });
  }

  async issueCertificate(
    record: CertificateRecord,
  ): Promise<CertificateRecord> {
    return this.request<CertificateRecord>("/api/certificates/issue", {
      method: "POST",
      body: JSON.stringify(record),
    });
  }

  async verifyCertificate(
    credentialId: string,
  ): Promise<{ verified: boolean; certificate?: CertificateRecord }> {
    return this.request(
      `/api/certificates/verify/${encodeURIComponent(credentialId)}`,
    );
  }
}

export const api = new ApiService();
export default api;
