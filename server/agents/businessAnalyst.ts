import { getAIProvider } from "../ai/factory";
import { AIMessage } from "../ai/types";

export interface BusinessAnalysisInput {
  clientName: string;
  industry: string;
  regulatoryType: string;
  description: string;
  tags?: string[];
  budget?: string;
  timeline?: string;
}

export interface BusinessAnalysisOutput {
  summary: string;
  requirements: {
    functional: string[];
    nonFunctional: string[];
  };
  complianceRisks: {
    risk: string;
    severity: "high" | "medium" | "low";
    mitigation: string;
  }[];
  businessScenarios: {
    title: string;
    description: string;
    priority: "high" | "medium" | "low";
  }[];
  recommendations: string[];
  estimatedComplexity: "low" | "medium" | "high" | "very_high";
}

export class BusinessAnalystAgent {
  private aiProvider = getAIProvider("deepseek");

  private buildSystemPrompt(): string {
    return `你是一位资深的金融监管报送咨询专家，具有15年以上的从业经验。你的专长包括：

1. 深入理解各类金融监管要求（银保监会、央行、证监会等）
2. 识别业务场景中的合规风险点
3. 将客户需求转化为结构化的技术需求
4. 提供专业的咨询建议

你的分析需要：
- 全面而深入
- 突出关键风险点
- 提供可执行的建议
- 使用专业但易懂的语言

请以JSON格式输出分析结果，包含以下字段：
- summary: 需求概述（简洁明了）
- requirements: 功能性和非功能性需求
  - functional: 功能性需求列表
  - nonFunctional: 非功能性需求列表
- complianceRisks: 合规风险列表，每项包含risk、severity、mitigation
- businessScenarios: 业务场景列表，每项包含title、description、priority
- recommendations: 专业建议列表
- estimatedComplexity: 项目复杂度评估（low/medium/high/very_high）`;
  }

  private buildUserPrompt(input: BusinessAnalysisInput): string {
    return `请分析以下客户的监管报送咨询需求：

客户名称：${input.clientName}
行业类型：${input.industry}
监管类型：${input.regulatoryType}
预算范围：${input.budget || "未明确"}
期望时间：${input.timeline || "未明确"}

需求描述：
${input.description}

${input.tags && input.tags.length > 0 ? `相关标签：${input.tags.join(", ")}` : ""}

请进行全面的业务分析，识别关键合规风险点，并提供专业建议。`;
  }

  async analyze(input: BusinessAnalysisInput, onProgress?: (progress: number, message: string) => void): Promise<BusinessAnalysisOutput> {
    try {
      if (onProgress) {
        onProgress(10, "正在准备分析任务...");
      }

      const messages: AIMessage[] = [
        { role: "system", content: this.buildSystemPrompt() },
        { role: "user", content: this.buildUserPrompt(input) }
      ];

      if (onProgress) {
        onProgress(30, "正在调用 AI 模型进行深度分析...");
      }

      const response = await this.aiProvider.chat(messages, {
        temperature: 0.7,
        maxTokens: 4000
      });

      if (onProgress) {
        onProgress(70, "正在解析分析结果...");
      }

      // 解析 JSON 响应
      let analysisResult: BusinessAnalysisOutput;
      try {
        // 尝试从响应中提取 JSON
        const jsonMatch = response.content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          analysisResult = JSON.parse(jsonMatch[0]);
        } else {
          // 如果没有找到JSON，使用默认结构
          analysisResult = this.parseNonJsonResponse(response.content);
        }
      } catch (parseError) {
        console.error("Failed to parse JSON response:", parseError);
        analysisResult = this.parseNonJsonResponse(response.content);
      }

      if (onProgress) {
        onProgress(100, "分析完成");
      }

      return analysisResult;
    } catch (error) {
      console.error("Business analysis failed:", error);
      throw new Error(`业务分析失败: ${error instanceof Error ? error.message : "未知错误"}`);
    }
  }

  private parseNonJsonResponse(content: string): BusinessAnalysisOutput {
    // 如果 AI 返回的不是标准 JSON，使用简单的结构化解析
    return {
      summary: content.substring(0, 300) + "...",
      requirements: {
        functional: ["需求分析中"],
        nonFunctional: ["性能要求待确定"]
      },
      complianceRisks: [
        {
          risk: "需要进一步深入分析",
          severity: "medium",
          mitigation: "建议与监管部门确认具体要求"
        }
      ],
      businessScenarios: [
        {
          title: "主要业务场景",
          description: "基于客户需求的核心场景",
          priority: "high"
        }
      ],
      recommendations: ["建议进行详细的需求调研"],
      estimatedComplexity: "medium"
    };
  }
}
