import { getAIProvider } from "../ai/factory";
import { AIMessage } from "../ai/types";
import { BusinessAnalysisOutput } from "./businessAnalyst";

export interface SolutionDesignInput {
  projectName: string;
  businessAnalysis: BusinessAnalysisOutput;
  clientRequirements: string;
  budget?: string;
  timeline?: string;
}

export interface SolutionDesignOutput {
  summary: string;
  architecture: {
    overview: string;
    components: {
      name: string;
      description: string;
      technologies: string[];
    }[];
    dataFlow: string;
  };
  technicalApproach: {
    title: string;
    description: string;
    benefits: string[];
  }[];
  implementation: {
    phase: string;
    duration: string;
    tasks: string[];
    deliverables: string[];
  }[];
  technologies: string[];
  risks: {
    risk: string;
    mitigation: string;
  }[];
  successCriteria: string[];
}

export class SolutionDesignerAgent {
  private aiProvider = getAIProvider("deepseek");

  private buildSystemPrompt(): string {
    return `你是一位资深的技术架构师和解决方案专家，专注于金融监管报送系统的设计。你的专长包括：

1. 设计高可用、高性能的监管报送系统架构
2. 选择合适的技术栈和实现方案
3. 制定详细的实施计划
4. 识别技术风险并提供缓解措施

你的方案需要：
- 技术架构清晰合理
- 充分考虑业务需求和合规要求
- 包含详细的实施步骤
- 提供可行的风险应对策略

请以JSON格式输出设计方案，包含以下字段：
- summary: 方案概述
- architecture: 技术架构（overview, components, dataFlow）
- technicalApproach: 技术方法列表（title, description, benefits）
- implementation: 实施阶段列表（phase, duration, tasks, deliverables）
- technologies: 推荐技术栈列表
- risks: 技术风险列表（risk, mitigation）
- successCriteria: 成功标准列表`;
  }

  private buildUserPrompt(input: SolutionDesignInput): string {
    return `请基于以下业务分析结果，设计一套完整的技术解决方案：

项目名称：${input.projectName}
预算范围：${input.budget || "未明确"}
期望时间：${input.timeline || "未明确"}

业务分析结果：
${JSON.stringify(input.businessAnalysis, null, 2)}

客户需求：
${input.clientRequirements}

请设计一套完整的技术解决方案，包括架构设计、技术选型、实施计划等。`;
  }

  async design(input: SolutionDesignInput, onProgress?: (progress: number, message: string) => void): Promise<SolutionDesignOutput> {
    try {
      if (onProgress) {
        onProgress(10, "正在准备方案设计任务...");
      }

      const messages: AIMessage[] = [
        { role: "system", content: this.buildSystemPrompt() },
        { role: "user", content: this.buildUserPrompt(input) }
      ];

      if (onProgress) {
        onProgress(30, "正在设计技术架构...");
      }

      const response = await this.aiProvider.chat(messages, {
        temperature: 0.6,
        maxTokens: 5000
      });

      if (onProgress) {
        onProgress(70, "正在生成实施计划...");
      }

      let designResult: SolutionDesignOutput;
      try {
        const jsonMatch = response.content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          designResult = JSON.parse(jsonMatch[0]);
        } else {
          designResult = this.parseNonJsonResponse(response.content);
        }
      } catch (parseError) {
        console.error("Failed to parse JSON response:", parseError);
        designResult = this.parseNonJsonResponse(response.content);
      }

      if (onProgress) {
        onProgress(100, "方案设计完成");
      }

      return designResult;
    } catch (error) {
      console.error("Solution design failed:", error);
      throw new Error(`方案设计失败: ${error instanceof Error ? error.message : "未知错误"}`);
    }
  }

  private parseNonJsonResponse(content: string): SolutionDesignOutput {
    return {
      summary: content.substring(0, 300) + "...",
      architecture: {
        overview: "系统架构待完善",
        components: [
          {
            name: "核心组件",
            description: "主要功能模块",
            technologies: ["待确定"]
          }
        ],
        dataFlow: "数据流程待设计"
      },
      technicalApproach: [
        {
          title: "技术方案",
          description: "基础技术实现",
          benefits: ["提高效率"]
        }
      ],
      implementation: [
        {
          phase: "第一阶段",
          duration: "待评估",
          tasks: ["需求确认"],
          deliverables: ["方案文档"]
        }
      ],
      technologies: ["待确定"],
      risks: [
        {
          risk: "技术风险待评估",
          mitigation: "制定详细的风险应对计划"
        }
      ],
      successCriteria: ["满足客户需求"]
    };
  }
}
