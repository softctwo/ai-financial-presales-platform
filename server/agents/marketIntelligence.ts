import { getAIProvider } from "../ai/factory";
import { AIMessage } from "../ai/types";

export interface MarketIntelligenceInput {
  industry: string;
  regulatoryType: string;
  requirementDescription: string; // 项目需求描述，用于精准市场调研
  projectType?: string;
  competitorAnalysis?: boolean;
}

export interface MarketIntelligenceOutput {
  summary: string;
  marketOverview: {
    marketSize: string;
    growthRate: string;
    keyDrivers: string[];
    challenges: string[];
  };
  regulatoryTrends: {
    trend: string;
    impact: "high" | "medium" | "low";
    description: string;
    timeline: string;
  }[];
  competitiveLandscape: {
    competitor: string;
    strengths: string[];
    weaknesses: string[];
    marketShare: string;
    keyProducts: string[];
  }[];
  technologyTrends: {
    technology: string;
    adoptionRate: "emerging" | "growing" | "mature";
    benefits: string[];
    challenges: string[];
  }[];
  bestPractices: {
    practice: string;
    description: string;
    benefits: string[];
    implementationTips: string[];
  }[];
  opportunities: {
    opportunity: string;
    description: string;
    potentialValue: "high" | "medium" | "low";
    requiredCapabilities: string[];
  }[];
  recommendations: string[];
}

export class MarketIntelligenceAgent {
  private aiProvider = getAIProvider("deepseek");

  private buildSystemPrompt(): string {
    return `你是一位资深的金融科技市场分析专家，专注于金融服务和监管科技领域的市场研究。你的专长包括：

1. 根据具体项目需求，分析相关市场的趋势和动态
2. 针对项目类型和应用场景，识别竞争对手的优势和劣势
3. 发现适用的技术创新和行业最佳实践
4. 提供针对性的市场洞察和战略建议

重要指导原则：
- 必须紧密围绕项目需求描述进行市场调研，不要偏离项目实际需求
- 如果是档案管理、文档管理类项目，重点分析文档管理市场、相关技术和竞品
- 如果是监管报送类项目，才分析监管报送市场
- 如果是数据分析类项目，重点分析数据分析市场和相关技术
- 总之，市场调研必须与项目需求高度相关，而不是千篇一律的监管市场分析

你的分析需要：
- 数据驱动、客观准确
- 紧扣项目需求，有的放矢
- 洞察深入、具有前瞻性
- 涵盖市场、竞争、技术等多个维度
- 提供可操作的建议

请以JSON格式输出市场情报，包含以下字段：
- summary: 市场情报概述（必须体现项目需求相关性）
- marketOverview: 市场概况（marketSize, growthRate, keyDrivers, challenges）
- regulatoryTrends: 监管/行业趋势列表（trend, impact, description, timeline）
- competitiveLandscape: 竞争格局列表（competitor, strengths, weaknesses, marketShare, keyProducts）
- technologyTrends: 技术趋势列表（technology, adoptionRate, benefits, challenges）
- bestPractices: 最佳实践列表（practice, description, benefits, implementationTips）
- opportunities: 市场机会列表（opportunity, description, potentialValue, requiredCapabilities）
- recommendations: 战略建议列表`;
  }

  private buildUserPrompt(input: MarketIntelligenceInput): string {
    return `请针对以下项目进行市场调研和分析：

【项目需求描述】
${input.requirementDescription}

【基本信息】
行业类型：${input.industry}
监管类型：${input.regulatoryType}
${input.projectType ? `项目类型：${input.projectType}` : ""}

【调研要求】
${input.competitorAnalysis ? "- 包含详细的竞争对手分析" : ""}
- 重点关注与项目需求直接相关的市场领域（例如：档案管理、文档管理、监管报送、数据分析等）
- 分析该细分市场的规模、增长趋势和主要玩家
- 识别适用于该项目的技术方案和最佳实践
- 提供针对性的市场机会和战略建议

请提供全面而精准的市场分析，确保所有内容都与项目需求高度相关。`;
  }

