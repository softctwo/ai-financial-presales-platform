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
  apiKey?: string | null;
  isActive: boolean;
  isDefault: boolean;
  maxTokens?: number | null;
  temperature?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

interface SystemSetting {
  id: number;
  key: string;
  value: string;
  category: string;
  dataType: string;
  description?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface AuditLog {
  id: number;
  userId?: number | null;
  username?: string | null;
  action: string;
  resource: string;
  resourceId?: string | null;
  details?: Record<string, any> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  status: string;
  createdAt: Date;
}

const PROVIDER_OPTIONS = [
  { value: "gemini-2.5-pro", label: "Gemini 2.5 Pro", company: "Google" },
  { value: "kimi-k2", label: "Kimi K2", company: "Moonshot AI（月之暗面）" },
  { value: "glm-4.6", label: "GLM-4.6", company: "智谱AI" },
  { value: "minimax-domestic", label: "Minimax 国内版", company: "Minimax（国内）" },
  { value: "minimax-international", label: "Minimax 国际版", company: "Minimax（国际）" },
  { value: "deepseek-chat", label: "DeepSeek Chat", company: "DeepSeek" },
  { value: "kat-coder", label: "Kat-coder", company: "Kata" },
  { value: "longcat", label: "Longcat", company: "LongCat" },
  { value: "openrouter", label: "OpenRouter", company: "OpenRouter" }
];

// 获取模型提供商公司名称
const getProviderCompany = (provider: string): string => {
  const option = PROVIDER_OPTIONS.find(opt => opt.value === provider);
  return option?.company || provider;
};

export default function SystemAdmin() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("models");
  const [isAddModelDialogOpen, setIsAddModelDialogOpen] = useState(false);
  const [isAddSettingDialogOpen, setIsAddSettingDialogOpen] = useState(false);
  const [isEditSettingDialogOpen, setIsEditSettingDialogOpen] = useState(false);
  const [newModel, setNewModel] = useState({
    provider: "",
    displayName: "",
    apiEndpoint: "",
    modelName: "",
    apiKey: "",
    maxTokens: 8000,
    temperature: 0.7,
    isActive: true
  });
  const [newSetting, setNewSetting] = useState({
    key: "",
    value: "",
    category: "general",
    dataType: "string",
    description: ""
  });
  const [editingSetting, setEditingSetting] = useState<SystemSetting | null>(null);

