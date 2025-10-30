import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  Brain, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  PlayCircle,
  FileText,
  ArrowLeft,
  RefreshCw
} from "lucide-react";

export default function ProjectProgress() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  
  const { data, isLoading, refetch } = useQuery({
    queryKey: [`/api/projects/${id}`],
    refetchInterval: 3000, // 每3秒刷新一次
  });

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">加载项目信息...</p>
        </div>
      </div>
    );
  }

  if (!data?.project) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <Card>
          <CardContent className="p-12 text-center">
            <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">项目不存在</h3>
            <Button onClick={() => setLocation("/requirements")}>返回</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { project, requirement, tasks } = data;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "running": return <PlayCircle className="w-4 h-4 text-blue-500" />;
      case "completed": return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "failed": return <AlertCircle className="w-4 h-4 text-red-500" />;
      default: return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getAgentName = (type: string) => {
    const names: Record<string, string> = {
      "business_analyst": "业务分析智能体",
      "solution_designer": "方案设计智能体",
      "cost_estimator": "成本估算智能体",
      "document_generator": "文档生成智能体",
      "project_manager": "项目管理智能体",
      "market_intelligence": "市场情报智能体"
    };
    return names[type] || type;
  };

  const getStatusText = (status: string) => {
    const texts: Record<string, string> = {
      "pending": "待处理",
      "running": "运行中",
      "completed": "已完成",
      "failed": "失败"
    };
    return texts[status] || status;
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => setLocation("/dashboard")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">{project.name}</h1>
            <p className="text-muted-foreground">客户：{project.clientName}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={project.status === "completed" ? "default" : "secondary"}>
            {getStatusText(project.status)}
          </Badge>
          <Button variant="outline" size="icon" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* 需求信息 */}
      <Card>
        <CardHeader>
          <CardTitle>需求描述</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">行业类型：</span>
              <span className="font-medium">{project.industry}</span>
            </div>
            <div>
              <span className="text-muted-foreground">监管类型：</span>
              <span className="font-medium">{project.regulatoryType}</span>
            </div>
            {requirement?.budget && (
              <div>
                <span className="text-muted-foreground">预算：</span>
                <span className="font-medium">{requirement.budget}</span>
              </div>
            )}
            {requirement?.timeline && (
              <div>
                <span className="text-muted-foreground">时间：</span>
                <span className="font-medium">{requirement.timeline}</span>
              </div>
            )}
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-2">详细描述：</p>
            <p className="text-sm">{requirement?.description}</p>
          </div>
        </CardContent>
      </Card>

      {/* 智能体任务列表 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            智能体协作进度
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {tasks && tasks.length > 0 ? (
            tasks.map((task: any) => (
              <Card key={task.id} className="hover-elevate">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(task.status)}
                      <div>
                        <h4 className="font-medium">{getAgentName(task.agentType)}</h4>
                        <p className="text-xs text-muted-foreground">{getStatusText(task.status)}</p>
                      </div>
                    </div>
                    <Badge variant="secondary">{task.progress || 0}%</Badge>
                  </div>

                  {task.status === "running" && task.currentTask && (
                    <div className="mb-3">
                      <p className="text-sm text-muted-foreground mb-1">当前任务：</p>
                      <p className="text-sm">{task.currentTask}</p>
                      <Progress value={task.progress || 0} className="h-2 mt-2" />
                    </div>
                  )}

                  {task.outputs && task.outputs.length > 0 && (
                    <div className="border-t pt-3 mt-3">
                      <p className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                        <FileText className="w-3 h-3" />
                        输出结果：
                      </p>
                      {task.outputs.map((output: any) => (
                        <div key={output.id} className="bg-muted p-3 rounded-md mb-2">
                          <p className="text-sm font-medium mb-1">{output.outputType}</p>
                          {output.summary && (
                            <p className="text-sm text-muted-foreground">{output.summary}</p>
                          )}
                          <details className="mt-2">
                            <summary className="text-xs text-primary cursor-pointer">查看详细内容</summary>
                            <pre className="text-xs mt-2 overflow-auto max-h-48 p-2 bg-background rounded">
                              {JSON.stringify(output.content, null, 2)}
                            </pre>
                          </details>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Brain className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>暂无智能体任务</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
