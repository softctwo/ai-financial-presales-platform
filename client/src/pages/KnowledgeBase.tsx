import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  BookOpen, 
  Search, 
  Plus, 
  FileText, 
  Download,
  Tag,
  Star,
  Filter,
  ArrowLeft
} from "lucide-react";
import { useLocation } from "wouter";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function KnowledgeBase() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const [newKnowledge, setNewKnowledge] = useState({
    title: "",
    type: "regulation",
    category: "",
    description: "",
    content: "",
    tags: [] as string[],
    author: "",
    fileUrl: "",
    fileSize: ""
  });

  const { data, isLoading } = useQuery({
    queryKey: ["/api/knowledge"],
    refetchInterval: 30000, // 每30秒刷新
  });

  const knowledge = data?.knowledge || [];

  // 过滤知识库
  const filteredKnowledge = knowledge.filter((item: any) => {
    const matchesSearch = !searchTerm || 
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.tags?.some((tag: string) => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesType = filterType === "all" || item.type === filterType;
    const matchesCategory = filterCategory === "all" || item.category === filterCategory;

    return matchesSearch && matchesType && matchesCategory;
  });

  const getTypeText = (type: string) => {
    const types: Record<string, string> = {
      "regulation": "监管政策",
      "practice": "最佳实践",
      "template": "文档模板",
      "case": "案例分析"
    };
    return types[type] || type;
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      "regulation": "bg-blue-500",
      "practice": "bg-green-500",
      "template": "bg-purple-500",
      "case": "bg-orange-500"
    };
    return colors[type] || "bg-gray-500";
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="text-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">加载知识库...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* 返回按钮 */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          onClick={() => setLocation("/dashboard")}
          data-testid="button-back-dashboard"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          返回仪表板
        </Button>
      </div>

      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold mb-2">知识库</h1>
          <p className="text-muted-foreground">
            监管政策、最佳实践、文档模板和案例分析
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="button-add-knowledge">
              <Plus className="w-4 h-4" />
              添加知识
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>添加知识库条目</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">标题 *</Label>
                <Input
                  id="title"
                  placeholder="输入知识库条目标题"
                  value={newKnowledge.title}
                  onChange={(e) => setNewKnowledge(prev => ({...prev, title: e.target.value}))}
                  data-testid="input-knowledge-title"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">类型 *</Label>
                  <Select value={newKnowledge.type} onValueChange={(value) => 
                    setNewKnowledge(prev => ({...prev, type: value}))
                  }>
                    <SelectTrigger data-testid="select-knowledge-type">
                      <SelectValue placeholder="选择类型" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="regulation">监管政策</SelectItem>
                      <SelectItem value="practice">最佳实践</SelectItem>
                      <SelectItem value="template">文档模板</SelectItem>
                      <SelectItem value="case">案例分析</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">分类 *</Label>
                  <Input
                    id="category"
                    placeholder="例如：银行监管、数据治理"
                    value={newKnowledge.category}
                    onChange={(e) => setNewKnowledge(prev => ({...prev, category: e.target.value}))}
                    data-testid="input-knowledge-category"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">简要描述 *</Label>
                <Textarea
                  id="description"
                  placeholder="简要描述此条目的内容"
                  value={newKnowledge.description}
                  onChange={(e) => setNewKnowledge(prev => ({...prev, description: e.target.value}))}
                  rows={3}
                  data-testid="textarea-knowledge-description"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="content">详细内容 *</Label>
                <Textarea
                  id="content"
                  placeholder="输入详细内容（支持Markdown格式）"
                  value={newKnowledge.content}
                  onChange={(e) => setNewKnowledge(prev => ({...prev, content: e.target.value}))}
                  rows={8}
                  data-testid="textarea-knowledge-content"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="author">作者</Label>
                <Input
                  id="author"
                  placeholder="输入作者姓名"
                  value={newKnowledge.author}
                  onChange={(e) => setNewKnowledge(prev => ({...prev, author: e.target.value}))}
                  data-testid="input-knowledge-author"
                />
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  取消
                </Button>
                <Button 
                  onClick={() => {
                    if (!newKnowledge.title || !newKnowledge.category || !newKnowledge.description || !newKnowledge.content) {
                      toast({
                        title: "请填写必填字段",
                        description: "标题、分类、描述和内容为必填项",
                        variant: "destructive"
                      });
                      return;
                    }
                    toast({
                      title: "功能开发中",
                      description: "知识库添加功能即将上线",
                    });
                    setIsAddDialogOpen(false);
                  }}
                  data-testid="button-submit-knowledge"
                >
                  添加
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* 搜索和过滤 */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="搜索标题、描述或标签..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-knowledge"
              />
            </div>
            <div className="flex gap-2">
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[150px]" data-testid="select-filter-type">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部类型</SelectItem>
                  <SelectItem value="regulation">监管政策</SelectItem>
                  <SelectItem value="practice">最佳实践</SelectItem>
                  <SelectItem value="template">文档模板</SelectItem>
                  <SelectItem value="case">案例分析</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 知识库列表 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredKnowledge.length > 0 ? (
          filteredKnowledge.map((item: any) => (
            <Card key={item.id} className="hover-elevate active-elevate-2" data-testid={`card-knowledge-${item.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between mb-2">
                  <div className={`${getTypeColor(item.type)} w-1 h-full absolute left-0 top-0 rounded-l-lg`}></div>
                  <div className="flex-1">
                    <Badge variant="secondary" className="mb-2">
                      {getTypeText(item.type)}
                    </Badge>
                    <CardTitle className="text-lg">{item.title}</CardTitle>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {item.description}
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Tag className="w-3 h-3" />
                    <span>{item.category}</span>
                  </div>

                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {item.tags.slice(0, 3).map((tag: string, idx: number) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      {item.downloads !== undefined && (
                        <span className="flex items-center gap-1">
                          <Download className="w-3 h-3" />
                          {item.downloads}
                        </span>
                      )}
                      {item.rating !== undefined && (
                        <span className="flex items-center gap-1">
                          <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                          {item.rating}
                        </span>
                      )}
                    </div>
                    <Button variant="outline" size="sm">
                      查看详情
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full">
            <Card>
              <CardContent className="p-12 text-center">
                <BookOpen className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                <h3 className="text-lg font-medium mb-2">
                  {searchTerm || filterType !== "all" ? "未找到匹配的知识" : "知识库为空"}
                </h3>
                <p className="text-muted-foreground mb-4">
                  {searchTerm || filterType !== "all" 
                    ? "尝试调整搜索条件或过滤器" 
                    : "开始添加监管政策、最佳实践和文档模板"}
                </p>
                {!searchTerm && filterType === "all" && (
                  <Button onClick={() => setIsAddDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    添加知识
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
