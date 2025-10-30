import { getAIProvider } from "../ai/factory";
import { AIMessage } from "../ai/types";
import { BusinessAnalysisOutput } from "./businessAnalyst";
import { SolutionDesignOutput } from "./solutionDesigner";
import { CostEstimationOutput } from "./costEstimator";

export interface DocumentGenerationInput {
  projectName: string;
  clientName: string;
  businessAnalysis: BusinessAnalysisOutput;
  solutionDesign: SolutionDesignOutput;
  costEstimation: CostEstimationOutput;
  documentType: "proposal" | "technical_spec" | "project_plan" | "all";
}

export interface DocumentGenerationOutput {
  documents: {
    type: string;
    title: string;
    content: string;
    sections: {
      title: string;
      content: string;
    }[];
  }[];
  summary: string;
}

export class DocumentGeneratorAgent {
  private aiProvider = getAIProvider("deepseek");

  private buildSystemPrompt(docType: string): string {
    return `你是一位专业的商务文档撰写专家，专注于IT咨询项目的投标和方案文档。你的专长包括：

1. 撰写专业的投标文件
2. 编写清晰的技术方案书
3. 制定详细的项目计划书
4. 使用专业的商务语言

你需要生成：${docType}

文档要求：
- 结构清晰，逻辑严谨
- 专业规范，符合行业标准
- 重点突出，说服力强
- 格式统一，易于阅读

请以JSON格式输出文档内容，包含以下字段：
- documents: 文档列表，每个文档包含 type, title, content, sections
- summary: 文档概述`;
  }

  private buildUserPrompt(input: DocumentGenerationInput): string {
    const docTypeMap = {
      "proposal": "投标文件",
      "technical_spec": "技术方案书",
      "project_plan": "项目计划书",
      "all": "所有文档（投标文件、技术方案书、项目计划书）"
    };

    return `请基于以下项目信息，生成${docTypeMap[input.documentType]}：

项目名称：${input.projectName}
客户名称：${input.clientName}

业务分析：
${JSON.stringify(input.businessAnalysis, null, 2)}

技术方案：
${JSON.stringify(input.solutionDesign, null, 2)}

成本估算：
${JSON.stringify(input.costEstimation, null, 2)}

请生成专业的商务文档，包含必要的章节和内容。`;
  }

  async generate(input: DocumentGenerationInput, onProgress?: (progress: number, message: string) => void): Promise<DocumentGenerationOutput> {
    try {
      if (onProgress) {
        onProgress(10, "正在准备文档生成任务...");
      }

      const docType = this.getDocumentTypeLabel(input.documentType);
      const messages: AIMessage[] = [
        { role: "system", content: this.buildSystemPrompt(docType) },
        { role: "user", content: this.buildUserPrompt(input) }
      ];

      if (onProgress) {
        onProgress(30, `正在生成${docType}...`);
      }

      const response = await this.aiProvider.chat(messages, {
        temperature: 0.7,
        maxTokens: 6000
      });

      if (onProgress) {
        onProgress(70, "正在格式化文档内容...");
      }

      let docResult: DocumentGenerationOutput;
      try {
        const jsonMatch = response.content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          docResult = JSON.parse(jsonMatch[0]);
        } else {
          docResult = this.parseNonJsonResponse(response.content, input.documentType);
        }
      } catch (parseError) {
        console.error("Failed to parse JSON response:", parseError);
        docResult = this.parseNonJsonResponse(response.content, input.documentType);
      }

      if (onProgress) {
        onProgress(100, "文档生成完成");
      }

      return docResult;
    } catch (error) {
      console.error("Document generation failed:", error);
      throw new Error(`文档生成失败: ${error instanceof Error ? error.message : "未知错误"}`);
    }
  }

  private getDocumentTypeLabel(type: string): string {
    const labels = {
      "proposal": "投标文件",
      "technical_spec": "技术方案书",
      "project_plan": "项目计划书",
      "all": "全套项目文档"
    };
    return labels[type as keyof typeof labels] || "项目文档";
  }

  private parseNonJsonResponse(content: string, docType: string): DocumentGenerationOutput {
    return {
      documents: [
        {
          type: docType,
          title: `${this.getDocumentTypeLabel(docType)}`,
          content: content,
          sections: [
            {
              title: "概述",
              content: content.substring(0, 500)
            }
          ]
        }
      ],
      summary: "文档已生成，请查看详细内容"
    };
  }
}
