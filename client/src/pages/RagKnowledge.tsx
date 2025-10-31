import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  BookOpen, 
  Upload, 
  FileText, 
  Trash2,
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle,
  MessageSquare
} from "lucide-react";
import { useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";

interface KnowledgeDocument {
  id: number;
  title: string;
  filename: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  category: string;
  description?: string;
  tags?: string[];
  status: 'processing' | 'completed' | 'failed';
  chunkCount?: number;
  uploadedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export default function RagKnowledge() {
  const { toast } = useToast();
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [isQueryDialogOpen, setIsQueryDialogOpen] = useState(false);
  const [queryText, setQueryText] = useState("");
  const [queryResult, setQueryResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [uploadForm, setUploadForm] = useState({
    title: "",
    category: "financial_regulation",
    description: "",
    tags: [] as string[],
    file: null as File | null
  });

  // 获取文档列表
  const { data: documentsData, isLoading } = useQuery({
    queryKey: ["/api/rag/documents"],
  });

  const documents = (documentsData?.documents || []) as KnowledgeDocument[];

  // 文档上传mutation
  const uploadMutation = useMutation({
    mutationFn: async (uploadData: typeof uploadForm) => {
      if (!uploadData.file) {
        throw new Error("请选择文件");
      }

      // 1. 先上传文件到对象存储
      const formData = new FormData();
      formData.append("file", uploadData.file);

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) {
        throw new Error("文件上传失败");
      }

      const uploadResult = await uploadRes.json();

      // 2. 创建文档记录并处理
      const response = await apiRequest("/api/rag/documents/upload", {
        method: "POST",
        body: JSON.stringify({
          title: uploadData.title,
          category: uploadData.category,
          description: uploadData.description || "",
          tags: uploadData.tags,
          fileUrl: uploadResult.fileUrl,
          filename: uploadData.file.name,
          fileType: uploadData.file.type,
          fileSize: uploadData.file.size
        }),
      });

      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rag/documents"] });
      toast({
        title: "文档上传成功",
        description: "文档正在后台处理中...",
      });
      setIsUploadDialogOpen(false);
      setUploadForm({
        title: "",
        category: "financial_regulation",
        description: "",
        tags: [],
        file: null
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    onError: (error: Error) => {
      toast({
        title: "上传失败",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // 删除文档mutation
  const deleteMutation = useMutation({
    mutationFn: async (documentId: number) => {
      await apiRequest(`/api/rag/documents/${documentId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rag/documents"] });
      toast({
        title: "删除成功",
        description: "文档已删除",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "删除失败",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // RAG查询mutation
  const queryMutation = useMutation({
    mutationFn: async (query: string) => {
      const response = await apiRequest("/api/rag/query", {
        method: "POST",
        body: JSON.stringify({
          queryText: query,
          topK: 5,
          similarityThreshold: 0.3,
          rerank: true
        }),
      });
      return response.result;
    },
    onSuccess: (result) => {
      setQueryResult(result);
    },
    onError: (error: Error) => {
      toast({
        title: "查询失败",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadForm(prev => ({ ...prev, file }));
      if (!uploadForm.title) {
        // 自动设置标题为文件名（不含扩展名）
        const titleFromFile = file.name.replace(/\.[^/.]+$/, "");
        setUploadForm(prev => ({ ...prev, title: titleFromFile }));
      }
    }
  };

  const handleUpload = () => {
    if (!uploadForm.file) {
      toast({
        title: "请选择文件",
        variant: "destructive"
      });
      return;
    }

    if (!uploadForm.title) {
      toast({
        title: "请输入文档标题",
        variant: "destructive"
      });
      return;
    }

    uploadMutation.mutate(uploadForm);
  };

  const handleQuery = () => {
    if (!queryText.trim()) {
      toast({
        title: "请输入查询问题",
        variant: "destructive"
      });
      return;
    }

    queryMutation.mutate(queryText);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'processing':
        return <Clock className="w-4 h-4 text-blue-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return '已完成';
      case 'processing':
        return '处理中';
      case 'failed':
        return '失败';
      default:
        return '未知';
    }
  };

  const getCategoryText = (category: string) => {
    const categories: Record<string, string> = {
      financial_regulation: '金融监管',
      technical_guide: '技术指南',
      business_case: '业务案例',
      policy_document: '政策文件',
      other: '其他'
    };
    return categories[category] || category;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="text-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">加载文档...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* 页面标题和操作按钮 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold mb-2">智能知识库</h1>
          <p className="text-muted-foreground">
            上传文档，自动处理和向量化，支持智能问答
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            className="gap-2" 
            onClick={() => setIsQueryDialogOpen(true)}
            data-testid="button-query"
          >
            <MessageSquare className="w-4 h-4" />
            智能问答
          </Button>
          <Button 
            className="gap-2" 
            onClick={() => setIsUploadDialogOpen(true)}
            data-testid="button-upload"
          >
            <Upload className="w-4 h-4" />
            上传文档
          </Button>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">总文档数</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{documents.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">已完成</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {documents.filter(d => d.status === 'completed').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">处理中</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {documents.filter(d => d.status === 'processing').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">失败</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {documents.filter(d => d.status === 'failed').length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 文档列表 */}
      <div className="space-y-4">
        {documents.length > 0 ? (
          documents.map((doc) => (
            <Card key={doc.id} className="hover-elevate" data-testid={`card-document-${doc.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="w-5 h-5 text-blue-500" />
                      <CardTitle className="text-lg">{doc.title}</CardTitle>
                      <div className="flex items-center gap-1">
                        {getStatusIcon(doc.status)}
                        <span className="text-sm text-muted-foreground">
                          {getStatusText(doc.status)}
                        </span>
                      </div>
                    </div>
                    {doc.description && (
                      <p className="text-sm text-muted-foreground">{doc.description}</p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      if (confirm('确定要删除此文档吗？')) {
                        deleteMutation.mutate(doc.id);
                      }
                    }}
                    data-testid={`button-delete-${doc.id}`}
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">分类：</span>
                    <Badge variant="secondary" className="ml-1">
                      {getCategoryText(doc.category)}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-muted-foreground">文件名：</span>
                    <span className="ml-1">{doc.filename}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">大小：</span>
                    <span className="ml-1">{formatFileSize(doc.fileSize)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">分块数：</span>
                    <span className="ml-1">{doc.chunkCount || 0}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">上传时间：</span>
                    <span className="ml-1">
                      {new Date(doc.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                {doc.tags && doc.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {doc.tags.map((tag, idx) => (
                      <Badge key={idx} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <BookOpen className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-medium mb-2">暂无文档</h3>
              <p className="text-muted-foreground mb-4">
                上传PDF、Word或TXT文档开始构建您的智能知识库
              </p>
              <Button onClick={() => setIsUploadDialogOpen(true)}>
                <Upload className="w-4 h-4 mr-2" />
                上传文档
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* 上传文档对话框 */}
      <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>上传文档</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="file">选择文件 *</Label>
              <Input
                id="file"
                type="file"
                ref={fileInputRef}
                accept=".pdf,.doc,.docx,.txt"
                onChange={handleFileSelect}
                data-testid="input-file"
              />
              <p className="text-xs text-muted-foreground">
                支持PDF、Word（.doc/.docx）、TXT文件
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">文档标题 *</Label>
              <Input
                id="title"
                placeholder="输入文档标题"
                value={uploadForm.title}
                onChange={(e) => setUploadForm(prev => ({...prev, title: e.target.value}))}
                data-testid="input-title"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">分类 *</Label>
              <Select 
                value={uploadForm.category} 
                onValueChange={(value) => setUploadForm(prev => ({...prev, category: value}))}
              >
                <SelectTrigger data-testid="select-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="financial_regulation">金融监管</SelectItem>
                  <SelectItem value="technical_guide">技术指南</SelectItem>
                  <SelectItem value="business_case">业务案例</SelectItem>
                  <SelectItem value="policy_document">政策文件</SelectItem>
                  <SelectItem value="other">其他</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">描述</Label>
              <Textarea
                id="description"
                placeholder="简要描述文档内容"
                value={uploadForm.description}
                onChange={(e) => setUploadForm(prev => ({...prev, description: e.target.value}))}
                rows={3}
                data-testid="textarea-description"
              />
            </div>

            <div className="flex gap-3">
              <Button 
                variant="outline" 
                onClick={() => setIsUploadDialogOpen(false)}
                disabled={uploadMutation.isPending}
              >
                取消
              </Button>
              <Button 
                onClick={handleUpload}
                disabled={uploadMutation.isPending || !uploadForm.file}
                data-testid="button-submit-upload"
              >
                {uploadMutation.isPending ? "上传中..." : "上传"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 智能问答对话框 */}
      <Dialog open={isQueryDialogOpen} onOpenChange={setIsQueryDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>智能问答</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="query">输入您的问题</Label>
              <Textarea
                id="query"
                placeholder="例如：银行监管报送的主要要求是什么？"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                rows={3}
                data-testid="textarea-query"
              />
            </div>

            <Button 
              onClick={handleQuery}
              disabled={queryMutation.isPending}
              data-testid="button-submit-query"
            >
              {queryMutation.isPending ? "查询中..." : "提问"}
            </Button>

            {queryResult && (
              <div className="space-y-4 mt-4">
                <div className="p-4 bg-muted rounded-lg">
                  <h3 className="font-medium mb-2">回答：</h3>
                  <p className="whitespace-pre-wrap">{queryResult.answer}</p>
                </div>

                <div>
                  <h3 className="font-medium mb-2">参考来源（{queryResult.retrievedChunks.length}个相关片段）：</h3>
                  <div className="space-y-2">
                    {queryResult.retrievedChunks.map((chunk: any, idx: number) => (
                      <Card key={idx}>
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">片段 {idx + 1}</span>
                            <Badge variant="secondary">
                              相似度: {(chunk.similarity * 100).toFixed(1)}%
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-3">
                            {chunk.content}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
