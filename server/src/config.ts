export const config = {
  port: Number(process.env.PORT ?? 3001),
  provider: process.env.LOCAL_MODEL_PROVIDER ?? "ollama",
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434",
  ollamaModel: process.env.OLLAMA_MODEL ?? "gemma3:4b",
  timeoutMs: Number(process.env.LOCAL_MODEL_TIMEOUT_MS ?? 30000),
  allowMockFallback: process.env.ALLOW_MOCK_FALLBACK !== "false"
};
