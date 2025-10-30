import { AIProvider, AIProviderType } from "./types";
import { DeepSeekProvider } from "./deepseek";
import { OpenAICompatibleProvider } from "./openai-compatible";

// AI模型配置映射
const AI_MODEL_CONFIGS = {
  "gemini": {
    name: "Gemini",
    envKey: "GEMINI_API_KEY",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    defaultModel: "gemini-2.5-pro"
  },
  "kimi": {
    name: "Kimi",
    envKey: "KIMI_API_KEY",
    baseUrl: "https://api.moonshot.cn/v1",
    defaultModel: "moonshot-v1-k2"
  },
  "glm": {
    name: "GLM",
    envKey: "GLM_API_KEY",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    defaultModel: "glm-4-6"
  },
  "minimax-cn": {
    name: "Minimax CN",
    envKey: "MINIMAX_CN_API_KEY",
    baseUrl: "https://api.minimax.chat/v1",
    defaultModel: "abab6.5-chat"
  },
  "minimax-intl": {
    name: "Minimax Intl",
    envKey: "MINIMAX_INTL_API_KEY",
    baseUrl: "https://api.minimaxi.chat/v1",
    defaultModel: "abab6.5-chat"
  },
  "kat-coder": {
    name: "Kat Coder",
    envKey: "KAT_CODER_API_KEY",
    baseUrl: "https://api.katcoder.ai/v1",
    defaultModel: "kat-coder-latest"
  },
  "longcat": {
    name: "LongCat",
    envKey: "LONGCAT_API_KEY",
    baseUrl: "https://api.longcat.ai/v1",
    defaultModel: "longcat-latest"
  },
  "openrouter": {
    name: "OpenRouter",
    envKey: "OPENROUTER_API_KEY",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "anthropic/claude-3.5-sonnet"
  },
  "openai": {
    name: "OpenAI",
    envKey: "OPENAI_API_KEY",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4"
  },
  "anthropic": {
    name: "Anthropic",
    envKey: "ANTHROPIC_API_KEY",
    baseUrl: "https://api.anthropic.com/v1",
    defaultModel: "claude-3-5-sonnet-20241022"
  }
} as const;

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

      case "gemini":
      case "kimi":
      case "glm":
      case "minimax-cn":
      case "minimax-intl":
      case "kat-coder":
      case "longcat":
      case "openrouter":
      case "openai":
      case "anthropic": {
        const config = AI_MODEL_CONFIGS[type];
        const apiKey = process.env[config.envKey];
        if (!apiKey) {
          throw new Error(`${config.envKey} environment variable is not set`);
        }
        provider = new OpenAICompatibleProvider(
          config.name,
          apiKey,
          config.baseUrl,
          config.defaultModel
        );
        break;
      }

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

  // 获取所有支持的provider配置信息
  static getAllProviderConfigs() {
    return {
      deepseek: {
        name: "DeepSeek",
        envKey: "DEEPSEEK_API_KEY",
        baseUrl: "https://api.deepseek.com/v1",
        defaultModel: "deepseek-chat"
      },
      ...AI_MODEL_CONFIGS
    };
  }
}

// 导出便捷函数
export function getAIProvider(type?: AIProviderType): AIProvider {
  return AIProviderFactory.getProvider(type);
}
