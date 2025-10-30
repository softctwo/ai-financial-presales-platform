import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  FolderKanban, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Plus,
  Brain,
  FileText,
  ArrowRight,
  Settings
} from "lucide-react";
import { useLocation } from "wouter";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  
  const { data, isLoading } = useQuery({
    queryKey: ["/api/projects"],
    refetchInterval: 5000, // 每5秒刷新
  });

  const projects = data?.projects || [];

  // 统计数据
  const stats = {
    total: projects.length,
    completed: projects.filter((p: any) => p.status === "completed").length,
    inProgress: projects.filter((p: any) => 
      p.status === "analyzing" || p.status === "in_progress"
    ).length,
    pending: projects.filter((p: any) => p.status === "pending").length,
    failed: projects.filter((p: any) => p.status === "failed").length,
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      "pending": { variant: "secondary", text: "待处理" },
      "analyzing": { variant: "default", text: "分析中" },
      "in_progress": { variant: "default", text: "进行中" },
      "completed": { variant: "default", text: "已完成" },
      "failed": { variant: "destructive", text: "失败" }
    };
    const config = variants[status] || variants.pending;
    return <Badge variant={config.variant}>{config.text}</Badge>;
  };

  const getIndustryText = (industry: string) => {
    const industries: Record<string, string> = {
      "banking": "银行业",
      "insurance": "保险业",
      "securities": "证券业",
      "trust": "信托业",
      "funds": "基金业",
      "other": "其他金融机构"
    };
    return industries[industry] || industry;
  };

  const getRegulatoryText = (type: string) => {
    const types: Record<string, string> = {
      "cbrc": "银保监会",
      "pboc": "央行",
      "csrc": "证监会",
      "multiple": "多监管机构",
      "custom": "定制方案"
    };
    return types[type] || type;
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="text-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">加载项目数据...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold mb-2">项目总览</h1>
          <p className="text-muted-foreground">
            管理和监控所有金融监管报送咨询项目
          </p>
        </div>
        <Button 
          onClick={() => setLocation("/requirements")}
          className="gap-2"
          data-testid="button-create-project"
        >
          <Plus className="w-4 h-4" />
          新建项目
        </Button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总项目数</CardTitle>
            <FolderKanban className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold" data-testid="text-total-projects">{stats.total}</div>
            <p className="text-xs text-muted-foreground mt-1">
              所有项目
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">已完成</CardTitle>
            <CheckCircle2 className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-green-600" data-testid="text-completed-projects">{stats.completed}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.total > 0 ? `${Math.round((stats.completed / stats.total) * 100)}%` : "0%"} 完成率
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">进行中</CardTitle>
            <TrendingUp className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-blue-600" data-testid="text-inprogress-projects">{stats.inProgress}</div>
            <p className="text-xs text-muted-foreground mt-1">
              智能体协作中
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">待处理</CardTitle>
            <Clock className="w-4 h-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold" data-testid="text-pending-projects">{stats.pending}</div>
            <p className="text-xs text-muted-foreground mt-1">
              等待启动
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">失败</CardTitle>
            <AlertCircle className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-red-600" data-testid="text-failed-projects">{stats.failed}</div>
            <p className="text-xs text-muted-foreground mt-1">
              需要处理
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 快速操作 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover-elevate active-elevate-2 cursor-pointer" onClick={() => setLocation("/requirements")}>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="bg-primary/10 p-3 rounded-lg">
              <Plus className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium">创建新项目</h3>
              <p className="text-sm text-muted-foreground">录入客户需求，启动智能体协作</p>
            </div>
            <ArrowRight className="w-5 h-5 text-muted-foreground" />
          </CardContent>
        </Card>

        <Card className="hover-elevate active-elevate-2 cursor-pointer" onClick={() => setLocation("/knowledge")}>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="bg-primary/10 p-3 rounded-lg">
              <FileText className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium">知识库</h3>
              <p className="text-sm text-muted-foreground">浏览监管政策和最佳实践</p>
            </div>
            <ArrowRight className="w-5 h-5 text-muted-foreground" />
          </CardContent>
        </Card>

        <Card className="hover-elevate active-elevate-2 cursor-pointer" onClick={() => setLocation("/agents")}>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="bg-primary/10 p-3 rounded-lg">
              <Brain className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium">智能体概览</h3>
              <p className="text-sm text-muted-foreground">查看所有AI智能体状态</p>
            </div>
            <ArrowRight className="w-5 h-5 text-muted-foreground" />
          </CardContent>
        </Card>

        <Card className="hover-elevate active-elevate-2 cursor-pointer" onClick={() => setLocation("/admin")} data-testid="card-system-admin">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="bg-primary/10 p-3 rounded-lg">
              <Settings className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium">系统管理</h3>
              <p className="text-sm text-muted-foreground">AI模型配置、参数设置和日志</p>
            </div>
            <ArrowRight className="w-5 h-5 text-muted-foreground" />
          </CardContent>
        </Card>
      </div>

      {/* 项目列表 */}
      <Card>
        <CardHeader>
          <CardTitle>最近项目</CardTitle>
        </CardHeader>
        <CardContent>
          {projects.length > 0 ? (
            <div className="space-y-3">
              {projects.slice(0, 10).map((project: any) => (
                <Card 
                  key={project.id} 
                  className="hover-elevate active-elevate-2 cursor-pointer"
                  onClick={() => setLocation(`/project/${project.id}`)}
                  data-testid={`card-project-${project.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-medium">{project.name}</h3>
                          {getStatusBadge(project.status)}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>客户：{project.clientName}</span>
                          <span>行业：{getIndustryText(project.industry)}</span>
                          <span>监管：{getRegulatoryText(project.regulatoryType)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={(e) => {
                          e.stopPropagation();
                          setLocation(`/project/${project.id}`);
                        }}>
                          查看详情
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <FolderKanban className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-medium mb-2">暂无项目</h3>
              <p className="text-muted-foreground mb-4">
                创建您的第一个项目，开始使用AI智能体协作
              </p>
              <Button onClick={() => setLocation("/requirements")}>
                <Plus className="w-4 h-4 mr-2" />
                创建新项目
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
