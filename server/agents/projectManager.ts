import { getAIProvider } from "../ai/factory";
import { AIMessage } from "../ai/types";
import { BusinessAnalysisOutput } from "./businessAnalyst";
import { SolutionDesignOutput } from "./solutionDesigner";
import { CostEstimationOutput } from "./costEstimator";

export interface ProjectManagementInput {
  projectName: string;
  businessAnalysis: BusinessAnalysisOutput;
  solutionDesign: SolutionDesignOutput;
  costEstimation: CostEstimationOutput;
  timeline?: string;
  teamSize?: number;
}

export interface ProjectManagementOutput {
  summary: string;
  projectPlan: {
    overview: string;
    objectives: string[];
    scope: string;
    assumptions: string[];
  };
  milestones: {
    name: string;
    description: string;
    duration: string;
    deliverables: string[];
    dependencies: string[];
    successCriteria: string[];
  }[];
  resourceAllocation: {
    role: string;
    count: number;
    responsibilities: string[];
    skillsRequired: string[];
  }[];
  riskManagement: {
    risk: string;
    probability: "high" | "medium" | "low";
    impact: "high" | "medium" | "low";
    mitigation: string;
    contingency: string;
  }[];
  qualityAssurance: {
    activity: string;
    frequency: string;
    responsibleRole: string;
  }[];
  communicationPlan: {
    stakeholder: string;
    frequency: string;
    method: string;
    content: string[];
  }[];
  timeline: {
    phase: string;
    startWeek: number;
    duration: string;
    milestones: string[];
  }[];
}

export class ProjectManagerAgent {
  private aiProvider = getAIProvider("deepseek");

  private buildSystemPrompt(): string {
    return `你是一位经验丰富的项目管理专家（PMP认证），专注于金融监管报送系统的项目管理。你的专长包括：

1. 制定详细的项目计划和里程碑
2. 合理分配团队资源和角色
3. 识别项目风险并制定应对策略
4. 建立质量保证和沟通机制

你的项目计划需要：
- 目标明确、可衡量
- 里程碑合理、可追踪
- 资源分配科学、高效
- 风险管理全面、务实
- 质量和沟通机制完善

请以JSON格式输出项目管理方案，包含以下字段：
- summary: 项目管理概述
- projectPlan: 项目计划（overview, objectives, scope, assumptions）
- milestones: 里程碑列表（name, description, duration, deliverables, dependencies, successCriteria）
- resourceAllocation: 资源分配列表（role, count, responsibilities, skillsRequired）
- riskManagement: 风险管理列表（risk, probability, impact, mitigation, contingency）
- qualityAssurance: 质量保证活动列表（activity, frequency, responsibleRole）
- communicationPlan: 沟通计划列表（stakeholder, frequency, method, content）
- timeline: 时间线列表（phase, startWeek, duration, milestones）`;
  }

  private buildUserPrompt(input: ProjectManagementInput): string {
    return `请基于以下信息，制定一套完整的项目管理方案：

项目名称：${input.projectName}
期望时间：${input.timeline || "未明确"}
团队规模：${input.teamSize ? `${input.teamSize}人` : "未明确"}

业务分析结果：
${JSON.stringify(input.businessAnalysis.summary, null, 2)}
项目复杂度：${input.businessAnalysis.estimatedComplexity}

技术方案概述：
${input.solutionDesign.summary}
实施阶段：${input.solutionDesign.implementation.length}个阶段

成本估算：
总成本：${input.costEstimation.totalCost}元
投资回报率：${input.costEstimation.roiAnalysis.roi}%

请制定详细的项目计划，包括里程碑、资源分配、风险管理、质量保证和沟通计划。`;
  }

