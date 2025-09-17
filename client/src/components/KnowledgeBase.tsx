import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  BookOpen, 
  FileText, 
  Users, 
  Clock,
  Tag,
  Download,
  Eye,
  Star
} from "lucide-react";
import { useState } from "react";

interface KnowledgeItem {
  id: string;
  title: string;
  type: "regulation" | "practice" | "template" | "case";
  category: string;
  description: string;
  tags: string[];
  author: string;
  lastUpdated: string;
  downloads: number;
  rating: number;
  size?: string;
}

export default function KnowledgeBase() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // TODO: Replace with real data from backend
  const knowledgeItems: KnowledgeItem[] = [
    {
      id: "kb-001",
      title: "银保监会监管报送最新要求指南",
      type: "regulation",
      category: "监管政策",
      description: "详细解读2024年银保监会发布的最新监管报送要求，包括数据质量、报送频率、合规检查等关键内容",
      tags: ["银保监会", "监管报送", "合规要求", "数据质量"],
      author: "监管政策团队",
      lastUpdated: "2024-01-10",
      downloads: 156,
      rating: 4.8,
      size: "2.3 MB"
    },
    {
      id: "kb-002", 
      title: "证券公司风险管理最佳实践",
      type: "practice",
      category: "最佳实践",
      description: "总结多家头部证券公司在风险管理方面的成功经验，包括风险识别、评估、控制和监控的完整流程",
      tags: ["证券公司", "风险管理", "最佳实践", "内控制度"],
      author: "资深顾问",
      lastUpdated: "2024-01-08",
      downloads: 203,
      rating: 4.9,
      size: "3.1 MB"
    },
    {
      id: "kb-003",
      title: "监管报送技术方案模板",
      type: "template", 
      category: "方案模板",
      description: "标准化的监管报送技术方案模板，包含系统架构、数据流程、安全措施等核心内容，可直接用于客户项目",
      tags: ["技术方案", "模板", "系统架构", "数据流程"],
      author: "技术团队",
      lastUpdated: "2024-01-05",
      downloads: 89,
      rating: 4.6,
      size: "1.8 MB"
    },
    {
      id: "kb-004",
      title: "某大型银行监管报送项目案例",
      type: "case",
      category: "项目案例",
      description: "详细记录某国有大型银行监管报送系统建设的完整过程，包括需求分析、方案设计、实施部署等各个阶段",
      tags: ["银行", "项目案例", "监管报送", "系统建设"],
      author: "项目经理",
      lastUpdated: "2024-01-03",
      downloads: 134,
      rating: 4.7,
      size: "4.2 MB"
    }
  ];

  const categories = [
    { id: "all", name: "全部", count: knowledgeItems.length },
    { id: "regulation", name: "监管政策", count: knowledgeItems.filter(item => item.category === "监管政策").length },
    { id: "practice", name: "最佳实践", count: knowledgeItems.filter(item => item.category === "最佳实践").length },
    { id: "template", name: "方案模板", count: knowledgeItems.filter(item => item.category === "方案模板").length },
    { id: "case", name: "项目案例", count: knowledgeItems.filter(item => item.category === "项目案例").length }
  ];

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "regulation": return <FileText className="w-4 h-4 text-blue-500" />;
      case "practice": return <BookOpen className="w-4 h-4 text-green-500" />;
      case "template": return <FileText className="w-4 h-4 text-purple-500" />;
      case "case": return <Users className="w-4 h-4 text-orange-500" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  const filteredItems = knowledgeItems.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === "all" || item.category === categories.find(c => c.id === selectedCategory)?.name;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            知识库管理
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            监管政策、最佳实践、项目经验的集中管理与智能检索
          </p>
        </CardHeader>
        
        <CardContent>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="搜索知识库内容、标签或作者..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-knowledge-search"
              />
            </div>
            <Button variant="outline" data-testid="button-advanced-search">
              高级搜索
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar - Categories */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">分类筛选</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {categories.map((category) => (
                <Button
                  key={category.id}
                  variant={selectedCategory === category.id ? "secondary" : "ghost"}
                  className="w-full justify-between"
                  onClick={() => setSelectedCategory(category.id)}
                  data-testid={`button-category-${category.id}`}
                >
                  <span>{category.name}</span>
                  <Badge variant="outline" className="ml-2">
                    {category.count}
                  </Badge>
                </Button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3">
          <div className="space-y-4">
            {filteredItems.map((item) => (
              <Card key={item.id} className="hover-elevate" data-testid={`card-knowledge-${item.id}`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3">
                        {getTypeIcon(item.type)}
                        <h3 className="font-semibold text-lg">{item.title}</h3>
                        <Badge variant="outline">{item.category}</Badge>
                      </div>
                      
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        {item.description}
                      </p>

                      <div className="flex flex-wrap gap-1">
                        {item.tags.map((tag, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            <Tag className="w-3 h-3 mr-1" />
                            {tag}
                          </Badge>
                        ))}
                      </div>

                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {item.author}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {item.lastUpdated}
                        </div>
                        <div className="flex items-center gap-1">
                          <Download className="w-3 h-3" />
                          {item.downloads} 次下载
                        </div>
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                          {item.rating}
                        </div>
                        {item.size && (
                          <span className="text-xs bg-muted px-2 py-1 rounded">
                            {item.size}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        data-testid={`button-preview-${item.id}`}
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        预览
                      </Button>
                      <Button 
                        size="sm"
                        data-testid={`button-download-${item.id}`}
                      >
                        <Download className="w-3 h-3 mr-1" />
                        下载
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {filteredItems.length === 0 && (
              <Card>
                <CardContent className="p-12 text-center">
                  <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">未找到相关内容</h3>
                  <p className="text-muted-foreground">
                    请尝试其他搜索关键词或调整筛选条件
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}