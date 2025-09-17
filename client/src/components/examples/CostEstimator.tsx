import CostEstimator from '../CostEstimator';

export default function CostEstimatorExample() {
  const mockCostData = {
    total: 1800000, // 180万
    breakdown: [
      {
        category: "人力成本",
        amount: 900000,
        percentage: 50,
        color: "#3b82f6",
        details: [
          { item: "项目经理", cost: 200000, unit: "人月" },
          { item: "技术架构师", cost: 300000, unit: "人月" },
          { item: "开发工程师", cost: 400000, unit: "人月" }
        ]
      },
      {
        category: "软件许可",
        amount: 450000,
        percentage: 25,
        color: "#10b981",
        details: [
          { item: "数据库许可", cost: 180000, unit: "套" },
          { item: "中间件许可", cost: 150000, unit: "套" },
          { item: "监控工具", cost: 120000, unit: "套" }
        ]
      },
      {
        category: "硬件设备",
        amount: 270000,
        percentage: 15,
        color: "#f59e0b",
        details: [
          { item: "服务器设备", cost: 200000, unit: "台" },
          { item: "网络设备", cost: 70000, unit: "套" }
        ]
      },
      {
        category: "其他费用",
        amount: 180000,
        percentage: 10,
        color: "#ef4444",
        details: [
          { item: "培训费用", cost: 80000, unit: "次" },
          { item: "差旅费用", cost: 60000, unit: "项" },
          { item: "管理费用", cost: 40000, unit: "项" }
        ]
      }
    ],
    timeline: [
      { phase: "需求分析", cost: 300000, duration: "2周" },
      { phase: "方案设计", cost: 500000, duration: "4周" },
      { phase: "系统开发", cost: 800000, duration: "8周" },
      { phase: "测试部署", cost: 200000, duration: "2周" }
    ],
    roiAnalysis: {
      investment: 1800000,
      expectedReturn: 3200000,
      paybackPeriod: "18个月",
      roi: 78
    }
  };

  return (
    <CostEstimator 
      projectId="proj-001"
      projectName="某银行监管报送系统"
      estimatedCost={mockCostData}
    />
  );
}