  async plan(input: ProjectManagementInput, onProgress?: (progress: number, message: string) => void): Promise<ProjectManagementOutput> {
    try {
      if (onProgress) {
        onProgress(10, "正在准备项目管理任务...");
      }

      const messages: AIMessage[] = [
        { role: "system", content: this.buildSystemPrompt() },
        { role: "user", content: this.buildUserPrompt(input) }
      ];

      if (onProgress) {
        onProgress(30, "正在制定项目计划和里程碑...");
      }

      const response = await this.aiProvider.chat(messages, {
        temperature: 0.5,
        maxTokens: 5000
      });

      if (onProgress) {
        onProgress(70, "正在解析项目管理方案...");
      }

      // 解析 JSON 响应
      let planResult: ProjectManagementOutput;
      try {
        // 尝试提取 JSON 内容
        const jsonMatch = response.content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          planResult = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error("无法从响应中提取 JSON");
        }
      } catch (parseError) {
        console.error("JSON 解析失败，使用默认结构", parseError);
        planResult = this.buildFallbackPlan(input);
      }

      if (onProgress) {
        onProgress(100, "项目管理方案生成完成");
      }

      return planResult;
    } catch (error) {
      console.error("Project management planning error:", error);
      throw new Error(`项目管理规划失败: ${error instanceof Error ? error.message : "未知错误"}`);
    }
  }

  private buildFallbackPlan(input: ProjectManagementInput): ProjectManagementOutput {
    return {
      summary: `${input.projectName} 的项目管理方案`,
      projectPlan: {
        overview: "基于业务分析和技术方案制定的项目计划",
        objectives: [
          "按时交付高质量的监管报送系统",
          "确保系统满足所有合规要求",
          "控制项目成本在预算范围内"
        ],
        scope: "包括需求分析、系统设计、开发实施、测试部署和培训支持",
        assumptions: [
          "客户能够及时提供必要的业务信息",
          "技术团队资源能够按计划到位",
          "外部监管要求在项目期间不会发生重大变化"
        ]
      },
      milestones: [
        {
          name: "需求确认",
          description: "完成详细需求分析和确认",
          duration: "2周",
          deliverables: ["需求规格说明书", "原型设计"],
          dependencies: [],
          successCriteria: ["客户签字确认需求文档"]
        },
        {
          name: "系统设计",
          description: "完成系统架构和详细设计",
          duration: "3周",
          deliverables: ["系统架构文档", "数据库设计文档", "接口设计文档"],
          dependencies: ["需求确认"],
          successCriteria: ["技术评审通过"]
        },
        {
          name: "开发实施",
          description: "完成系统开发和单元测试",
          duration: "8周",
          deliverables: ["系统代码", "单元测试报告"],
          dependencies: ["系统设计"],
          successCriteria: ["代码审查通过", "单元测试覆盖率>80%"]
        },
        {
          name: "系统测试",
          description: "完成集成测试和用户验收测试",
          duration: "3周",
          deliverables: ["测试报告", "缺陷修复记录"],
          dependencies: ["开发实施"],
          successCriteria: ["无严重缺陷", "用户验收通过"]
        },
        {
          name: "上线部署",
          description: "完成系统部署和培训",
          duration: "2周",
          deliverables: ["部署文档", "用户手册", "培训材料"],
          dependencies: ["系统测试"],
          successCriteria: ["系统成功上线", "用户培训完成"]
        }
      ],
      resourceAllocation: [
        {
          role: "项目经理",
          count: 1,
          responsibilities: ["项目整体协调", "进度管理", "风险控制"],
          skillsRequired: ["PMP认证", "金融行业经验", "沟通能力"]
        },
        {
          role: "业务分析师",
          count: 2,
          responsibilities: ["需求分析", "业务建模", "用户沟通"],
          skillsRequired: ["监管报送业务经验", "需求分析能力"]
        },
        {
          role: "系统架构师",
          count: 1,
          responsibilities: ["架构设计", "技术选型", "技术评审"],
          skillsRequired: ["分布式系统设计", "金融系统经验"]
        },
        {
          role: "开发工程师",
          count: 4,
          responsibilities: ["编码实现", "单元测试", "代码审查"],
          skillsRequired: ["Java/Python开发", "数据库设计", "API开发"]
        },
        {
          role: "测试工程师",
          count: 2,
          responsibilities: ["测试计划", "测试执行", "缺陷跟踪"],
          skillsRequired: ["自动化测试", "性能测试", "安全测试"]
        }
      ],
      riskManagement: [
        {
          risk: "需求变更频繁",
          probability: "medium",
          impact: "high",
          mitigation: "建立正式的需求变更控制流程",
          contingency: "预留15%的缓冲时间应对变更"
        },
        {
          risk: "技术难点攻克延期",
          probability: "medium",
          impact: "high",
          mitigation: "提前进行技术预研和POC验证",
          contingency: "准备备选技术方案"
        },
        {
          risk: "关键人员流失",
          probability: "low",
          impact: "high",
          mitigation: "建立知识共享机制，避免单点依赖",
          contingency: "维护候选人才储备库"
        }
      ],
      qualityAssurance: [
        {
          activity: "代码审查",
          frequency: "每次提交",
          responsibleRole: "资深开发工程师"
        },
        {
          activity: "自动化测试",
          frequency: "每日构建",
          responsibleRole: "测试工程师"
        },
        {
          activity: "技术评审",
          frequency: "每个里程碑",
          responsibleRole: "系统架构师"
        }
      ],
      communicationPlan: [
        {
          stakeholder: "客户方",
          frequency: "每周",
          method: "周报邮件 + 双周会议",
          content: ["项目进展", "风险和问题", "下周计划"]
        },
        {
          stakeholder: "项目团队",
          frequency: "每日",
          method: "站会",
          content: ["昨日完成", "今日计划", "遇到障碍"]
        },
        {
          stakeholder: "管理层",
          frequency: "每月",
          method: "月度报告",
          content: ["整体进度", "预算使用", "重大风险"]
        }
      ],
      timeline: [
        {
          phase: "需求分析阶段",
          startWeek: 1,
          duration: "2周",
          milestones: ["需求确认"]
        },
        {
          phase: "设计阶段",
          startWeek: 3,
          duration: "3周",
          milestones: ["系统设计"]
        },
        {
          phase: "开发阶段",
          startWeek: 6,
          duration: "8周",
          milestones: ["开发实施"]
        },
        {
          phase: "测试阶段",
          startWeek: 14,
          duration: "3周",
          milestones: ["系统测试"]
        },
        {
          phase: "部署阶段",
          startWeek: 17,
          duration: "2周",
          milestones: ["上线部署"]
        }
      ]
    };
  }
}
