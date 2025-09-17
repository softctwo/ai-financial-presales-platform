import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Brain, Clock, CheckCircle, AlertCircle, PlayCircle, Pause } from "lucide-react";
import { useState } from "react";

interface AgentCardProps {
  agent: {
    id: string;
    name: string;
    type: string;
    status: "idle" | "working" | "completed" | "error";
    progress: number;
    currentTask?: string;
    lastOutput?: string;
    metrics: {
      tasksCompleted: number;
      avgResponseTime: string;
      successRate: number;
    };
  };
}

export default function AgentCard({ agent }: AgentCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "working": return "bg-blue-500";
      case "completed": return "bg-green-500";
      case "error": return "bg-red-500";
      default: return "bg-gray-500";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "working": return <PlayCircle className="w-4 h-4" />;
      case "completed": return <CheckCircle className="w-4 h-4" />;
      case "error": return <AlertCircle className="w-4 h-4" />;
      default: return <Pause className="w-4 h-4" />;
    }
  };

  return (
    <Card className="hover-elevate transition-all duration-200" data-testid={`card-agent-${agent.id}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex items-center space-x-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary text-primary-foreground">
              <Brain className="w-4 h-4" />
            </AvatarFallback>
          </Avatar>
          <div>
            <CardTitle className="text-sm font-medium">{agent.name}</CardTitle>
            <p className="text-xs text-muted-foreground">{agent.type}</p>
          </div>
        </div>
        <Badge 
          variant="secondary" 
          className={`${getStatusColor(agent.status)} text-white flex items-center gap-1`}
          data-testid={`badge-status-${agent.id}`}
        >
          {getStatusIcon(agent.status)}
          {agent.status}
        </Badge>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {agent.status === "working" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">{agent.progress}%</span>
            </div>
            <Progress value={agent.progress} className="h-2" data-testid={`progress-${agent.id}`} />
            {agent.currentTask && (
              <p className="text-sm text-foreground bg-muted p-2 rounded-md">
                {agent.currentTask}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">任务完成</p>
            <p className="text-sm font-medium" data-testid={`text-completed-${agent.id}`}>
              {agent.metrics.tasksCompleted}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">响应时间</p>
            <p className="text-sm font-medium">{agent.metrics.avgResponseTime}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">成功率</p>
            <p className="text-sm font-medium">{agent.metrics.successRate}%</p>
          </div>
        </div>

        {agent.lastOutput && (
          <div className="space-y-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-full justify-between"
              data-testid={`button-expand-${agent.id}`}
            >
              <span className="flex items-center gap-2">
                <Clock className="w-3 h-3" />
                最新输出
              </span>
              <span className="text-xs">{isExpanded ? "收起" : "展开"}</span>
            </Button>
            
            {isExpanded && (
              <div className="text-sm p-3 bg-card border rounded-md">
                <p className="text-muted-foreground">{agent.lastOutput}</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}