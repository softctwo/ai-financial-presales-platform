import { AIProvider, AIProviderType } from "./types";
import { DeepSeekProvider } from "./deepseek";

// AI Provider 工厂类
export class AIProviderFactory {
  private static providers: Map<AIProviderType, AIProvider> = new Map();

  static getProvider(type: AIProviderType = "deepseek"): AIProvider {
    // 如果已经创建过，直接返回
    if (this.providers.has(type)) {
      return this.providers.get(type)!;
    }

    // 根据类型创建对应的 Provider
    let provider: AIProvider;

    switch (type) {
      case "deepseek":
        const deepseekKey = process.env.DEEPSEEK_API_KEY;
        if (!deepseekKey) {
          throw new Error("DEEPSEEK_API_KEY environment variable is not set");
        }
        provider = new DeepSeekProvider(deepseekKey);
        break;

      case "openai":
        // TODO: 实现 OpenAI Provider
        throw new Error("OpenAI provider not implemented yet");

      case "anthropic":
        // TODO: 实现 Anthropic Provider
        throw new Error("Anthropic provider not implemented yet");

      case "gemini":
        // TODO: 实现 Gemini Provider
        throw new Error("Gemini provider not implemented yet");

      case "zhipu":
        // TODO: 实现智谱 Provider
        throw new Error("Zhipu provider not implemented yet");

      case "kimi":
        // TODO: 实现 KIMI Provider
        throw new Error("KIMI provider not implemented yet");

      case "minimax":
        // TODO: 实现 MiniMax Provider
        throw new Error("MiniMax provider not implemented yet");

      default:
        throw new Error(`Unsupported AI provider type: ${type}`);
    }

    // 缓存 Provider 实例
    this.providers.set(type, provider);
    return provider;
  }

  // 切换默认 Provider
  static setDefaultProvider(type: AIProviderType): void {
    this.getProvider(type); // 确保 Provider 已创建
  }

  // 清除缓存的 Provider（用于测试或重置）
  static clearProviders(): void {
    this.providers.clear();
  }
}

// 导出便捷函数
export function getAIProvider(type?: AIProviderType): AIProvider {
  return AIProviderFactory.getProvider(type);
}
