import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { ArrowLeft, Plus, Trash2, Star, Settings } from "lucide-react";

interface AIModel {
  id: number;
  provider: string;
  displayName: string;
  apiEndpoint: string;
  modelName: string;
  isActive: boolean;
  isDefault: boolean;
  maxTokens?: number | null;
  temperature?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

interface SystemSetting {
  key: string;
  value: string;
  category: string;
  description?: string | null;
  updatedAt: Date;
}

const PROVIDER_OPTIONS = [
  { value: "gemini-2.5-pro", label: "Gemini 2.5 Pro" },
  { value: "kimi-k2", label: "Kimi K2" },
  { value: "glm-4.6", label: "GLM-4.6" },
  { value: "minimax-domestic", label: "Minimax 国内版" },
  { value: "minimax-international", label: "Minimax 国际版" },
  { value: "deepseek-chat", label: "DeepSeek Chat" },
  { value: "kat-coder", label: "Kat-coder" },
  { value: "longcat", label: "Longcat" },
  { value: "openrouter", label: "OpenRouter" }
];

export default function SystemAdmin() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("models");
  const [isAddModelDialogOpen, setIsAddModelDialogOpen] = useState(false);
  const [newModel, setNewModel] = useState({
    provider: "",
    displayName: "",
    apiEndpoint: "",
    modelName: "",
    maxTokens: 8000,
    temperature: 0.7,
    isActive: true
  });

