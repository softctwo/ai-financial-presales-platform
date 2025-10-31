import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import Header from "@/components/Header";

// Import pages
import Dashboard from "@/pages/Dashboard";
import AgentCardExample from "@/components/examples/AgentCard";
import ClientRequirementForm from "@/components/ClientRequirementForm";
import ProjectTimelineExample from "@/components/examples/ProjectTimeline";
import KnowledgeBase from "@/pages/KnowledgeBase";
import RagKnowledge from "@/pages/RagKnowledge";
import CostEstimatorExample from "@/components/examples/CostEstimator";
import ProjectProgress from "@/pages/ProjectProgress";
import SystemAdmin from "@/pages/SystemAdmin";

// Navigation component
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  Calendar, 
  BookOpen, 
  Calculator,
  Brain,
  Zap
} from "lucide-react";

function Navigation() {
  const [location] = useLocation();
  
  const navItems = [
    { path: "/", label: "协作控制台", icon: LayoutDashboard, description: "多智能体协作状态总览" },
    { path: "/agents", label: "智能体监控", icon: Brain, description: "查看各智能体实时状态" },
    { path: "/requirements", label: "需求录入", icon: FileText, description: "客户需求分析与录入" },
    { path: "/timeline", label: "项目时间线", icon: Calendar, description: "项目进度与里程碑" },
    { path: "/knowledge", label: "知识库", icon: BookOpen, description: "监管政策与最佳实践" },
    { path: "/cost", label: "成本估算", icon: Calculator, description: "智能成本分析与ROI" }
  ];

  return (
    <Card className="m-6">
      <CardContent className="p-6">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-3 mb-2">
            <Zap className="w-8 h-8 text-primary" />
            <h2 className="text-2xl font-bold">智能金融售前辅助平台</h2>
          </div>
          <p className="text-muted-foreground">
            通过6个AI智能体协作，将金融监管报送咨询项目交付时间从2-3周缩短至1-2天
          </p>
          <Badge variant="secondary" className="mt-2">
            AI-Powered Financial Pre-sales Platform
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path;
            
            return (
              <Link key={item.path} href={item.path}>
                <Card className={`hover-elevate cursor-pointer transition-all duration-200 ${
                  isActive ? 'border-primary shadow-md' : ''
                }`}>
                  <CardContent className="p-6 text-center">
                    <Icon className={`w-8 h-8 mx-auto mb-3 ${
                      isActive ? 'text-primary' : 'text-muted-foreground'
                    }`} />
                    <h3 className="font-semibold mb-1">{item.label}</h3>
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-900">
          <div className="flex items-center gap-3 mb-2">
            <Brain className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-blue-900 dark:text-blue-100">六大AI智能体</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
            <Badge variant="outline" className="justify-start">业务分析智能体</Badge>
            <Badge variant="outline" className="justify-start">方案设计智能体</Badge>
            <Badge variant="outline" className="justify-start">成本估算智能体</Badge>
            <Badge variant="outline" className="justify-start">文档生成智能体</Badge>
            <Badge variant="outline" className="justify-start">项目管理智能体</Badge>
            <Badge variant="outline" className="justify-start">市场情报智能体</Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/agents" component={AgentCardExample} />
      <Route path="/requirements" component={ClientRequirementForm} />
      <Route path="/project/:id" component={ProjectProgress} />
      <Route path="/timeline" component={ProjectTimelineExample} />
      <Route path="/knowledge" component={RagKnowledge} />
      <Route path="/knowledge/old" component={KnowledgeBase} />
      <Route path="/cost" component={CostEstimatorExample} />
      <Route path="/admin" component={SystemAdmin} />
      <Route component={Navigation} />
    </Switch>
  );
}

export default function App() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider style={style as React.CSSProperties}>
          <div className="flex h-screen w-full">
            <AppSidebar />
            <div className="flex flex-col flex-1 overflow-hidden">
              <header className="flex items-center justify-between p-3 border-b">
                <SidebarTrigger data-testid="button-sidebar-toggle" />
                <Header />
              </header>
              <main className="flex-1 overflow-auto">
                <Router />
              </main>
            </div>
          </div>
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
