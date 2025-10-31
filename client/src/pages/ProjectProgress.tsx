import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  Brain, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  PlayCircle,
  FileText,
  ArrowLeft,
  RefreshCw,
  Download
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function ProjectProgress() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [viewDetailDialog, setViewDetailDialog] = useState<{ open: boolean; content: any; format: "json" | "markdown" | null }>({
    open: false,
    content: null,
    format: null
  });
  
  const { data, isLoading, refetch } = useQuery({
    queryKey: [`/api/projects/${id}`],
    refetchInterval: 3000, // 每3秒刷新一次
  });

  // 智能体迭代优化mutation
  const iterateTaskMutation = useMutation({
    mutationFn: async (taskId: number) => {
      return await apiRequest(`/api/tasks/${taskId}/iterate`, {
        method: "POST"
      });
    },
    onSuccess: () => {
      toast({
        title: "迭代优化已启动",
        description: "智能体正在重新执行，请稍候...",
      });
      // 刷新项目数据
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${id}`] });
    },
    onError: (error: any) => {
      toast({
        title: "迭代优化失败",
        description: error.message || "启动迭代任务时发生错误",
        variant: "destructive",
      });
    }
  });

  // 行业类型映射
  const getIndustryLabel = (industry: string): string => {
    const industryMap: Record<string, string> = {
      'banking': '银行业',
      'insurance': '保险业',
      'securities': '证券业',
      'trust': '信托业',
      'funds': '基金业',
      'other': '其他金融机构'
    };
    return industryMap[industry] || industry;
  };

  // 监管类型映射
  const getRegulatoryTypeLabel = (type: string): string => {
    const typeMap: Record<string, string> = {
      'cbrc': '国家金融监管总局监管报送',
      'pboc': '央行监管报送',
      'csrc': '证监会监管报送',
      'multiple': '多监管机构报送',
      'custom': '定制监管方案'
    };
    return typeMap[type] || type;
  };

  // 时间要求映射
  const getTimelineLabel = (timeline: string): string => {
    const timelineMap: Record<string, string> = {
      'urgent': '1-2周（紧急）',
      'standard': '1个月（标准）',
      'extended': '3个月（充足）',
      'flexible': '时间灵活'
    };
    return timelineMap[timeline] || timeline;
  };

  // 格式化预算显示
  const formatBudget = (budget: string): string => {
    if (!budget) return '';
    // 如果预算已经包含"万元"或"元"，直接返回
    if (budget.includes('万元') || budget.includes('元')) {
      return budget;
    }
    // 否则添加"万元"单位
    return `${budget}万元`;
  };

  // 将JSON对象转换为Markdown格式的辅助函数
  const convertJsonToMarkdown = (obj: any, level: number = 0): string => {
    if (!obj) return "";
    
    let markdown = "";
    const indent = "  ".repeat(level);
    
    if (Array.isArray(obj)) {
      obj.forEach((item, index) => {
        if (typeof item === "object" && item !== null) {
          markdown += `${indent}- **项目 ${index + 1}**:\n`;
          markdown += convertJsonToMarkdown(item, level + 1);
        } else {
          markdown += `${indent}- ${item}\n`;
        }
      });
    } else if (typeof obj === "object" && obj !== null) {
      Object.entries(obj).forEach(([key, value]) => {
        const friendlyKey = key
          .replace(/([A-Z])/g, ' $1')
          .replace(/^./, (str) => str.toUpperCase())
          .trim();
        
        if (Array.isArray(value)) {
          if (value.length > 0) {
            markdown += `${indent}**${friendlyKey}**:\n`;
            markdown += convertJsonToMarkdown(value, level + 1);
          }
        } else if (typeof value === "object" && value !== null) {
          markdown += `${indent}**${friendlyKey}**:\n`;
          markdown += convertJsonToMarkdown(value, level + 1);
        } else {
          markdown += `${indent}**${friendlyKey}**: ${value}\n`;
        }
      });
    } else {
      markdown += `${indent}${obj}\n`;
    }
    
    return markdown;
  };

  // 导出文档功能
  const exportDocuments = (format: "json" | "markdown") => {
    if (!data) return;

    const { project, requirement, tasks } = data;

    if (format === "json") {
      // 导出为JSON
      const exportData = {
        project: {
          name: project.name,
          clientName: project.clientName,
          industry: project.industry,
          regulatoryType: project.regulatoryType,
          status: project.status
        },
        requirement: {
          description: requirement.description,
          budget: requirement.budget,
          timeline: requirement.timeline,
          tags: requirement.tags
        },
        agentOutputs: tasks.map((task: any) => ({
          agentType: task.agentType,
          status: task.status,
          outputs: task.outputs
        }))
      };

      const jsonString = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name.replace(/\s+/g, '_')}_${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "导出成功",
        description: "项目数据已导出为JSON格式"
      });
    } else if (format === "markdown") {
      // 导出为Markdown
      let markdown = `# ${project.name}\n\n`;
      markdown += `**客户名称**: ${project.clientName}\n`;
      markdown += `**行业类型**: ${project.industry}\n`;
      markdown += `**监管类型**: ${project.regulatoryType}\n`;
      markdown += `**项目状态**: ${project.status}\n\n`;
      
      markdown += `## 需求描述\n\n${requirement.description}\n\n`;
      if (requirement.budget) markdown += `**预算**: ${requirement.budget}\n`;
      if (requirement.timeline) markdown += `**时间**: ${requirement.timeline}\n\n`;

      markdown += `## 智能体协作结果\n\n`;
      
      tasks.forEach((task: any) => {
        const agentName = getAgentName(task.agentType);
        markdown += `### ${agentName}\n\n`;
        markdown += `**状态**: ${getStatusText(task.status)}\n`;
        markdown += `**进度**: ${task.progress || 0}%\n\n`;

        if (task.outputs && task.outputs.length > 0) {
          task.outputs.forEach((output: any) => {
            markdown += `#### ${output.outputType}\n\n`;
            if (output.summary) {
              markdown += `${output.summary}\n\n`;
            }
            // 将JSON内容转换为可读的Markdown格式
            if (output.content) {
              markdown += convertJsonToMarkdown(output.content) + "\n";
            }
          });
        }
      });

      const blob = new Blob([markdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name.replace(/\s+/g, '_')}_${Date.now()}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "导出成功",
        description: "项目文档已导出为Markdown格式"
      });
    }
  };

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
          <Button variant="outline" size="icon" onClick={() => refetch()} data-testid="button-refresh">
            <RefreshCw className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => exportDocuments("json")} data-testid="button-export-json">
              <Download className="w-4 h-4 mr-2" />
              导出JSON
            </Button>
            <Button variant="outline" onClick={() => exportDocuments("markdown")} data-testid="button-export-markdown">
              <Download className="w-4 h-4 mr-2" />
              导出Markdown
            </Button>
            {project.documentUrl ? (
              <Button 
                variant="outline" 
                onClick={() => window.open(project.documentUrl, '_blank')} 
                data-testid="button-export-word"
              >
                <Download className="w-4 h-4 mr-2" />
                导出Word
              </Button>
            ) : (
              <Button 
                variant="outline" 
                disabled
                data-testid="button-export-word-disabled"
                title="Word文档生成中，请等待所有智能体完成"
              >
                <Download className="w-4 h-4 mr-2" />
                导出Word
              </Button>
            )}
          </div>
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
              <span className="font-medium">{getIndustryLabel(project.industry)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">监管类型：</span>
              <span className="font-medium">{getRegulatoryTypeLabel(project.regulatoryType)}</span>
            </div>
            {requirement?.budget && (
              <div>
                <span className="text-muted-foreground">预算：</span>
                <span className="font-medium">{formatBudget(requirement.budget)}</span>
              </div>
            )}
            {requirement?.timeline && (
              <div>
                <span className="text-muted-foreground">时间：</span>
                <span className="font-medium">{getTimelineLabel(requirement.timeline)}</span>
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
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{task.progress || 0}%</Badge>
                      {task.status === "completed" && task.outputs && task.outputs.length > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => iterateTaskMutation.mutate(task.id)}
                          disabled={iterateTaskMutation.isPending}
                          data-testid={`button-iterate-${task.id}`}
                        >
                          <RefreshCw className={`w-3 h-3 mr-1 ${iterateTaskMutation.isPending ? "animate-spin" : ""}`} />
                          {iterateTaskMutation.isPending ? "正在启动..." : "迭代优化"}
                        </Button>
                      )}
                    </div>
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
                          <div className="mt-2 flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setViewDetailDialog({ open: true, content: output.content, format: "json" })}
                              data-testid={`button-view-json-${output.id}`}
                            >
                              查看JSON详情
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setViewDetailDialog({ open: true, content: output.content, format: "markdown" })}
                              data-testid={`button-view-markdown-${output.id}`}
                            >
                              查看Markdown详情
                            </Button>
                          </div>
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

      {/* 查看详情Dialog */}
      <Dialog open={viewDetailDialog.open} onOpenChange={(open) => setViewDetailDialog({ ...viewDetailDialog, open })}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {viewDetailDialog.format === "json" ? "JSON详情" : "Markdown详情"}
            </DialogTitle>
            <DialogDescription>
              {viewDetailDialog.format === "json" 
                ? "以JSON格式查看智能体输出的完整内容" 
                : "以Markdown格式查看智能体输出的格式化内容"}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            {viewDetailDialog.format === "json" ? (
              <pre className="text-xs overflow-auto p-4 bg-muted rounded-md">
                {JSON.stringify(viewDetailDialog.content, null, 2)}
              </pre>
            ) : (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <div className="whitespace-pre-wrap text-sm" 
                  dangerouslySetInnerHTML={{ 
                    __html: convertJsonToMarkdown(viewDetailDialog.content)
                      .replace(/\n/g, '<br/>')
                      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                  }} 
                />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