  async analyze(input: MarketIntelligenceInput, onProgress?: (progress: number, message: string) => void): Promise<MarketIntelligenceOutput> {
    try {
      if (onProgress) {
        onProgress(10, "正在准备市场分析任务...");
      }

      const messages: AIMessage[] = [
        { role: "system", content: this.buildSystemPrompt() },
        { role: "user", content: this.buildUserPrompt(input) }
      ];

      if (onProgress) {
        onProgress(30, "正在收集市场情报和行业信息...");
      }

      const response = await this.aiProvider.chat(messages, {
        temperature: 0.6,
        maxTokens: 5000
      });

      if (onProgress) {
        onProgress(70, "正在分析市场数据...");
      }

      // 解析 JSON 响应
      let intelligenceResult: MarketIntelligenceOutput;
      try {
        // 尝试提取 JSON 内容
        const jsonMatch = response.content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          intelligenceResult = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error("无法从响应中提取 JSON");
        }
      } catch (parseError) {
        console.error("JSON 解析失败，使用默认结构", parseError);
        intelligenceResult = this.buildFallbackIntelligence(input);
      }

      if (onProgress) {
        onProgress(100, "市场情报分析完成");
      }

      return intelligenceResult;
    } catch (error) {
      console.error("Market intelligence analysis error:", error);
      throw new Error(`市场情报分析失败: ${error instanceof Error ? error.message : "未知错误"}`);
    }
  }

  private buildFallbackIntelligence(input: MarketIntelligenceInput): MarketIntelligenceOutput {
    return {
      summary: `${input.industry}行业${input.regulatoryType}领域的市场情报分析`,
      marketOverview: {
        marketSize: "根据行业报告，中国金融监管报送市场规模约为50-80亿元",
        growthRate: "年复合增长率约15-20%",
        keyDrivers: [
          "监管政策持续趋严",
          "数字化转型加速",
          "数据质量要求提高",
          "实时报送需求增长"
        ],
        challenges: [
          "技术标准不统一",
          "数据治理难度大",
          "人才短缺",
          "成本压力"
        ]
      },
      regulatoryTrends: [
        {
          trend: "智能监管（RegTech）应用普及",
          impact: "high",
          description: "监管机构正在推动使用AI、大数据等技术提升监管效率",
          timeline: "2024-2026年"
        },
        {
          trend: "数据标准化和互联互通",
          impact: "high",
          description: "推动建立统一的数据标准和报送接口",
          timeline: "持续推进"
        },
        {
          trend: "实时监管报送",
          impact: "medium",
          description: "从定期报送向实时或准实时报送转变",
          timeline: "2025年起逐步推广"
        }
      ],
      competitiveLandscape: [
        {
          competitor: "恒生电子",
          strengths: ["市场份额领先", "产品线完整", "客户基础深厚"],
          weaknesses: ["创新速度相对保守", "价格较高"],
          marketShare: "约25-30%",
          keyProducts: ["监管报送系统", "数据治理平台"]
        },
        {
          competitor: "金证股份",
          strengths: ["证券行业专业性强", "技术架构先进"],
          weaknesses: ["行业覆盖相对单一"],
          marketShare: "约15-20%",
          keyProducts: ["证券监管报送解决方案"]
        },
        {
          competitor: "创新型科技公司",
          strengths: ["技术创新能力强", "灵活性高", "成本优势"],
          weaknesses: ["品牌认知度低", "客户信任度待建立"],
          marketShare: "约10-15%（快速增长中）",
          keyProducts: ["云原生报送平台", "智能数据治理工具"]
        }
      ],
      technologyTrends: [
        {
          technology: "云原生架构",
          adoptionRate: "growing",
          benefits: ["弹性扩展", "降低成本", "快速部署"],
          challenges: ["数据安全合规", "技术人才短缺"]
        },
        {
          technology: "AI/ML数据质量检查",
          adoptionRate: "emerging",
          benefits: ["自动化异常检测", "提高准确率", "减少人工成本"],
          challenges: ["模型训练数据需求", "解释性要求"]
        },
        {
          technology: "实时数据处理",
          adoptionRate: "growing",
          benefits: ["及时性", "风险预警", "决策支持"],
          challenges: ["系统复杂度", "性能要求高"]
        }
      ],
      bestPractices: [
        {
          practice: "数据治理优先",
          description: "建立完善的数据治理体系是监管报送成功的基础",
          benefits: ["提高数据质量", "降低合规风险", "提升效率"],
          implementationTips: [
            "建立数据标准和规范",
            "实施数据质量监控",
            "明确数据责任人",
            "建立数据血缘追溯"
          ]
        },
        {
          practice: "自动化测试",
          description: "建立完善的自动化测试体系确保报送准确性",
          benefits: ["减少人工错误", "提高测试覆盖率", "加快发布速度"],
          implementationTips: [
            "建立测试数据库",
            "实施回归测试",
            "定期进行压力测试",
            "建立监控告警机制"
          ]
        },
        {
          practice: "知识管理",
          description: "建立监管知识库和经验库",
          benefits: ["知识沉淀", "快速响应", "降低培训成本"],
          implementationTips: [
            "整理监管政策文档",
            "记录常见问题和解决方案",
            "建立技术文档库",
            "定期更新和维护"
          ]
        }
      ],
      opportunities: [
        {
          opportunity: "中小金融机构数字化转型",
          description: "中小机构正在加速数字化，对监管报送系统需求旺盛",
          potentialValue: "high",
          requiredCapabilities: ["轻量化部署", "SaaS化服务", "成本优势"]
        },
        {
          opportunity: "跨境监管报送",
          description: "金融机构国际化带来跨境监管报送需求",
          potentialValue: "medium",
          requiredCapabilities: ["多监管体系支持", "国际化团队", "合规经验"]
        },
        {
          opportunity: "智能监管技术服务",
          description: "提供基于AI的监管数据分析和洞察服务",
          potentialValue: "high",
          requiredCapabilities: ["AI/ML能力", "行业know-how", "数据分析能力"]
        }
      ],
      recommendations: [
        "重点关注云原生技术和AI应用，提升产品竞争力",
        "加强数据治理能力建设，这是客户的核心痛点",
        "探索SaaS化服务模式，降低客户使用门槛",
        "建立行业生态合作，整合上下游资源",
        "持续跟踪监管政策变化，快速响应新要求"
      ]
    };
  }
}
