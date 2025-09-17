import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  PlayCircle,
  Users,
  Calendar,
  FileText
} from "lucide-react";

interface TimelineItem {
  id: string;
  title: string;
  description: string;
  status: "completed" | "in-progress" | "pending" | "blocked";
  startDate: string;
  endDate: string;
  progress: number;
  assignedAgents: string[];
  dependencies?: string[];
  deliverables: string[];
}

interface ProjectTimelineProps {
  project: {
    id: string;
    name: string;
    client: string;
    timeline: TimelineItem[];
  };
}

export default function ProjectTimeline({ project }: ProjectTimelineProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed": return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "in-progress": return <PlayCircle className="w-4 h-4 text-blue-500" />;
      case "blocked": return <AlertCircle className="w-4 h-4 text-red-500" />;
      default: return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-500";
      case "in-progress": return "bg-blue-500";
      case "blocked": return "bg-red-500";
      default: return "bg-gray-500";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "completed": return "已完成";
      case "in-progress": return "进行中";
      case "blocked": return "受阻";
      default: return "待开始";
    }
  };

  return (
    <Card className="max-w-6xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          项目时间线 - {project.name}
        </CardTitle>
        <p className="text-sm text-muted-foreground">客户：{project.client}</p>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="relative">
          {/* Timeline Line */}
          <div className="absolute left-4 top-0 bottom-0 w-px bg-border"></div>
          
          {project.timeline.map((item, index) => (
            <div key={item.id} className="relative flex items-start space-x-4 pb-8">
              {/* Timeline Node */}
              <div className={`relative z-10 flex items-center justify-center w-8 h-8 ${getStatusColor(item.status)} rounded-full`}>
                {getStatusIcon(item.status)}
              </div>

              {/* Timeline Content */}
              <div className="flex-1 min-w-0">
                <Card className="hover-elevate" data-testid={`card-timeline-${item.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-sm">{item.title}</h3>
                      <Badge variant="secondary" className="text-xs">
                        {getStatusText(item.status)}
                      </Badge>
                    </div>
                    
                    <p className="text-sm text-muted-foreground mb-3">
                      {item.description}
                    </p>

                    {/* Progress Bar */}
                    {item.status === "in-progress" && (
                      <div className="mb-3">
                        <div className="flex justify-between text-xs mb-1">
                          <span>进度</span>
                          <span>{item.progress}%</span>
                        </div>
                        <Progress value={item.progress} className="h-2" />
                      </div>
                    )}

                    {/* Timeline Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3 h-3" />
                          <span className="text-muted-foreground">时间:</span>
                          <span>{item.startDate} - {item.endDate}</span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Users className="w-3 h-3" />
                          <span className="text-muted-foreground">智能体:</span>
                          <div className="flex gap-1 flex-wrap">
                            {item.assignedAgents.map((agent, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {agent}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-start gap-2">
                          <FileText className="w-3 h-3 mt-0.5" />
                          <div className="flex-1">
                            <span className="text-muted-foreground">交付物:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {item.deliverables.map((deliverable, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {deliverable}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>

                        {item.dependencies && item.dependencies.length > 0 && (
                          <div className="flex items-center gap-2">
                            <AlertCircle className="w-3 h-3" />
                            <span className="text-muted-foreground">依赖:</span>
                            <span className="text-xs">{item.dependencies.join(", ")}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 mt-3">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        data-testid={`button-view-details-${item.id}`}
                      >
                        查看详情
                      </Button>
                      {item.status === "in-progress" && (
                        <Button 
                          variant="outline" 
                          size="sm"
                          data-testid={`button-view-progress-${item.id}`}
                        >
                          实时进度
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}