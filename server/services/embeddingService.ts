export interface EmbeddingResult {
  embedding: number[];
  tokenCount: number;
}

export class EmbeddingService {
  private apiKey: string;
  private apiEndpoint: string;
  private model: string;

  constructor() {
    this.apiKey = process.env.DEEPSEEK_API_KEY || "";
    this.apiEndpoint = "https://api.deepseek.com/v1/embeddings";
    this.model = "deepseek-embedding";
    
    if (!this.apiKey) {
      console.warn("警告: DEEPSEEK_API_KEY未配置，embedding功能将不可用");
    }
  }

  async generateEmbedding(text: string): Promise<EmbeddingResult> {
    if (!this.apiKey) {
      throw new Error("DEEPSEEK_API_KEY未配置");
    }

    try {
      const response = await fetch(this.apiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          input: text,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`DeepSeek API请求失败: ${response.status} ${error}`);
      }

      const data = await response.json();
      
      if (!data.data || !data.data[0] || !data.data[0].embedding) {
        throw new Error("API返回格式无效");
      }

      return {
        embedding: data.data[0].embedding,
        tokenCount: data.usage?.total_tokens || this.estimateTokenCount(text),
      };
    } catch (error) {
      throw new Error(
        `生成embedding失败: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  async generateEmbeddings(texts: string[]): Promise<EmbeddingResult[]> {
    if (!this.apiKey) {
      throw new Error("DEEPSEEK_API_KEY未配置");
    }

    const results: EmbeddingResult[] = [];
    
    for (const text of texts) {
      const result = await this.generateEmbedding(text);
      results.push(result);
      
      await this.delay(100);
    }

    return results;
  }

  private estimateTokenCount(text: string): number {
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = text.split(/\s+/).filter(w => /^[a-zA-Z0-9]+$/.test(w)).length;
    
    return Math.ceil(chineseChars * 1.5 + englishWords);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
