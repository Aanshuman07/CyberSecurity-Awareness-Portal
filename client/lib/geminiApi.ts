import { api } from "./api";
import type { GeneratedQuizQuestion } from "@shared/api";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export type QuizQuestion = GeneratedQuizQuestion;

class GeminiAIService {
  private conversationHistory: ChatMessage[] = [];

  async sendMessage(userMessage: string): Promise<string> {
    const trimmedMessage = userMessage.trim();
    if (!trimmedMessage) {
      return "Please enter a cybersecurity or digital safety question to get started.";
    }

    try {
      const response = await api.chatWithAi({
        message: trimmedMessage,
        history: this.conversationHistory.slice(-4).map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
      });

      this.addToHistory("user", trimmedMessage);
      this.addToHistory("assistant", response.reply);
      return response.reply;
    } catch (error) {
      console.error("CyberSafe AI service error:", error);
      return this.getOfflineFallbackResponse(trimmedMessage);
    }
  }

  async generateQuizQuestions(
    category: string,
    difficulty: "Beginner" | "Intermediate" | "Advanced",
    numberOfQuestions = 5,
  ): Promise<QuizQuestion[]> {
    try {
      const response = await api.generateAiQuiz({
        category,
        difficulty,
        count: numberOfQuestions,
      });
      return response.questions;
    } catch (error) {
      console.warn("Quiz generation fallback triggered:", error);
      return this.getFallbackQuestions(category, difficulty, numberOfQuestions);
    }
  }

  private getOfflineFallbackResponse(userMessage: string): string {
    return `### 🛡️ CyberSafe Defensive Guidance

**Topic:** *${userMessage}*

1. **Identity & MFA:** Enforce FIDO2/WebAuthn or TOTP multi-factor authentication and use unique passwords stored in a password manager.
2. **Patch & Segment:** Keep operating systems and dependencies patched and apply least-privilege access controls.
3. **Verify & Backup:** Confirm urgent requests out-of-band and maintain immutable 3-2-1 backups.

*Note: Returned by the local offline defensive engine because the API server could not be reached.*`;
  }

  private getFallbackQuestions(
    category: string,
    difficulty: "Beginner" | "Intermediate" | "Advanced",
    numberOfQuestions: number,
  ): QuizQuestion[] {
    const mappedDifficulty: "Easy" | "Medium" | "Hard" =
      difficulty === "Beginner"
        ? "Easy"
        : difficulty === "Intermediate"
          ? "Medium"
          : "Hard";

    const pool = [
      {
        question: `What is the primary objective of defensive controls in ${category.toLowerCase()}?`,
        options: [
          "To eliminate all software updates",
          "To identify, protect against, and mitigate security threats",
          "To reduce hardware processing capacity",
          "To bypass authentication requirements",
        ],
        correctAnswer: 1,
        explanation: `The primary objective of ${category.toLowerCase()} controls is to safeguard assets and mitigate threat vectors.`,
      },
      {
        question:
          "Which security principle asserts that users should only receive the minimum access required for their role?",
        options: [
          "Security through Obscurity",
          "Principle of Least Privilege",
          "Open Architecture Model",
          "Implicit Trust Boundary",
        ],
        correctAnswer: 1,
        explanation:
          "The Principle of Least Privilege limits user access rights to only what is strictly necessary to perform authorized duties.",
      },
      {
        question:
          "What is considered the most secure MFA method against adversary-in-the-middle phishing?",
        options: [
          "SMS text message codes",
          "Voice telephone call prompts",
          "FIDO2 / WebAuthn hardware security keys",
          "Email verification links",
        ],
        correctAnswer: 2,
        explanation:
          "FIDO2 / WebAuthn tokens use origin-bound public key cryptography that cannot be replayed or phished by proxy servers.",
      },
    ];

    return Array.from({ length: numberOfQuestions }, (_, i) => ({
      id: i + 1,
      ...pool[i % pool.length],
      difficulty: mappedDifficulty,
    }));
  }

  private addToHistory(role: "user" | "assistant", content: string): void {
    this.conversationHistory.push({
      id: Date.now().toString(),
      role,
      content,
      timestamp: new Date(),
    });
    if (this.conversationHistory.length > 10) {
      this.conversationHistory = this.conversationHistory.slice(-10);
    }
  }

  getConversationHistory(): ChatMessage[] {
    return [...this.conversationHistory];
  }

  clearHistory(): void {
    this.conversationHistory = [];
  }

  getQuickResponses(): { question: string; icon: string }[] {
    return [
      { question: "What is two-factor authentication and why is SMS insecure?", icon: "🔐" },
      { question: "How can I spot modern spear-phishing attempts?", icon: "🎣" },
      { question: "Best practices for password management and passphrases", icon: "🔑" },
      { question: "How does ransomware spread and how do I prevent it?", icon: "🛡️" },
      { question: "How do I secure my home router and Wi-Fi network?", icon: "📶" },
      { question: "What are the latest enterprise and personal cyber threats?", icon: "⚠️" },
      { question: "What is Zero Trust security architecture?", icon: "🎯" },
      { question: "How do I set up a secure 3-2-1 backup strategy?", icon: "💾" },
    ];
  }
}

export const geminiAI = new GeminiAIService();
export default geminiAI;
