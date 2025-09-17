import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Calculator, 
  DollarSign, 
  TrendingUp, 
  PieChart, 
  Clock,
  Users,
  Server,
  Download
} from "lucide-react";
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

interface CostBreakdown {
  category: string;
  amount: number;
  percentage: number;
  color: string;
  details: {
    item: string;
    cost: number;
    unit: string;
  }[];
}

interface CostEstimatorProps {
  projectId: string;
  projectName: string;
  estimatedCost: {
    total: number;
    breakdown: CostBreakdown[];
    timeline: {
      phase: string;
      cost: number;
      duration: string;
    }[];
    roiAnalysis: {
      investment: number;
      expectedReturn: number;
      paybackPeriod: string;
      roi: number;
    };
  };
}

export default function CostEstimator({ projectId, projectName, estimatedCost }: CostEstimatorProps) {
  const formatCurrency = (amount: number) => {
    return `¥${(amount / 10000).toFixed(1)}万`;
  };

  const pieData = estimatedCost.breakdown.map(item => ({
    name: item.category,
    value: item.amount,
    percentage: item.percentage,
    color: item.color
  }));

  const timelineData = estimatedCost.timeline.map(item => ({
    phase: item.phase,
    cost: item.cost / 10000, // Convert to 万元
    duration: item.duration
  }));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-primary" />
            成本估算分析 - {projectName}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            基于项目复杂度和历史数据的智能成本估算与ROI分析
          </p>
        </CardHeader>
        
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">总预算</p>
                  <p className="text-2xl font-bold text-primary" data-testid="text-total-cost">
                    {formatCurrency(estimatedCost.total)}
                  </p>
                </div>
                <DollarSign className="w-8 h-8 text-primary" />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">预期ROI</p>
                  <p className="text-2xl font-bold text-green-500" data-testid="text-roi">
                    {estimatedCost.roiAnalysis.roi}%
                  </p>
                </div>
                <TrendingUp className="w-8 h-8 text-green-500" />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">回收周期</p>
                  <p className="text-2xl font-bold text-blue-500" data-testid="text-payback">
                    {estimatedCost.roiAnalysis.paybackPeriod}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-blue-500" />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">预期收益</p>
                  <p className="text-2xl font-bold text-orange-500" data-testid="text-expected-return">
                    {formatCurrency(estimatedCost.roiAnalysis.expectedReturn)}
                  </p>
                </div>
                <TrendingUp className="w-8 h-8 text-orange-500" />
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="breakdown" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="breakdown">成本分解</TabsTrigger>
          <TabsTrigger value="timeline">时间线成本</TabsTrigger>
          <TabsTrigger value="analysis">ROI分析</TabsTrigger>
        </TabsList>

        <TabsContent value="breakdown" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">成本结构分布</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="value"
                        label={({percentage}) => `${percentage}%`}
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: any) => formatCurrency(value)} />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Breakdown Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">成本明细</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {estimatedCost.breakdown.map((category, index) => (
                  <div key={index} className="space-y-2" data-testid={`cost-category-${index}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: category.color }}
                        />
                        <span className="font-medium">{category.category}</span>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{formatCurrency(category.amount)}</p>
                        <p className="text-xs text-muted-foreground">{category.percentage}%</p>
                      </div>
                    </div>
                    
                    <div className="ml-5 space-y-1">
                      {category.details.map((detail, detailIndex) => (
                        <div key={detailIndex} className="flex justify-between text-sm text-muted-foreground">
                          <span>{detail.item}</span>
                          <span>{formatCurrency(detail.cost)} / {detail.unit}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="timeline" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">各阶段成本分布</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={timelineData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="phase" />
                    <YAxis label={{ value: '成本 (万元)', angle: -90, position: 'insideLeft' }} />
                    <Tooltip 
                      formatter={(value: any) => [`${value}万元`, '成本']}
                      labelFormatter={(label) => `阶段: ${label}`}
                    />
                    <Bar dataKey="cost" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {estimatedCost.timeline.map((phase, index) => (
              <Card key={index} data-testid={`timeline-phase-${index}`}>
                <CardContent className="p-4">
                  <h4 className="font-medium mb-2">{phase.phase}</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">成本:</span>
                      <span className="font-semibold">{formatCurrency(phase.cost)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">周期:</span>
                      <span>{phase.duration}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="analysis" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">投资回报分析</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
                    <span className="text-muted-foreground">项目投资</span>
                    <span className="font-semibold text-lg">
                      {formatCurrency(estimatedCost.roiAnalysis.investment)}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                    <span className="text-muted-foreground">预期收益</span>
                    <span className="font-semibold text-lg text-green-600">
                      {formatCurrency(estimatedCost.roiAnalysis.expectedReturn)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                    <span className="text-muted-foreground">净收益</span>
                    <span className="font-semibold text-lg text-blue-600">
                      {formatCurrency(estimatedCost.roiAnalysis.expectedReturn - estimatedCost.roiAnalysis.investment)}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold text-primary">
                        {estimatedCost.roiAnalysis.roi}%
                      </p>
                      <p className="text-sm text-muted-foreground">投资回报率</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-secondary">
                        {estimatedCost.roiAnalysis.paybackPeriod}
                      </p>
                      <p className="text-sm text-muted-foreground">回收周期</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">成本效益建议</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-3 border-l-4 border-green-500 bg-green-50 dark:bg-green-950/20">
                  <p className="text-sm font-medium text-green-800 dark:text-green-400">
                    优势项目
                  </p>
                  <p className="text-sm text-green-700 dark:text-green-300">
                    ROI超过{estimatedCost.roiAnalysis.roi}%，建议优先推进实施
                  </p>
                </div>

                <div className="p-3 border-l-4 border-blue-500 bg-blue-50 dark:bg-blue-950/20">
                  <p className="text-sm font-medium text-blue-800 dark:text-blue-400">
                    成本优化建议
                  </p>
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    可考虑分阶段实施，降低初期投资风险
                  </p>
                </div>

                <div className="p-3 border-l-4 border-orange-500 bg-orange-50 dark:bg-orange-950/20">
                  <p className="text-sm font-medium text-orange-800 dark:text-orange-400">
                    风险提醒
                  </p>
                  <p className="text-sm text-orange-700 dark:text-orange-300">
                    需关注人力成本占比较高，建议加强团队培训
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <Card>
        <CardContent className="flex items-center justify-between p-4">
          <div>
            <p className="font-medium">成本估算报告</p>
            <p className="text-sm text-muted-foreground">
              包含详细的成本分解、ROI分析和风险评估
            </p>
          </div>
          <Button className="flex items-center gap-2" data-testid="button-export-report">
            <Download className="w-4 h-4" />
            导出报告
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}