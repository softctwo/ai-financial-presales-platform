import ProjectTimeline from '../ProjectTimeline';

export default function ProjectTimelineExample() {
  const mockProject = {
    id: "proj-001",
    name: "某银行监管报送系统",
    client: "ABC银行",
    timeline: [
      {
        id: "phase-1",
        title: "需求分析阶段",
        description: "深入了解客户业务场景，分析监管要求，识别关键风险点",
        status: "completed" as const,
        startDate: "2024-01-01",
        endDate: "2024-01-07",
        progress: 100,
        assignedAgents: ["业务分析智能体", "市场情报智能体"],
        deliverables: ["需求分析报告", "业务场景文档", "合规检查清单"],
      },
      {
        id: "phase-2", 
        title: "方案设计阶段",
        description: "基于需求分析结果，设计技术架构和解决方案",
        status: "in-progress" as const,
        startDate: "2024-01-08",
        endDate: "2024-01-15",
        progress: 75,
        assignedAgents: ["方案设计智能体", "成本估算智能体"],
        dependencies: ["phase-1"],
        deliverables: ["技术架构图", "解决方案文档", "成本估算报告"],
      },
      {
        id: "phase-3",
        title: "文档生成阶段", 
        description: "自动生成投标文件、技术方案书等项目文档",
        status: "pending" as const,
        startDate: "2024-01-16",
        endDate: "2024-01-20",
        progress: 0,
        assignedAgents: ["文档生成智能体"],
        dependencies: ["phase-2"],
        deliverables: ["投标文件", "技术方案书", "项目计划书"],
      },
      {
        id: "phase-4",
        title: "项目执行阶段",
        description: "制定详细的项目计划，分配资源和任务",
        status: "pending" as const,
        startDate: "2024-01-21", 
        endDate: "2024-02-28",
        progress: 0,
        assignedAgents: ["项目管理智能体", "方案设计智能体"],
        dependencies: ["phase-3"],
        deliverables: ["项目计划", "任务分配表", "风险管理计划"],
      }
    ]
  };

  return <ProjectTimeline project={mockProject} />;
}