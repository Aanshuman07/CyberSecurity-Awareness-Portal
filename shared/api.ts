/**
 * Shared types between client and server.
 */

export interface DemoResponse {
  message: string;
}

export interface HealthResponse {
  status: "ok";
  aiConfigured: boolean;
  timestamp: string;
}

export interface ChatHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AiChatRequest {
  message: string;
  history?: ChatHistoryTurn[];
}

export interface AiChatResponse {
  reply: string;
  source: "gemini" | "fallback";
  model?: string;
}

export interface AiQuizRequest {
  category: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  count?: number;
}

export interface GeneratedQuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: "Easy" | "Medium" | "Hard";
}

export interface AiQuizResponse {
  questions: GeneratedQuizQuestion[];
  source: "gemini" | "fallback";
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  overview?: string;
  category: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  source: string;
  url: string;
  imageUrl?: string;
  publishedAt: string;
  views: number;
  cveId?: string;
}

export interface NewsResponse {
  articles: NewsArticle[];
  source: "cisa-kev" | "curated-fallback";
  fetchedAt: string;
}

export interface CertificateRecord {
  credentialId: string;
  courseId: string;
  courseTitle: string;
  recipientName: string;
  issuedAt: string;
}
