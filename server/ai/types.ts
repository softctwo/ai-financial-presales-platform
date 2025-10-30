// AI Provider 抽象接口

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AICompletionOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}

export interface AICompletionResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

// AI Provider 抽象类
export abstract class AIProvider {
  abstract name: string;
  
  abstract chat(
    messages: AIMessage[],
    options?: AICompletionOptions
  ): Promise<AICompletionResponse>;

  abstract chatStream(
    messages: AIMessage[],
    options?: AICompletionOptions
  ): AsyncGenerator<string, void, unknown>;
}

// 支持的 AI 模型提供商
export type AIProviderType = 
  | "deepseek"
  | "openai"
  | "anthropic"
  | "gemini"
  | "kimi"
  | "glm"
  | "minimax-cn"
  | "minimax-intl"
  | "kat-coder"
  | "longcat"
  | "openrouter";