  const { data: modelsData, isLoading: modelsLoading } = useQuery({
    queryKey: ["/api/admin/models"],
    enabled: activeTab === "models"
  });

  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: ["/api/admin/settings"],
    enabled: activeTab === "settings"
  });

  const { data: logsData, isLoading: logsLoading } = useQuery({
    queryKey: ["/api/admin/audit-logs"],
    enabled: activeTab === "logs"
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
        apiKey: "",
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

  const handleAddSetting = () => {
    if (!newSetting.key || !newSetting.value || !newSetting.category) {
      toast({
        title: "错误",
        description: "请填写所有必填字段",
        variant: "destructive"
      });
      return;
    }
    createSettingMutation.mutate(newSetting);
  };

  const handleEditSetting = () => {
    if (!editingSetting || !editingSetting.value) {
      toast({
        title: "错误",
        description: "请填写值",
        variant: "destructive"
      });
      return;
    }
    updateSettingMutation.mutate({ key: editingSetting.key, value: editingSetting.value });
  };

  const models = (modelsData as any)?.models || [];
  const settings = (settingsData as any)?.settings || [];
  const logs = (logsData as any)?.logs || [];

  const createSettingMutation = useMutation({
    mutationFn: async (setting: any) => {
      return await apiRequest("POST", "/api/admin/settings", setting);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
      setIsAddSettingDialogOpen(false);
      setNewSetting({
        key: "",
        value: "",
        category: "general",
        dataType: "string",
        description: ""
      });
      toast({
        title: "成功",
        description: "系统设置已添加"
      });
    },
    onError: (error: any) => {
      toast({
        title: "错误",
        description: error.message || "添加系统设置失败",
        variant: "destructive"
      });
    }
  });

  const updateSettingMutation = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      return await apiRequest("PATCH", `/api/admin/settings/${key}`, { value });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
      setIsEditSettingDialogOpen(false);
      setEditingSetting(null);
      toast({
        title: "成功",
        description: "系统设置已更新"
      });
    },
    onError: (error: any) => {
      toast({
        title: "错误",
        description: error.message || "更新系统设置失败",
        variant: "destructive"
      });
    }
  });

  const deleteSettingMutation = useMutation({
    mutationFn: async (key: string) => {
      return await apiRequest("DELETE", `/api/admin/settings/${key}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
      toast({
        title: "成功",
        description: "系统设置已删除"
      });
    },
    onError: (error: any) => {
      toast({
        title: "错误",
        description: error.message || "删除系统设置失败",
        variant: "destructive"
      });
    }
  });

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
                    <div className="grid gap-2">
                      <Label htmlFor="apiKey">API Key（可选）</Label>
                      <Input
                        id="apiKey"
                        data-testid="input-api-key"
                        type="password"
                        placeholder="sk-..."
                        value={newModel.apiKey}
                        onChange={(e) => setNewModel({ ...newModel, apiKey: e.target.value })}
                      />
                      <p className="text-xs text-muted-foreground">如果留空，系统将使用环境变量中的API Key</p>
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
                          <CardDescription>{getProviderCompany(model.provider)}</CardDescription>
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
                          <span className="text-muted-foreground">API Key：</span>
                          <p className="mt-1">
                            {model.apiKey ? (
                              <Badge variant="outline" className="font-normal">已配置</Badge>
                            ) : (
                              <span className="text-muted-foreground text-xs">使用环境变量</span>
                            )}
                          </p>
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
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold">系统参数配置</h2>
                <p className="text-muted-foreground">管理系统运行参数和配置项</p>
              </div>
              <Dialog open={isAddSettingDialogOpen} onOpenChange={setIsAddSettingDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-add-setting">
                    <Plus className="h-4 w-4 mr-2" />
                    添加设置
                  </Button>
                </DialogTrigger>
                <DialogContent data-testid="dialog-add-setting">
                  <DialogHeader>
                    <DialogTitle>添加系统设置</DialogTitle>
                    <DialogDescription>添加新的系统配置参数</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label htmlFor="setting-key">键名 *</Label>
                      <Input
                        id="setting-key"
                        value={newSetting.key}
                        onChange={(e) => setNewSetting({ ...newSetting, key: e.target.value })}
                        placeholder="例如: max_upload_size"
                        data-testid="input-setting-key"
                      />
                    </div>
                    <div>
                      <Label htmlFor="setting-value">值 *</Label>
                      <Input
                        id="setting-value"
                        value={newSetting.value}
                        onChange={(e) => setNewSetting({ ...newSetting, value: e.target.value })}
                        placeholder="例如: 10MB"
                        data-testid="input-setting-value"
                      />
                    </div>
                    <div>
                      <Label htmlFor="setting-category">分类 *</Label>
                      <Select value={newSetting.category} onValueChange={(v) => setNewSetting({ ...newSetting, category: v })}>
                        <SelectTrigger id="setting-category" data-testid="select-setting-category">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="general">通用</SelectItem>
                          <SelectItem value="ai">AI</SelectItem>
                          <SelectItem value="notification">通知</SelectItem>
                          <SelectItem value="security">安全</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="setting-dataType">数据类型</Label>
                      <Select value={newSetting.dataType} onValueChange={(v) => setNewSetting({ ...newSetting, dataType: v })}>
                        <SelectTrigger id="setting-dataType" data-testid="select-setting-dataType">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="string">字符串</SelectItem>
                          <SelectItem value="number">数字</SelectItem>
                          <SelectItem value="boolean">布尔值</SelectItem>
                          <SelectItem value="json">JSON</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="setting-description">描述</Label>
                      <Input
                        id="setting-description"
                        value={newSetting.description}
                        onChange={(e) => setNewSetting({ ...newSetting, description: e.target.value })}
                        placeholder="简要说明此设置的用途"
                        data-testid="input-setting-description"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsAddSettingDialogOpen(false)} data-testid="button-cancel-add-setting">
                      取消
                    </Button>
                    <Button onClick={handleAddSetting} disabled={createSettingMutation.isPending} data-testid="button-confirm-add-setting">
                      {createSettingMutation.isPending ? "添加中..." : "添加"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {settingsLoading ? (
              <div className="text-center py-12 text-muted-foreground">
                加载中...
              </div>
            ) : settings.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Settings className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground mb-4">还没有配置系统参数</p>
                  <Button onClick={() => setIsAddSettingDialogOpen(true)} data-testid="button-add-first-setting">
                    <Plus className="h-4 w-4 mr-2" />
                    添加第一个设置
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {settings.map((setting: SystemSetting) => (
                  <Card key={setting.key} data-testid={`card-setting-${setting.key}`}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-base font-mono">{setting.key}</CardTitle>
                          <CardDescription>{setting.description || "无描述"}</CardDescription>
                          <div className="flex gap-2 mt-2">
                            <Badge variant="outline">{setting.category}</Badge>
                            <Badge variant="secondary">{setting.dataType}</Badge>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingSetting(setting);
                              setIsEditSettingDialogOpen(true);
                            }}
                            data-testid={`button-edit-${setting.key}`}
                          >
                            编辑
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deleteSettingMutation.mutate(setting.key)}
                            disabled={deleteSettingMutation.isPending}
                            data-testid={`button-delete-${setting.key}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="font-mono text-sm bg-muted p-3 rounded">{setting.value}</div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            <Dialog open={isEditSettingDialogOpen} onOpenChange={setIsEditSettingDialogOpen}>
              <DialogContent data-testid="dialog-edit-setting">
                <DialogHeader>
                  <DialogTitle>编辑系统设置</DialogTitle>
                  <DialogDescription>修改 {editingSetting?.key} 的值</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <Label htmlFor="edit-setting-value">值 *</Label>
                    <Input
                      id="edit-setting-value"
                      value={editingSetting?.value || ""}
                      onChange={(e) => setEditingSetting(editingSetting ? { ...editingSetting, value: e.target.value } : null)}
                      data-testid="input-edit-setting-value"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => { setIsEditSettingDialogOpen(false); setEditingSetting(null); }} data-testid="button-cancel-edit-setting">
                    取消
                  </Button>
                  <Button onClick={handleEditSetting} disabled={updateSettingMutation.isPending} data-testid="button-confirm-edit-setting">
                    {updateSettingMutation.isPending ? "更新中..." : "更新"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </TabsContent>

          <TabsContent value="logs" className="mt-6">
            <div className="mb-4">
              <h2 className="text-2xl font-bold">审计日志</h2>
              <p className="text-muted-foreground">查看系统操作记录和审计信息</p>
            </div>

            {logsLoading ? (
              <div className="text-center py-12 text-muted-foreground">
                加载中...
              </div>
            ) : logs.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">暂无审计日志</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {logs.map((log: AuditLog) => (
                  <Card key={log.id} data-testid={`card-log-${log.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant={log.status === "success" ? "default" : "destructive"}>
                              {log.status === "success" ? "成功" : "失败"}
                            </Badge>
                            <Badge variant="outline">{log.action}</Badge>
                            <span className="text-sm font-medium">{log.resource}</span>
                            {log.resourceId && (
                              <span className="text-sm text-muted-foreground">#{log.resourceId}</span>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground space-y-1">
                            <div>
                              <span className="font-medium">用户：</span>
                              {log.username || "未知"}
                              {log.userId && ` (ID: ${log.userId})`}
                            </div>
                            {log.details && Object.keys(log.details).length > 0 && (
                              <div>
                                <span className="font-medium">详情：</span>
                                <span className="font-mono text-xs">{JSON.stringify(log.details)}</span>
                              </div>
                            )}
                            <div>
                              <span className="font-medium">时间：</span>
                              {new Date(log.createdAt).toLocaleString('zh-CN')}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
