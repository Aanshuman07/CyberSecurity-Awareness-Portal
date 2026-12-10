import express from "express";
import cors from "cors";
import type { HealthResponse } from "@shared/api";
import { loadServerEnv, getGeminiApiKey } from "./lib/env";
import { createRateLimiter } from "./lib/rateLimit";
import { handleDemo } from "./routes/demo";
import { handleAiChat, handleAiHealth, handleAiQuiz } from "./routes/ai";
import { handleGetNews, handleNewsOverview } from "./routes/news";
import {
  handleIssueCertificate,
  handleVerifyCertificate,
} from "./routes/certificates";

export function createServer() {
  loadServerEnv();

  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));

  const aiRateLimiter = createRateLimiter(30, 60 * 1000);

  // Health & diagnostic routes
  app.get("/api/ping", (_req, res) => {
    res.json({ message: "Hello from CyberSecurity Awareness Portal API" });
  });

  app.get("/api/health", (_req, res) => {
    const response: HealthResponse = {
      status: "ok",
      aiConfigured: Boolean(getGeminiApiKey()),
      timestamp: new Date().toISOString(),
    };
    res.json(response);
  });

  app.get("/api/demo", handleDemo);

  // AI routes (API key kept strictly on server)
  app.get("/api/ai/health", handleAiHealth);
  app.post("/api/ai/chat", aiRateLimiter, handleAiChat);
  app.post("/api/ai/quiz", aiRateLimiter, handleAiQuiz);

  // Security intelligence / news routes
  app.get("/api/news", handleGetNews);
  app.post("/api/news/overview", aiRateLimiter, handleNewsOverview);

  // Certificate registry routes
  app.post("/api/certificates/issue", handleIssueCertificate);
  app.get("/api/certificates/verify/:credentialId", handleVerifyCertificate);

  return app;
}
