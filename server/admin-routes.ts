import { Router } from "express";
import { storage } from "./storage";
import { insertAiModelSchema, insertSystemSettingSchema, insertAuditLogSchema } from "@shared/schema";
import { AIProviderFactory } from "./ai/factory";

const router = Router();

// ===== AI Models Management =====

// 获取所有AI模型配置
router.get("/models", async (req, res) => {
  try {
    const models = await storage.getAllAiModels();
    res.json({ success: true, models });
  } catch (error) {
    console.error("获取AI模型列表失败:", error);
    res.status(500).json({ success: false, error: "获取AI模型列表失败" });
  }
});

// 获取单个AI模型配置
router.get("/models/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const model = await storage.getAiModel(id);
    
    if (!model) {
      return res.status(404).json({ success: false, error: "AI模型不存在" });
    }
    
    res.json({ success: true, model });
  } catch (error) {
    console.error("获取AI模型失败:", error);
    res.status(500).json({ success: false, error: "获取AI模型失败" });
  }
});

// 创建AI模型配置
router.post("/models", async (req, res) => {
  try {
    const validated = insertAiModelSchema.parse(req.body);
    const model = await storage.createAiModel(validated);
    
    // 记录审计日志
    await storage.createAuditLog({
      username: "admin", // TODO: 从session获取实际用户
      action: "create",
      resource: "ai_model",
      resourceId: model.id.toString(),
      details: { provider: model.provider, displayName: model.displayName } as Record<string, any>,
      status: "success"
    });
    
    res.json({ success: true, model });
  } catch (error) {
    console.error("创建AI模型失败:", error);
    res.status(400).json({ success: false, error: "创建AI模型失败" });
  }
});

// 更新AI模型配置
router.patch("/models/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const model = await storage.getAiModel(id);
    
    if (!model) {
      return res.status(404).json({ success: false, error: "AI模型不存在" });
    }
    
    await storage.updateAiModel(id, req.body);
    
    // 记录审计日志
    await storage.createAuditLog({
      username: "admin",
      action: "update",
      resource: "ai_model",
      resourceId: id.toString(),
      details: req.body as Record<string, any>,
      status: "success"
    });
    
    const updated = await storage.getAiModel(id);
    res.json({ success: true, model: updated });
  } catch (error) {
    console.error("更新AI模型失败:", error);
    res.status(400).json({ success: false, error: "更新AI模型失败" });
  }
});

// 删除AI模型配置
router.delete("/models/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const model = await storage.getAiModel(id);
    
    if (!model) {
      return res.status(404).json({ success: false, error: "AI模型不存在" });
    }
    
    // 禁止删除默认模型
    if (model.isDefault) {
      return res.status(400).json({ success: false, error: "无法删除默认AI模型，请先设置其他模型为默认" });
    }
    
    await storage.deleteAiModel(id);
    
    // 记录审计日志
    await storage.createAuditLog({
      username: "admin",
      action: "delete",
      resource: "ai_model",
      resourceId: id.toString(),
      details: { provider: model.provider, displayName: model.displayName } as Record<string, any>,
      status: "success"
    });
    
    res.json({ success: true });
  } catch (error) {
    console.error("删除AI模型失败:", error);
    res.status(500).json({ success: false, error: "删除AI模型失败" });
  }
});

// 设置默认AI模型
router.post("/models/:id/set-default", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const model = await storage.getAiModel(id);
    
    if (!model) {
      return res.status(404).json({ success: false, error: "AI模型不存在" });
    }
    
    if (!model.isActive) {
      return res.status(400).json({ success: false, error: "只能将已启用的模型设为默认" });
    }
    
    await storage.setDefaultAiModel(id);
    
    // 记录审计日志
    await storage.createAuditLog({
      username: "admin",
      action: "update",
      resource: "ai_model",
      resourceId: id.toString(),
      details: { action: "set_as_default" } as Record<string, any>,
      status: "success"
    });
    
    res.json({ success: true });
  } catch (error) {
    console.error("设置默认AI模型失败:", error);
    res.status(500).json({ success: false, error: "设置默认AI模型失败" });
  }
});

