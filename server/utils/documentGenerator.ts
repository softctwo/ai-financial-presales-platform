import { Document, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType, BorderStyle } from "docx";

interface AgentOutput {
  agentType: string;
  content: any;
  summary?: string;
}

export async function generateWordDocument(
  projectName: string,
  clientName: string,
  agentOutputs: AgentOutput[]
): Promise<Document> {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          // 标题页
          new Paragraph({
            text: "金融监管报送解决方案",
            heading: HeadingLevel.TITLE,
            alignment: AlignmentType.CENTER,
            spacing: {
              after: 400,
            },
          }),
          new Paragraph({
            text: projectName,
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            spacing: {
              after: 200,
            },
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: `客户：${clientName}`,
                bold: true,
                size: 28,
              }),
            ],
            alignment: AlignmentType.CENTER,
            spacing: {
              after: 200,
            },
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: `生成日期：${new Date().toLocaleDateString("zh-CN")}`,
                size: 24,
              }),
            ],
            alignment: AlignmentType.CENTER,
            spacing: {
              after: 400,
            },
          }),
          
          // 分页
          new Paragraph({
            text: "",
            pageBreakBefore: true,
          }),

          // 目录标题
          new Paragraph({
            text: "目录",
            heading: HeadingLevel.HEADING_1,
            spacing: {
              after: 300,
            },
          }),
          
          // 智能体输出章节
          ...generateAgentSections(agentOutputs),
        ],
      },
    ],
  });

  return doc;
}

function generateAgentSections(agentOutputs: AgentOutput[]): Paragraph[] {
  const sections: Paragraph[] = [];
  
  // 智能体名称映射
  const agentNameMap: Record<string, string> = {
    market_intelligence: "市场情报分析",
    business_analyst: "业务需求分析",
    solution_designer: "技术方案设计",
    cost_estimator: "成本估算分析",
    project_manager: "项目管理计划",
    document_generator: "文档生成总结",
  };

  agentOutputs.forEach((output, index) => {
    const agentName = agentNameMap[output.agentType] || output.agentType;
    
    // 章节标题（分页）
    sections.push(
      new Paragraph({
        text: "",
        pageBreakBefore: index > 0,
      }),
      new Paragraph({
        text: `${index + 1}. ${agentName}`,
        heading: HeadingLevel.HEADING_1,
        spacing: {
          after: 300,
        },
      })
    );

    // 摘要
    if (output.summary) {
      sections.push(
        new Paragraph({
          text: "摘要",
          heading: HeadingLevel.HEADING_2,
          spacing: {
            before: 200,
            after: 100,
          },
        }),
        new Paragraph({
          text: output.summary,
          spacing: {
            after: 200,
          },
        })
      );
    }

    // 详细内容
    sections.push(
      new Paragraph({
        text: "详细内容",
        heading: HeadingLevel.HEADING_2,
        spacing: {
          before: 200,
          after: 100,
        },
      })
    );

    // 解析并格式化内容
    sections.push(...formatAgentContent(output.content, output.agentType));
  });

  return sections;
}

function formatAgentContent(content: any, agentType: string): Paragraph[] {
  const paragraphs: Paragraph[] = [];

  if (typeof content === "string") {
    paragraphs.push(
      new Paragraph({
        text: content,
        spacing: {
          after: 200,
        },
      })
    );
    return paragraphs;
  }

  // 处理对象类型的内容
  if (typeof content === "object" && content !== null) {
    Object.entries(content).forEach(([key, value]) => {
      // 格式化键名（驼峰转中文）
      const formattedKey = formatKey(key);
      
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `${formattedKey}：`,
              bold: true,
            }),
          ],
          spacing: {
            before: 100,
            after: 50,
          },
        })
      );

      // 处理值
      if (Array.isArray(value)) {
        value.forEach((item, index) => {
          if (typeof item === "object") {
            paragraphs.push(
              new Paragraph({
                text: `${index + 1}. ${JSON.stringify(item, null, 2)}`,
                spacing: {
                  after: 100,
                },
                bullet: {
                  level: 0,
                },
              })
            );
          } else {
            paragraphs.push(
              new Paragraph({
                text: `• ${item}`,
                spacing: {
                  after: 50,
                },
              })
            );
          }
        });
      } else if (typeof value === "object" && value !== null) {
        paragraphs.push(
          new Paragraph({
            text: JSON.stringify(value, null, 2),
            spacing: {
              after: 100,
            },
          })
        );
      } else {
        paragraphs.push(
          new Paragraph({
            text: String(value),
            spacing: {
              after: 100,
            },
          })
        );
      }
    });
  }

  return paragraphs;
}

function formatKey(key: string): string {
  // 常见键名的中文映射
  const keyMap: Record<string, string> = {
    marketTrends: "市场趋势",
    competitiveAnalysis: "竞争分析",
    regulatoryEnvironment: "监管环境",
    recommendations: "建议",
    businessRequirements: "业务需求",
    functionalRequirements: "功能需求",
    technicalRequirements: "技术需求",
    riskAnalysis: "风险分析",
    architecture: "系统架构",
    technology: "技术栈",
    implementation: "实施方案",
    timeline: "时间线",
    totalCost: "总成本",
    breakdown: "成本明细",
    roi: "投资回报率",
    phases: "项目阶段",
    milestones: "里程碑",
    resources: "资源配置",
    risks: "风险管理",
    deliverables: "交付物",
  };

  return keyMap[key] || key;
}
