import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  FileText,
  BookOpen,
  Settings,
  Home,
  Brain,
  Sparkles,
  TrendingUp,
  Zap,
  Shield,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const coreItems = [
  {
    title: "仪表板",
    url: "/dashboard",
    icon: LayoutDashboard,
    description: "总览与数据",
  },
  {
    title: "需求录入",
    url: "/requirements",
    icon: FileText,
    description: "客户需求分析",
  },
  {
    title: "智能体协作",
    url: "/agents",
    icon: Brain,
    description: "AI智能体监控",
    badge: "6个",
  },
];

const resourceItems = [
  {
    title: "智能知识库",
    url: "/knowledge",
    icon: BookOpen,
    description: "RAG文档检索",
    badge: "AI",
  },
];

const systemItems = [
  {
    title: "系统管理",
    url: "/admin",
    icon: Settings,
    description: "配置与设置",
  },
];

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar>
      <SidebarHeader className="border-b p-4 bg-gradient-to-br from-primary/5 to-primary/10">
        <Link href="/dashboard" className="block">
          <div className="flex items-center gap-3 mb-2">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 rounded-lg blur-sm"></div>
              <div className="relative bg-primary rounded-lg p-2">
                <Zap className="w-5 h-5 text-primary-foreground" />
              </div>
            </div>
            <div className="flex-1">
              <h1 className="text-sm font-bold leading-tight">智能金融售前</h1>
              <h2 className="text-sm font-bold leading-tight">辅助平台</h2>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">AI Pre-sales Platform</p>
            <Badge variant="secondary" className="text-xs px-1.5 py-0">
              <Sparkles className="w-2.5 h-2.5 mr-1" />
              AI
            </Badge>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground px-3 py-2">
            核心功能
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {coreItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url} className="group">
                    <Link href={item.url} data-testid={`sidebar-link-${item.url}`}>
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <item.icon className="shrink-0 transition-transform group-hover:scale-110" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium truncate">{item.title}</span>
                            {item.badge && (
                              <Badge variant="outline" className="text-xs px-1 py-0 h-4">
                                {item.badge}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">{item.description}</p>
                        </div>
                      </div>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <Separator className="my-2" />

        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground px-3 py-2">
            知识资源
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {resourceItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url} className="group">
                    <Link href={item.url} data-testid={`sidebar-link-${item.url}`}>
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <item.icon className="shrink-0 transition-transform group-hover:scale-110" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium truncate">{item.title}</span>
                            {item.badge && (
                              <Badge variant="outline" className="text-xs px-1 py-0 h-4 bg-primary/10 border-primary/20">
                                {item.badge}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">{item.description}</p>
                        </div>
                      </div>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <Separator className="my-2" />

        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground px-3 py-2">
            系统设置
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {systemItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url} className="group">
                    <Link href={item.url} data-testid={`sidebar-link-${item.url}`}>
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <item.icon className="shrink-0 transition-transform group-hover:scale-110" />
                        <div className="flex-1 min-w-0">
                          <span className="font-medium truncate">{item.title}</span>
                          <p className="text-xs text-muted-foreground truncate">{item.description}</p>
                        </div>
                      </div>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t p-4 bg-muted/30">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-muted-foreground">系统运行正常</span>
            </div>
            <Badge variant="outline" className="text-xs px-1.5 py-0 h-4">
              <Shield className="w-2.5 h-2.5 mr-1" />
              v1.0
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground text-center">
            © 2025 智能金融售前辅助平台
          </p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