  const { data: modelsData, isLoading: modelsLoading } = useQuery({
    queryKey: ["/api/admin/models"],
    enabled: activeTab === "models"
  });

  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: ["/api/admin/settings"],
    enabled: activeTab === "settings"
  });

  const createModelMutation = useMutation({
    mutationFn: async (model: any) => {
      return await apiRequest("POST", "/api/admin/models", model);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/models"] });
      setIsAddModelDialogOpen(false);
      setNewModel({
        provider: "",
        displayName: "",
        apiEndpoint: "",
        modelName: "",
        maxTokens: 8000,
        temperature: 0.7,
        isActive: true
      });
      toast({
        title: "成功",
        description: "AI模型已添加"
      });
    },
    onError: (error: any) => {
      toast({
        title: "错误",
        description: error.message || "添加AI模型失败",
        variant: "destructive"
      });
    }
  });

  const deleteModelMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/admin/models/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/models"] });
      toast({
        title: "成功",
        description: "AI模型已删除"
      });
    },
    onError: (error: any) => {
      toast({
        title: "错误",
        description: error.message || "删除AI模型失败",
        variant: "destructive"
      });
    }
  });

  const setDefaultModelMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("POST", `/api/admin/models/${id}/set-default`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/models"] });
      toast({
        title: "成功",
        description: "默认AI模型已设置"
      });
    },
    onError: (error: any) => {
      toast({
        title: "错误",
        description: error.message || "设置默认AI模型失败",
        variant: "destructive"
      });
    }
  });

  const handleAddModel = () => {
    if (!newModel.provider || !newModel.displayName || !newModel.apiEndpoint || !newModel.modelName) {
      toast({
        title: "错误",
        description: "请填写所有必填字段",
        variant: "destructive"
      });
      return;
    }
    createModelMutation.mutate(newModel);
  };

  const models = (modelsData as any)?.models || [];
  const settings = (settingsData as any)?.settings || [];

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon" data-testid="button-back-dashboard">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold">系统管理</h1>
              <p className="text-muted-foreground mt-1">AI模型配置、系统参数和日志管理</p>
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 max-w-md">
            <TabsTrigger value="models" data-testid="tab-models">AI模型</TabsTrigger>
            <TabsTrigger value="settings" data-testid="tab-settings">系统设置</TabsTrigger>
            <TabsTrigger value="logs" data-testid="tab-logs">审计日志</TabsTrigger>
          </TabsList>

          <TabsContent value="models" className="mt-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">AI模型配置</h2>
              <Dialog open={isAddModelDialogOpen} onOpenChange={setIsAddModelDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-model">
                    <Plus className="h-4 w-4 mr-2" />
                    添加模型
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>添加AI模型</DialogTitle>
                    <DialogDescription>配置新的AI模型提供商</DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="provider">提供商 *</Label>
                      <Select
                        value={newModel.provider}
                        onValueChange={(value) => setNewModel({ ...newModel, provider: value })}
                      >
                        <SelectTrigger id="provider" data-testid="select-provider">
                          <SelectValue placeholder="选择提供商" />
                        </SelectTrigger>
                        <SelectContent>
                          {PROVIDER_OPTIONS.map(option => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="displayName">显示名称 *</Label>
                      <Input
                        id="displayName"
                        data-testid="input-display-name"
                        placeholder="例如: Gemini Pro 2.5"
                        value={newModel.displayName}
                        onChange={(e) => setNewModel({ ...newModel, displayName: e.target.value })}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="apiEndpoint">API端点 *</Label>
                      <Input
                        id="apiEndpoint"
                        data-testid="input-api-endpoint"
                        placeholder="https://api.example.com/v1"
                        value={newModel.apiEndpoint}
                        onChange={(e) => setNewModel({ ...newModel, apiEndpoint: e.target.value })}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="modelName">模型名称 *</Label>
                      <Input
                        id="modelName"
                        data-testid="input-model-name"
                        placeholder="gemini-2.0-flash-exp"
                        value={newModel.modelName}
                        onChange={(e) => setNewModel({ ...newModel, modelName: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="maxTokens">最大Token数</Label>
                        <Input
                          id="maxTokens"
                          data-testid="input-max-tokens"
                          type="number"
                          value={newModel.maxTokens}
                          onChange={(e) => setNewModel({ ...newModel, maxTokens: parseInt(e.target.value) })}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="temperature">温度 (0-2)</Label>
                        <Input
                          id="temperature"
                          data-testid="input-temperature"
                          type="number"
                          step="0.1"
                          min="0"
                          max="2"
                          value={newModel.temperature}
                          onChange={(e) => setNewModel({ ...newModel, temperature: parseFloat(e.target.value) })}
                        />
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setIsAddModelDialogOpen(false)}
                      data-testid="button-cancel-add-model"
                    >
                      取消
                    </Button>
                    <Button
                      onClick={handleAddModel}
                      disabled={createModelMutation.isPending}
                      data-testid="button-confirm-add-model"
                    >
                      {createModelMutation.isPending ? "添加中..." : "添加"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {modelsLoading ? (
              <div className="text-center py-12 text-muted-foreground">
                加载中...
              </div>
            ) : models.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Settings className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground mb-4">还没有配置AI模型</p>
                  <Button onClick={() => setIsAddModelDialogOpen(true)} data-testid="button-add-first-model">
                    <Plus className="h-4 w-4 mr-2" />
                    添加第一个模型
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {models.map((model: AIModel) => (
                  <Card key={model.id} data-testid={`card-model-${model.id}`}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <CardTitle>{model.displayName}</CardTitle>
                            {model.isDefault && (
                              <Badge variant="default" data-testid={`badge-default-${model.id}`}>
                                <Star className="h-3 w-3 mr-1" />
                                默认
                              </Badge>
                            )}
                            <Badge
                              variant={model.isActive ? "default" : "secondary"}
                              data-testid={`badge-status-${model.id}`}
                            >
                              {model.isActive ? "激活" : "禁用"}
                            </Badge>
                          </div>
                          <CardDescription>{model.provider}</CardDescription>
                        </div>
                        <div className="flex gap-2">
                          {!model.isDefault && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setDefaultModelMutation.mutate(model.id)}
                              disabled={setDefaultModelMutation.isPending}
                              data-testid={`button-set-default-${model.id}`}
                            >
                              <Star className="h-4 w-4 mr-1" />
                              设为默认
                            </Button>
                          )}
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deleteModelMutation.mutate(model.id)}
                            disabled={deleteModelMutation.isPending || model.isDefault}
                            data-testid={`button-delete-${model.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">API端点：</span>
                          <p className="font-mono text-xs mt-1 break-all">{model.apiEndpoint}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">模型名称：</span>
                          <p className="font-mono text-xs mt-1">{model.modelName}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">最大Token：</span>
                          <p className="mt-1">{model.maxTokens || "未设置"}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">温度：</span>
                          <p className="mt-1">{model.temperature ?? "未设置"}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="settings" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>系统参数配置</CardTitle>
                <CardDescription>管理系统运行参数和配置项</CardDescription>
              </CardHeader>
              <CardContent>
                {settingsLoading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    加载中...
                  </div>
                ) : settings.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    暂无系统设置
                  </div>
                ) : (
                  <div className="space-y-4">
                    {settings.map((setting: SystemSetting) => (
                      <div
                        key={setting.key}
                        className="flex items-center justify-between p-4 border rounded-lg"
                        data-testid={`setting-${setting.key}`}
                      >
                        <div className="flex-1">
                          <p className="font-medium">{setting.key}</p>
                          <p className="text-sm text-muted-foreground">{setting.description || "无描述"}</p>
                          <Badge variant="outline" className="mt-2">{setting.category}</Badge>
                        </div>
                        <div className="font-mono text-sm">{setting.value}</div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="logs" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>审计日志</CardTitle>
                <CardDescription>查看系统操作记录和审计信息</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  审计日志功能开发中...
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
