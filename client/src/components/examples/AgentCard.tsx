import AgentCard from '../AgentCard';

export default function AgentCardExample() {
  const mockAgent = {
    id: "business-analyst",
    name: "业务分析智能体",
    type: "Business Analyst Agent",
    status: "working" as const,
    progress: 75,
    currentTask: "正在分析客户监管要求和业务场景...",
    lastOutput: "已完成客户需求结构化处理，识别出3个关键合规风险点，正在生成业务场景文档。预计还需要2分钟完成分析报告。",
    metrics: {
      tasksCompleted: 28,
      avgResponseTime: "1.2s",
      successRate: 96
    }
  };

  return <AgentCard agent={mockAgent} />;
}