// 获取AI提供商信息
router.get("/ai-providers", async (req, res) => {
  try {
    const configs = AIProviderFactory.getAllProviderConfigs();
    res.json({ success: true, providers: configs });
  } catch (error) {
    console.error("获取AI提供商信息失败:", error);
    res.status(500).json({ success: false, error: "获取AI提供商信息失败" });
  }
});

// ===== System Settings Management =====

// 获取所有系统设置
router.get("/settings", async (req, res) => {
  try {
    const settings = await storage.getAllSystemSettings();
    res.json({ success: true, settings });
  } catch (error) {
    console.error("获取系统设置失败:", error);
    res.status(500).json({ success: false, error: "获取系统设置失败" });
  }
});

// 获取单个系统设置
router.get("/settings/:key", async (req, res) => {
  try {
    const setting = await storage.getSystemSetting(req.params.key);
    
    if (!setting) {
      return res.status(404).json({ success: false, error: "设置不存在" });
    }
    
    res.json({ success: true, setting });
  } catch (error) {
    console.error("获取系统设置失败:", error);
    res.status(500).json({ success: false, error: "获取系统设置失败" });
  }
});

// 创建系统设置
router.post("/settings", async (req, res) => {
  try {
    const validated = insertSystemSettingSchema.parse(req.body);
    const setting = await storage.createSystemSetting(validated);
    
    // 记录审计日志
    await storage.createAuditLog({
      username: "admin",
      action: "create",
      resource: "system_setting",
      resourceId: setting.key,
      details: { key: setting.key, category: setting.category } as Record<string, any>,
      status: "success"
    });
    
    res.json({ success: true, setting });
  } catch (error) {
    console.error("创建系统设置失败:", error);
    res.status(400).json({ success: false, error: "创建系统设置失败" });
  }
});

// 更新系统设置
router.patch("/settings/:key", async (req, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;
    
    const setting = await storage.getSystemSetting(key);
    if (!setting) {
      return res.status(404).json({ success: false, error: "设置不存在" });
    }
    
    await storage.updateSystemSetting(key, value);
    
    // 记录审计日志
    await storage.createAuditLog({
      username: "admin",
      action: "update",
      resource: "system_setting",
      resourceId: key,
      details: { oldValue: setting.value, newValue: value } as Record<string, any>,
      status: "success"
    });
    
    const updated = await storage.getSystemSetting(key);
    res.json({ success: true, setting: updated });
  } catch (error) {
    console.error("更新系统设置失败:", error);
    res.status(400).json({ success: false, error: "更新系统设置失败" });
  }
});

// 删除系统设置
router.delete("/settings/:key", async (req, res) => {
  try {
    const { key } = req.params;
    const setting = await storage.getSystemSetting(key);
    
    if (!setting) {
      return res.status(404).json({ success: false, error: "设置不存在" });
    }
    
    await storage.deleteSystemSetting(key);
    
    // 记录审计日志
    await storage.createAuditLog({
      username: "admin",
      action: "delete",
      resource: "system_setting",
      resourceId: key,
      details: { key } as Record<string, any>,
      status: "success"
    });
    
    res.json({ success: true });
  } catch (error) {
    console.error("删除系统设置失败:", error);
    res.status(500).json({ success: false, error: "删除系统设置失败" });
  }
});

// ===== Audit Logs =====

// 获取审计日志
router.get("/audit-logs", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 100;
    const logs = await storage.getAllAuditLogs(limit);
    res.json({ success: true, logs });
  } catch (error) {
    console.error("获取审计日志失败:", error);
    res.status(500).json({ success: false, error: "获取审计日志失败" });
  }
});

export default router;
