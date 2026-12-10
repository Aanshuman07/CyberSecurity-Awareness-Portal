import fs from "fs";
import path from "path";

let envLoaded = false;

/**
 * Loads variables from the workspace .env file into process.env without
 * overriding variables already set by the host environment.
 */
export function loadServerEnv(): void {
  if (envLoaded) return;
  envLoaded = true;

  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (!fs.existsSync(envPath)) return;

    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;

      const eqIndex = trimmed.indexOf("=");
      if (eqIndex <= 0) continue;

      const key = trimmed.slice(0, eqIndex).trim();
      let value = trimmed.slice(eqIndex + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }

      if (key && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  } catch (error) {
    console.warn("Failed to load .env file:", error);
  }
}

export function getGeminiApiKey(): string {
  loadServerEnv();
  const key = (
    process.env.GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    ""
  ).trim();
  if (!key || key.startsWith("your_")) {
    return "";
  }
  return key;
}
