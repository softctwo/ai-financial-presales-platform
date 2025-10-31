import type { IStorage } from '../storage';
import { EmbeddingService } from './embeddingService';
import type { KnowledgeChunk } from '@shared/schema';

export interface RagQueryResult {
  queryId: number;
  answer: string;
  retrievedChunks: Array<{
    chunkId: number;
    documentId: number;
    content: string;
    similarity: number;
    metadata?: any;
  }>;
  topK: number;
  similarityThreshold: number;
  reranked: boolean;
}

export class RagQueryService {
  private embeddingService: EmbeddingService;

  constructor() {
    this.embeddingService = new EmbeddingService();
  }

  /**
   * 执行RAG查询
   * @param storage 存储接口
   * @param queryText 查询文本
   * @param topK 返回top-K个结果
   * @param similarityThreshold 相似度阈值
   * @param rerank 是否重排序
   * @param userId 用户ID
   */
  async query(
    storage: IStorage,
    queryText: string,
    options: {
      topK?: number;
      similarityThreshold?: number;
      rerank?: boolean;
      userId?: string;
      sessionId?: string;
    } = {}
  ): Promise<RagQueryResult> {
    const {
      topK = 5,
      similarityThreshold = 0.3,
      rerank = true,
      userId,
      sessionId
    } = options;

    // 1. 生成查询embedding
    const embeddingResult = await this.embeddingService.generateEmbedding(queryText);
    const queryEmbedding = embeddingResult.embedding;

    // 2. 向量相似度搜索
    let chunks = await storage.searchKnowledgeChunks(
      queryEmbedding,
      topK * 2, // 获取更多候选，用于重排序
      similarityThreshold
    );

    // 3. 可选的重排序（基于关键词匹配）
    if (rerank && chunks.length > 0) {
      chunks = this.rerankChunks(queryText, chunks);
    }

    // 取top-K个结果
    chunks = chunks.slice(0, topK);

    // 4. 生成答案
    const answer = await this.generateAnswer(queryText, chunks);

    // 5. 保存查询记录
    const query = await storage.createRagQuery({
      queryText,
      queryEmbedding,
      retrievedChunks: chunks.map(c => c.id),
      generatedAnswer: answer,
      topKResults: topK,
      similarityThreshold,
      reranked: rerank,
      userId,
      sessionId
    });

    // 6. 返回结果
    return {
      queryId: query.id,
      answer,
      retrievedChunks: chunks.map(chunk => ({
        chunkId: chunk.id,
        documentId: chunk.documentId,
        content: chunk.chunkText,
        similarity: chunk.similarity,
        metadata: chunk.metadata
      })),
      topK,
      similarityThreshold,
      reranked: rerank
    };
  }

  /**
   * 基于关键词匹配的重排序
   * 结合向量相似度和关键词匹配度进行综合排序
   */
  private rerankChunks(
    queryText: string,
    chunks: Array<KnowledgeChunk & { similarity: number }>
  ): Array<KnowledgeChunk & { similarity: number }> {
    // 提取查询关键词（简单分词）
    const keywords = this.extractKeywords(queryText);

    // 计算每个chunk的综合得分
    const scoredChunks = chunks.map(chunk => {
      const vectorScore = chunk.similarity;
      const keywordScore = this.calculateKeywordScore(chunk.chunkText, keywords);
      
      // 综合得分：70%向量相似度 + 30%关键词匹配度
      const finalScore = vectorScore * 0.7 + keywordScore * 0.3;

      return {
        ...chunk,
        similarity: finalScore
      };
    });

    // 按综合得分排序
    return scoredChunks.sort((a, b) => b.similarity - a.similarity);
  }

  /**
   * 提取关键词（简单版本，支持中英文）
   */
  private extractKeywords(text: string): string[] {
    // 移除标点符号，分割为词
    const words = text
      .toLowerCase()
      .replace(/[^\u4e00-\u9fa5a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 1); // 过滤单字符

    // 去重
    return Array.from(new Set(words));
  }

  /**
   * 计算关键词匹配得分
   */
  private calculateKeywordScore(chunkText: string, keywords: string[]): number {
    if (keywords.length === 0) return 0;

    const contentLower = chunkText.toLowerCase();
    let matchCount = 0;

    for (const keyword of keywords) {
      if (contentLower.includes(keyword)) {
        matchCount++;
      }
    }

    return matchCount / keywords.length;
  }

  /**
   * 基于检索到的chunks生成答案
   * 使用DeepSeek API生成自然语言答案
   */
  private async generateAnswer(
    queryText: string,
    chunks: Array<KnowledgeChunk & { similarity: number }>
  ): Promise<string> {
    if (chunks.length === 0) {
      return '抱歉，我在知识库中没有找到相关信息。请尝试用不同的方式提问，或者添加更多相关文档到知识库中。';
    }

    // 构建上下文
    const context = chunks.map((chunk, idx) => 
      `[文档片段${idx + 1}] (相似度: ${(chunk.similarity * 100).toFixed(1)}%)\n${chunk.chunkText}`
    ).join('\n\n');

    // 调用DeepSeek API生成答案
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      console.error('DEEPSEEK_API_KEY未配置');
      return this.fallbackAnswer(chunks);
    }

    try {
      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            {
              role: 'system',
              content: `你是一个专业的金融监管报送咨询助手。根据提供的知识库文档片段，准确、专业地回答用户的问题。

规则：
1. 仅基于提供的文档片段回答问题
2. 如果文档片段中没有相关信息，明确说明
3. 引用具体的文档片段编号支持你的答案
4. 保持专业、准确、简洁的表达
5. 使用中文回答`
            },
            {
              role: 'user',
              content: `知识库相关文档片段：

${context}

用户问题：${queryText}

请基于上述文档片段回答用户问题。`
            }
          ],
          temperature: 0.3,
          max_tokens: 2000
        })
      });

      if (!response.ok) {
        console.error('DeepSeek API调用失败:', response.status, await response.text());
        return this.fallbackAnswer(chunks);
      }

      const data = await response.json();
      return data.choices[0].message.content.trim();
    } catch (error) {
      console.error('生成答案时出错:', error);
      return this.fallbackAnswer(chunks);
    }
  }

  /**
   * 降级答案：当API调用失败时，返回最相关的文档片段
   */
  private fallbackAnswer(chunks: Array<KnowledgeChunk & { similarity: number }>): string {
    const topChunk = chunks[0];
    return `根据知识库中的相关内容（相似度：${(topChunk.similarity * 100).toFixed(1)}%）：\n\n${topChunk.chunkText}\n\n[注：此为直接引用，建议补充完善知识库以获得更精准的答案]`;
  }
}
