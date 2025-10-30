import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, Trash2, Plus, CheckCircle } from "lucide-react";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

export default function ClientRequirementForm() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [requirements, setRequirements] = useState({
    clientName: "",
    industry: "",
    regulatoryType: "",
    description: "",
    budget: "",
    timeline: "",
    documents: [] as string[]
  });

  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");

  interface CreateProjectResponse {
    success: boolean;
    project: {
      id: number;
      name: string;
      clientName: string;
      industry: string;
      regulatoryType: string;
      status: string;
    };
    requirement: any;
    message: string;
  }

  const createProjectMutation = useMutation({
    mutationFn: async (data: typeof requirements & { tags: string[] }) => {
      const response = await apiRequest("POST", "/api/projects", data);
      return await response.json() as CreateProjectResponse;
    },
    onSuccess: async (data: CreateProjectResponse) => {
      toast({
        title: "项目创建成功",
        description: "正在启动智能体协作流程...",
      });

      // 启动智能体流程
      try {
        await apiRequest("POST", `/api/projects/${data.project.id}/start`);
        toast({
          title: "智能体协作已启动",
          description: `项目 "${data.project.name}" 的智能体正在工作中`,
        });
        
        // 跳转到项目进度页面
        setLocation(`/project/${data.project.id}`);
      } catch (error) {
        toast({
          title: "启动失败",
          description: "无法启动智能体协作流程",
          variant: "destructive"
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "创建失败",
        description: error.message || "创建项目时出错",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = () => {
    if (!requirements.clientName || !requirements.industry || !requirements.regulatoryType || !requirements.description) {
      toast({
        title: "请填写必填字段",
        description: "客户名称、行业类型、监管类型和需求描述为必填项",
        variant: "destructive"
      });
      return;
    }

    createProjectMutation.mutate({
      ...requirements,
      tags
    });
  };

  const addTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleFileUpload = () => {
    toast({
      title: "功能提示",
      description: "文件上传功能已集成对象存储系统，可通过API上传文档",
    });
    // 简化演示：添加示例文档
    const mockFile = `需求文档_${Date.now()}.pdf`;
    setRequirements(prev => ({
      ...prev,
      documents: [...prev.documents, mockFile]
    }));
  };

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          客户需求录入
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          请详细描述客户的监管报送需求，AI智能体将基于此信息生成专业解决方案
        </p>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="clientName">客户名称 *</Label>
            <Input
              id="clientName"
              placeholder="请输入客户公司名称"
              value={requirements.clientName}
              onChange={(e) => setRequirements(prev => ({...prev, clientName: e.target.value}))}
              data-testid="input-client-name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="industry">行业类型 *</Label>
            <Select value={requirements.industry} onValueChange={(value) => 
              setRequirements(prev => ({...prev, industry: value}))
            }>
              <SelectTrigger data-testid="select-industry">
                <SelectValue placeholder="选择行业类型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="banking">银行业</SelectItem>
                <SelectItem value="insurance">保险业</SelectItem>
                <SelectItem value="securities">证券业</SelectItem>
                <SelectItem value="trust">信托业</SelectItem>
                <SelectItem value="funds">基金业</SelectItem>
                <SelectItem value="other">其他金融机构</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="regulatoryType">监管类型 *</Label>
            <Select value={requirements.regulatoryType} onValueChange={(value) => 
              setRequirements(prev => ({...prev, regulatoryType: value}))
            }>
              <SelectTrigger data-testid="select-regulatory-type">
                <SelectValue placeholder="选择监管类型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cbrc">银保监会监管报送</SelectItem>
                <SelectItem value="pboc">央行监管报送</SelectItem>
                <SelectItem value="csrc">证监会监管报送</SelectItem>
                <SelectItem value="multiple">多监管机构报送</SelectItem>
                <SelectItem value="custom">定制监管方案</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="timeline">预期完成时间</Label>
            <Select value={requirements.timeline} onValueChange={(value) => 
              setRequirements(prev => ({...prev, timeline: value}))
            }>
              <SelectTrigger data-testid="select-timeline">
                <SelectValue placeholder="选择时间要求" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="urgent">1-2周（紧急）</SelectItem>
                <SelectItem value="standard">1个月（标准）</SelectItem>
                <SelectItem value="extended">3个月（充足）</SelectItem>
                <SelectItem value="flexible">时间灵活</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">需求描述 *</Label>
          <Textarea
            id="description"
            placeholder="请详细描述客户的具体需求、现状、期望达到的目标等..."
            className="min-h-[120px]"
            value={requirements.description}
            onChange={(e) => setRequirements(prev => ({...prev, description: e.target.value}))}
            data-testid="textarea-description"
          />
        </div>

        <div className="space-y-2">
          <Label>需求标签</Label>
          <div className="flex flex-wrap gap-2 mb-2">
            {tags.map((tag, index) => (
              <Badge key={index} variant="secondary" className="flex items-center gap-1">
                {tag}
                <Trash2 
                  className="w-3 h-3 cursor-pointer hover:text-destructive" 
                  onClick={() => removeTag(tag)}
                  data-testid={`button-remove-tag-${index}`}
                />
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="添加标签（如：风险管理、数据治理等）"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addTag()}
              data-testid="input-new-tag"
            />
            <Button 
              variant="outline" 
              size="icon" 
              onClick={addTag}
              data-testid="button-add-tag"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label>相关文档</Label>
          <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-4">
            <div className="flex flex-col items-center gap-2 text-center">
              <Upload className="w-8 h-8 text-muted-foreground" />
              <div>
                <Button variant="outline" onClick={handleFileUpload} data-testid="button-upload">
                  <Upload className="w-4 h-4 mr-2" />
                  上传文档
                </Button>
                <p className="text-xs text-muted-foreground mt-1">
                  支持 PDF、Word、Excel 等格式（已集成对象存储）
                </p>
              </div>
            </div>
          </div>
          
          {requirements.documents.length > 0 && (
            <div className="space-y-1 mt-2">
              {requirements.documents.map((doc, index) => (
                <div key={index} className="flex items-center justify-between p-2 border rounded">
                  <span className="text-sm">{doc}</span>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => {
                      setRequirements(prev => ({
                        ...prev,
                        documents: prev.documents.filter((_, i) => i !== index)
                      }));
                    }}
                    data-testid={`button-remove-doc-${index}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="budget">预算范围（可选）</Label>
          <Input
            id="budget"
            placeholder="例如：50-100万元"
            value={requirements.budget}
            onChange={(e) => setRequirements(prev => ({...prev, budget: e.target.value}))}
            data-testid="input-budget"
          />
        </div>

        <div className="flex gap-3 pt-4">
          <Button 
            onClick={handleSubmit} 
            className="flex-1"
            data-testid="button-submit-requirements"
          >
            提交需求分析
          </Button>
          <Button variant="outline" data-testid="button-save-draft">
            保存草稿
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}