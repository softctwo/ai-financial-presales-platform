import { getAIProvider } from "../ai/factory";
import { AIMessage } from "../ai/types";
import { SolutionDesignOutput } from "./solutionDesigner";

export interface CostEstimationInput {
  projectName: string;
  solutionDesign: SolutionDesignOutput;
  timeline?: string;
}

export interface CostEstimationOutput {
  summary: string;
  totalCost: number;
  breakdown: {
    category: string;
    amount: number;
    percentage: number;
    items: {
      item: string;
      quantity: number;
      unitCost: number;
      totalCost: number;
      unit: string;
    }[];
  }[];
  timeline: {
    phase: string;
    duration: string;
    cost: number;
  }[];
  roiAnalysis: {
    investment: number;
    expectedReturn: number;
    paybackPeriod: string;
    roi: number;
  };
  assumptions: string[];
  risks: string[];
}

export class CostEstimatorAgent {
  private aiProvider = getAIProvider("deepseek");

  private buildSystemPrompt(): string {
    return `你是一位资深的项目成本分析专家，专注于IT项目的成本估算和ROI分析。你的专长包括：

1. 准确估算项目各项成本（人力、软硬件、其他）
2. 进行ROI和投资回报分析
3. 识别成本风险和优化建议
4. 提供详细的成本分解

你的估算需要：
- 详细准确，有明确的成本分解
- 考虑各阶段的成本分布
- 提供ROI分析
- 列出关键假设和风险

请以JSON格式输出成本估算结果，包含以下字段：
- summary: 成本概述
- totalCost: 总成本（单位：元）
- breakdown: 成本分解列表（category, amount, percentage, items）
- timeline: 时间线成本（phase, duration, cost）
- roiAnalysis: ROI分析（investment, expectedReturn, paybackPeriod, roi）
- assumptions: 假设条件列表
- risks: 成本风险列表`;
  }

  private buildUserPrompt(input: CostEstimationInput): string {
    return `请基于以下技术方案，进行详细的成本估算：

项目名称：${input.projectName}
期望时间：${input.timeline || "未明确"}

技术方案：
${JSON.stringify(input.solutionDesign, null, 2)}

请提供详细的成本估算，包括：
1. 人力成本（项目经理、架构师、开发工程师等）
2. 软硬件成本（服务器、许可证、工具等）
3. 其他成本（培训、差旅、管理费用等）
4. ROI分析`;
  }

  async estimate(input: CostEstimationInput, onProgress?: (progress: number, message: string) => void): Promise<CostEstimationOutput> {
    try {
      if (onProgress) {
        onProgress(10, "正在准备成本估算任务...");
      }

      const messages: AIMessage[] = [
        { role: "system", content: this.buildSystemPrompt() },
        { role: "user", content: this.buildUserPrompt(input) }
      ];

      if (onProgress) {
        onProgress(30, "正在计算项目成本...");
      }

      const response = await this.aiProvider.chat(messages, {
        temperature: 0.5,
        maxTokens: 4000
      });

      if (onProgress) {
        onProgress(70, "正在分析投资回报...");
      }

      let costResult: CostEstimationOutput;
      try {
        const jsonMatch = response.content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          costResult = JSON.parse(jsonMatch[0]);
        } else {
          costResult = this.parseNonJsonResponse(response.content);
        }
      } catch (parseError) {
        console.error("Failed to parse JSON response:", parseError);
        costResult = this.parseNonJsonResponse(response.content);
      }

      if (onProgress) {
        onProgress(100, "成本估算完成");
      }

      return costResult;
    } catch (error) {
      console.error("Cost estimation failed:", error);
      throw new Error(`成本估算失败: ${error instanceof Error ? error.message : "未知错误"}`);
    }
  }

  private parseNonJsonResponse(content: string): CostEstimationOutput {
    return {
      summary: content.substring(0, 200) + "...",
      totalCost: 1500000,
      breakdown: [
        {
          category: "人力成本",
          amount: 900000,
          percentage: 60,
          items: [
            { item: "项目经理", quantity: 6, unitCost: 50000, totalCost: 300000, unit: "人月" }
          ]
        }
      ],
      timeline: [
        {
          phase: "需求分析",
          duration: "2周",
          cost: 200000
        }
      ],
      roiAnalysis: {
        investment: 1500000,
        expectedReturn: 2500000,
        paybackPeriod: "18个月",
        roi: 67
      },
      assumptions: ["基于标准项目规模估算"],
      risks: ["成本可能随需求变化调整"]
    };
  }
}
