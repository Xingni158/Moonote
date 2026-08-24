import { config } from "../config.js";
import { repository } from "../repositories/memoryRepository.js";
import { ModelInteractionLog, ModelStatus } from "../types.js";

type GenerateOptions = {
  system: string;
  prompt: string;
  json?: boolean;
  stage?: ModelInteractionLog["stage"];
};

type OllamaResponse = {
  response: string;
};

type OllamaTagsResponse = {
  models?: Array<{
    name: string;
    model?: string;
  }>;
};

export class LocalModelClient {
  private parseJsonPayload(content: string) {
    const trimmed = content.trim();
    try {
      return JSON.parse(trimmed);
    } catch {
      const codeFenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
      if (codeFenceMatch) {
        return JSON.parse(codeFenceMatch[1]);
      }

      const objectMatch = trimmed.match(/\{[\s\S]*\}$/);
      if (objectMatch) {
        return JSON.parse(objectMatch[0]);
      }

      throw new Error("模型返回的 JSON 无法解析");
    }
  }

  async generate({ system, prompt, json, stage }: GenerateOptions) {
    if (config.provider !== "ollama") {
      throw new Error(`Unsupported local model provider: ${config.provider}`);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

    try {
      const response = await fetch(`${config.ollamaBaseUrl}/api/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: config.ollamaModel,
          system,
          prompt,
          stream: false,
          format: json ? "json" : undefined
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`Ollama request failed: ${response.status} ${response.statusText}`);
      }

      const data = (await response.json()) as OllamaResponse;
      return data.response.trim();
    } catch (error) {
      repository.saveModelLog({
        id: `model-log-${Date.now()}`,
        at: new Date().toISOString(),
        stage: stage ?? "diary",
        model: config.ollamaModel,
        system,
        prompt,
        rawResponse: null,
        parsed: null,
        fallbackUsed: false,
        error: error instanceof Error ? error.message : String(error)
      });
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  async generateJson<T>(options: GenerateOptions, fallback: () => T): Promise<T> {
    try {
      const content = await this.generate({ ...options, json: true });
      const parsed = this.parseJsonPayload(content) as T;
      repository.saveModelLog({
        id: `model-log-${Date.now()}`,
        at: new Date().toISOString(),
        stage: options.stage ?? "diary",
        model: config.ollamaModel,
        system: options.system,
        prompt: options.prompt,
        rawResponse: content,
        parsed,
        fallbackUsed: false,
        error: null
      });
      return parsed;
    } catch (error) {
      if (!config.allowMockFallback) {
        throw error;
      }
      const fallbackValue = fallback();
      repository.saveModelLog({
        id: `model-log-${Date.now()}`,
        at: new Date().toISOString(),
        stage: options.stage ?? "diary",
        model: config.ollamaModel,
        system: options.system,
        prompt: options.prompt,
        rawResponse: null,
        parsed: fallbackValue,
        fallbackUsed: true,
        error: error instanceof Error ? error.message : String(error)
      });
      return fallbackValue;
    }
  }

  async generateText(options: GenerateOptions, fallback: () => string): Promise<string> {
    try {
      return await this.generate(options);
    } catch (error) {
      if (!config.allowMockFallback) {
        throw error;
      }
      return fallback();
    }
  }

  async getModelStatus(): Promise<ModelStatus> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Math.min(config.timeoutMs, 10_000));

    try {
      const response = await fetch(`${config.ollamaBaseUrl}/api/tags`, {
        method: "GET",
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`Ollama tags request failed: ${response.status} ${response.statusText}`);
      }

      const data = (await response.json()) as OllamaTagsResponse;
      const models = data.models ?? [];
      const installed = models.some((item) => item.name === config.ollamaModel || item.model === config.ollamaModel);

      return {
        provider: config.provider,
        model: config.ollamaModel,
        endpoint: config.ollamaBaseUrl,
        reachable: true,
        installed,
        respondedAt: new Date().toISOString(),
        error: installed ? null : `本地 Ollama 可连接，但没有找到模型 ${config.ollamaModel}`
      };
    } catch (error) {
      return {
        provider: config.provider,
        model: config.ollamaModel,
        endpoint: config.ollamaBaseUrl,
        reachable: false,
        installed: false,
        respondedAt: null,
        error: error instanceof Error ? error.message : String(error)
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

export const localModelClient = new LocalModelClient();
