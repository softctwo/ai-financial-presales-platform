import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  BarChart3, 
  Users, 
  FileText, 
  TrendingUp, 
  Clock, 
  CheckCircle,
  AlertTriangle,
  RefreshCw
} from "lucide-react";

export default function Dashboard() {
  // TODO: Replace with real data from backend
  const dashboardStats = {
    activeProjects: 12,
    completedTasks: 147,
    pendingReviews: 8,
    systemHealth: 98
  };

  const recentProjects = [
    {
      id: 1,
      name: "某银行监管报送系统",
      client: "ABC银行",
      progress: 85,
      status: "进行中",
      deadline: "2024-01-15",
      agents: ["业务分析", "方案设计", "成本估算"]
    },
    {
      id: 2,
      name: "保险公司合规管理平台",
      client: "XYZ保险",
      progress: 60,
      status: "方案评审",
      deadline: "2024-01-20",
      agents: ["业务分析", "文档生成"]
    },
    {
      id: 3,
      name: "证券公司风险监控系统",
      client: "DEF证券",
      progress: 30,
      status: "需求分析",
      deadline: "2024-02-10",
      agents: ["业务分析", "市场调研"]
    }
  ];

  const agentStatus = [
    { name: "业务分析智能体", status: "工作中", utilization: 80 },
    { name: "方案设计智能体", status: "空闲", utilization: 45 },
    { name: "成本估算智能体", status: "工作中", utilization: 90 },
    { name: "文档生成智能体", status: "工作中", utilization: 75 },
    { name: "项目管理智能体", status: "空闲", utilization: 30 },
    { name: "市场情报智能体", status: "工作中", utilization: 60 }
  ];

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">智能协作控制台</h1>
          <p className="text-muted-foreground">金融售前团队多智能体协作平台</p>
        </div>
        <Button variant="outline" className="flex items-center gap-2" data-testid="button-refresh">
          <RefreshCw className="w-4 h-4" />
          刷新数据
        </Button>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-muted-foreground">活跃项目</p>
              <p className="text-2xl font-bold" data-testid="text-active-projects">
                {dashboardStats.activeProjects}
              </p>
            </div>
            <BarChart3 className="w-8 h-8 text-primary" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-muted-foreground">完成任务</p>
              <p className="text-2xl font-bold" data-testid="text-completed-tasks">
                {dashboardStats.completedTasks}
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-500" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-muted-foreground">待审核</p>
              <p className="text-2xl font-bold" data-testid="text-pending-reviews">
                {dashboardStats.pendingReviews}
              </p>
            </div>
            <Clock className="w-8 h-8 text-yellow-500" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-muted-foreground">系统健康度</p>
              <p className="text-2xl font-bold" data-testid="text-system-health">
                {dashboardStats.systemHealth}%
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-primary" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Projects */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              最近项目
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentProjects.map((project) => (
              <div 
                key={project.id} 
                className="border rounded-lg p-4 hover-elevate"
                data-testid={`card-project-${project.id}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-sm">{project.name}</h4>
                  <Badge variant={project.status === "进行中" ? "default" : "secondary"}>
                    {project.status}
                  </Badge>
                </div>
                
                <p className="text-sm text-muted-foreground mb-2">{project.client}</p>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span>进度</span>
                    <span>{project.progress}%</span>
                  </div>
                  <Progress value={project.progress} className="h-2" />
                </div>
                
                <div className="flex items-center justify-between mt-3 text-xs">
                  <div className="flex gap-1">
                    {project.agents.map((agent, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {agent}
                      </Badge>
                    ))}
                  </div>
                  <span className="text-muted-foreground">截止：{project.deadline}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Agent Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              智能体状态
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {agentStatus.map((agent, index) => (
              <div 
                key={index} 
                className="flex items-center justify-between p-3 border rounded-lg hover-elevate"
                data-testid={`card-agent-status-${index}`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${
                    agent.status === "工作中" ? "bg-green-500" : "bg-gray-400"
                  }`} />
                  <div>
                    <p className="font-medium text-sm">{agent.name}</p>
                    <p className="text-xs text-muted-foreground">{agent.status}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 text-right">
                  <div className="text-xs">
                    <p className="font-medium">{agent.utilization}%</p>
                    <p className="text-muted-foreground">利用率</p>
                  </div>
                  <div className="w-16">
                    <Progress value={agent.utilization} className="h-2" />
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* System Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-500" />
            系统提醒
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center gap-3 p-3 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-900 rounded-lg">
              <AlertTriangle className="w-4 h-4 text-yellow-600" />
              <p className="text-sm">
                <span className="font-medium">成本估算智能体</span> 利用率较高(90%)，建议适当分配任务负载
              </p>
            </div>
            
            <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-lg">
              <Clock className="w-4 h-4 text-blue-600" />
              <p className="text-sm">
                有 <span className="font-medium">3个项目</span> 即将到达里程碑节点，建议及时跟进进度
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}