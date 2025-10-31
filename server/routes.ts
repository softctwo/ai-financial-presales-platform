import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProjectSchema, insertRequirementSchema } from "@shared/schema";
import { BusinessAnalystAgent } from "./agents/businessAnalyst";
import { SolutionDesignerAgent } from "./agents/solutionDesigner";
import { CostEstimatorAgent } from "./agents/costEstimator";
import { DocumentGeneratorAgent } from "./agents/documentGenerator";
import { ProjectManagerAgent } from "./agents/projectManager";
import { MarketIntelligenceAgent } from "./agents/marketIntelligence";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import { z } from "zod";
import { WebSocketServer } from "ws";
import { generateWordDocument } from "./utils/documentGenerator";
import { Packer } from "docx";
import adminRoutes from "./admin-routes";
import { DocumentProcessor } from "./services/documentProcessor";
import { EmbeddingService } from "./services/embeddingService";

// WebSocket 连接管理
const wsClients = new Map<number, Set<any>>();

// 广播项目更新
function broadcastProjectUpdate(projectId: number, status: string, agentType?: string, progress?: number, message?: string) {
  const clients = wsClients.get(projectId);
  if (clients) {
    const updateMessage = JSON.stringify({ 
      type: "project_update", 
      projectId, 
      status,
      agentType,
      progress,
      message,
      timestamp: new Date().toISOString()
    });
    clients.forEach(client => {
      if (client.readyState === 1) { // OPEN
        client.send(updateMessage);
      }
    });
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  
  // 对象存储功能（延迟初始化，避免启动失败）
  let objectStorageEnabled = false;
  try {
    // 检查对象存储环境变量是否配置
    const privateDir = process.env.PRIVATE_OBJECT_DIR;
    const publicPaths = process.env.PUBLIC_OBJECT_SEARCH_PATHS;
    objectStorageEnabled = !!(privateDir && publicPaths);
  } catch (error) {
    console.warn("对象存储未配置，文件上传功能不可用");
  }
  
  // 获取文件上传URL（仅在对象存储可用时）
  app.post("/api/objects/upload", async (req, res) => {
    if (!objectStorageEnabled) {
      return res.status(503).json({ error: "对象存储服务未配置" });
    }
    
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "获取上传URL失败" });
    }
  });
  
  // 设置上传文件的ACL策略
  app.put("/api/documents", async (req, res) => {
    if (!objectStorageEnabled) {
      return res.status(503).json({ error: "对象存储服务未配置" });
    }
    
    if (!req.body.documentURL) {
      return res.status(400).json({ error: "documentURL is required" });
    }
    
    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.documentURL,
        {
          visibility: "public",
        }
      );
      
      res.status(200).json({ objectPath });
    } catch (error) {
      console.error("Error setting document ACL:", error);
      res.status(500).json({ error: "设置文档权限失败" });
    }
  });
  
  // 访问上传的对象（强制执行ACL检查）
  app.get("/objects/:objectPath(*)", async (req, res) => {
    if (!objectStorageEnabled) {
      return res.sendStatus(404);
    }
    
    try {
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      
      // 强制执行ACL检查
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: undefined, // 当前无用户认证系统，未来可集成
        requestedPermission: ObjectPermission.READ,
      });
      
      if (!canAccess) {
        return res.sendStatus(403);
      }
      
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error accessing object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });
  
  // 创建项目并启动智能体协作
  app.post("/api/projects", async (req, res) => {
    try {
      const { clientName, industry, regulatoryType, description, budget, timeline, tags, documents } = req.body;

      // 验证输入
      const projectData = insertProjectSchema.parse({
        name: `${clientName} - ${regulatoryType}`,
        clientName,
        industry,
        regulatoryType,
        status: "pending"
      });

      // 创建项目
      const project = await storage.createProject(projectData);

      // 创建需求记录
      const requirementData = insertRequirementSchema.parse({
        projectId: project.id,
        description,
        budget,
        timeline,
        tags: tags || [],
        documents: documents || []
      });

      const requirement = await storage.createRequirement(requirementData);

      // 创建智能体任务
      const tasks = [
        {
          projectId: project.id,
          agentType: "market_intelligence",
          status: "pending",
          priority: 0,
          dependsOn: []
        },
        {
          projectId: project.id,
          agentType: "business_analyst",
          status: "pending",
          priority: 1,
          dependsOn: []
        },
        {
          projectId: project.id,
          agentType: "solution_designer",
          status: "pending",
          priority: 2,
          dependsOn: []
        },
        {
          projectId: project.id,
          agentType: "cost_estimator",
          status: "pending",
          priority: 3,
          dependsOn: []
        },
        {
          projectId: project.id,
          agentType: "project_manager",
          status: "pending",
          priority: 4,
          dependsOn: []
        },
        {
          projectId: project.id,
          agentType: "document_generator",
          status: "pending",
          priority: 5,
          dependsOn: []
        }
      ];

      for (const task of tasks) {
        await storage.createAgentTask(task);
      }

      res.json({
        success: true,
        project,
        requirement,
        message: "项目创建成功，智能体任务已准备就绪"
      });
    } catch (error) {
      console.error("Error creating project:", error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : "创建项目失败"
      });
    }
  });

  // 启动智能体协作流程
  app.post("/api/projects/:id/start", async (req, res) => {
    try {
      const projectId = parseInt(req.params.id);
      const project = await storage.getProject(projectId);

      if (!project) {
        return res.status(404).json({ success: false, error: "项目不存在" });
      }

      const requirement = await storage.getRequirementByProjectId(projectId);
      if (!requirement) {
        return res.status(404).json({ success: false, error: "需求不存在" });
      }

      // 更新项目状态
      await storage.updateProjectStatus(projectId, "analyzing");

      // 启动业务分析智能体（异步执行）
      const tasks = await storage.getAgentTasksByProjectId(projectId);
      const businessAnalystTask = tasks.find(t => t.agentType === "business_analyst");

      if (businessAnalystTask) {
        // 后台异步执行智能体任务
        runAgentWorkflow(projectId, requirement, project).catch(error => {
          console.error("Agent workflow error:", error);
        });
      }

      res.json({
        success: true,
        message: "智能体协作流程已启动"
      });
    } catch (error) {
      console.error("Error starting project:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "启动流程失败"
      });
    }
  });

  // 获取项目详情
  app.get("/api/projects/:id", async (req, res) => {
    try {
      const projectId = parseInt(req.params.id);
      const project = await storage.getProject(projectId);

      if (!project) {
        return res.status(404).json({ success: false, error: "项目不存在" });
      }

      const requirement = await storage.getRequirementByProjectId(projectId);
      const tasks = await storage.getAgentTasksByProjectId(projectId);

      // 获取每个任务的输出
      const tasksWithOutputs = await Promise.all(
        tasks.map(async (task) => {
          const outputs = await storage.getTaskOutputsByTaskId(task.id);
          return { ...task, outputs };
        })
      );

      res.json({
        success: true,
        project,
        requirement,
        tasks: tasksWithOutputs
      });
    } catch (error) {
      console.error("Error getting project:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "获取项目失败"
      });
    }
  });

  // 获取所有项目
  app.get("/api/projects", async (req, res) => {
    try {
      const projects = await storage.getAllProjects();
      res.json({ success: true, projects });
    } catch (error) {
      console.error("Error getting projects:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "获取项目列表失败"
      });
    }
  });

  // 智能体任务迭代优化
  app.post("/api/tasks/:id/iterate", async (req, res) => {
    try {
      const taskId = parseInt(req.params.id);
      const task = await storage.getAgentTask(taskId);
      
      if (!task) {
        return res.status(404).json({ success: false, error: "任务不存在" });
      }

      // 检查任务状态，防止并发执行
      if (task.status === "running" || task.status === "pending") {
        return res.status(409).json({ 
          success: false, 
          error: "任务正在执行中，请稍后再试" 
        });
      }

      const project = await storage.getProject(task.projectId);
      if (!project) {
        return res.status(404).json({ success: false, error: "项目不存在" });
      }

      const requirement = await storage.getRequirementByProjectId(task.projectId);
      if (!requirement) {
        return res.status(404).json({ success: false, error: "需求不存在" });
      }

      // 删除旧输出
      await storage.deleteTaskOutputs(taskId);

      // 重置任务状态
      await storage.updateAgentTaskStatus(taskId, "pending", 0, undefined);

      // 后台异步重新执行该智能体任务
      runSingleAgent(task.projectId, task.agentType, requirement, project).catch(error => {
        console.error("Agent iteration error:", error);
      });

      res.json({
        success: true,
        message: "智能体迭代任务已启动"
      });
    } catch (error) {
      console.error("Error iterating task:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "迭代任务失败"
      });
    }
  });

  // 获取知识库
  app.get("/api/knowledge", async (req, res) => {
    try {
      const knowledge = await storage.getAllKnowledgeBase();
      res.json({ success: true, knowledge });
    } catch (error) {
      console.error("Error getting knowledge base:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "获取知识库失败"
      });
    }
  });

  // 系统管理路由
  app.use("/api/admin", adminRoutes);

  // RAG知识库文档管理路由
  const documentProcessor = new DocumentProcessor();
  const embeddingService = new EmbeddingService();
  const { RagQueryService } = await import('./services/ragQueryService');
  const ragQueryService = new RagQueryService();

  // 上传并处理RAG文档
  app.post("/api/rag/documents/upload", async (req, res) => {
    if (!objectStorageEnabled) {
      return res.status(503).json({ error: "对象存储服务未配置" });
    }

    try {
      const { title, category, description, tags, fileUrl, filename, fileType, fileSize } = req.body;

      if (!title || !category || !fileUrl || !filename || !fileType || !fileSize) {
        return res.status(400).json({ error: "缺少必需字段" });
      }

      // 从filename提取文件扩展名，而不是使用MIME类型
      const fileExtension = filename.split('.').pop()?.toLowerCase() || '';
      
      // 验证文件类型
      const supportedTypes = ['pdf', 'docx', 'doc', 'txt'];
      if (!supportedTypes.includes(fileExtension)) {
        return res.status(400).json({ 
          error: `不支持的文件类型: ${fileExtension}。支持的类型: ${supportedTypes.join(', ')}` 
        });
      }

      // 创建文档记录
      const document = await storage.createKnowledgeDocument({
        title,
        filename,
        fileUrl,
        fileType: fileExtension, // 使用扩展名而不是MIME类型
        fileSize,
        category,
        description,
        tags: tags || [],
        uploadedBy: "system",
        status: "processing",
      });

      // 后台异步处理文档（使用扩展名）
      processDocumentAsync(document.id, fileUrl, fileExtension).catch(error => {
        console.error(`文档处理失败 (ID: ${document.id}):`, error);
      });

      res.json({ success: true, document });
    } catch (error) {
      console.error("上传文档失败:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "上传文档失败" 
      });
    }
  });

  // 后台异步处理文档
  async function processDocumentAsync(documentId: number, fileUrl: string, fileType: string) {
    try {
      // 从对象存储下载文件
      const objectStorageService = new ObjectStorageService();
      const fileBuffer = await objectStorageService.downloadObjectAsBuffer(fileUrl);

      // 提取并分块文本
      const processed = await documentProcessor.processDocument(fileBuffer, fileType);

      // 生成embeddings并存储
      for (const chunk of processed.chunks) {
        try {
          const embeddingResult = await embeddingService.generateEmbedding(chunk.chunkText);
          
          await storage.createKnowledgeChunk({
            documentId,
            chunkIndex: chunk.chunkIndex,
            chunkText: chunk.chunkText,
            embedding: embeddingResult.embedding,
            metadata: chunk.metadata,
            tokenCount: embeddingResult.tokenCount,
          });
        } catch (embedError) {
          console.error(`生成chunk ${chunk.chunkIndex} embedding失败:`, embedError);
        }
      }

      // 更新文档状态为已完成
      await storage.updateKnowledgeDocument(documentId, {
        status: "completed",
        chunkCount: processed.chunks.length,
      });

      console.log(`文档处理完成 (ID: ${documentId}), 共${processed.chunks.length}个块`);
    } catch (error) {
      console.error(`处理文档失败 (ID: ${documentId}):`, error);
      await storage.updateKnowledgeDocument(documentId, {
        status: "failed",
        processingError: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // 获取RAG文档列表
  app.get("/api/rag/documents", async (req, res) => {
    try {
      const documents = await storage.getAllKnowledgeDocuments();
      res.json({ success: true, documents });
    } catch (error) {
      console.error("获取文档列表失败:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "获取文档列表失败" 
      });
    }
  });

  // 删除RAG文档
  app.delete("/api/rag/documents/:id", async (req, res) => {
    try {
      const documentId = parseInt(req.params.id);
      await storage.deleteKnowledgeDocument(documentId);
      res.json({ success: true });
    } catch (error) {
      console.error("删除文档失败:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "删除文档失败" 
      });
    }
  });

  // 获取RAG文档详情（包含分块信息）
  app.get("/api/rag/documents/:id/details", async (req, res) => {
    try {
      const documentId = parseInt(req.params.id);
      const documents = await storage.getAllKnowledgeDocuments();
      const document = documents.find(d => d.id === documentId);
      
      if (!document) {
        return res.status(404).json({ error: "文档不存在" });
      }

      const chunks = await storage.getKnowledgeChunksByDocumentId(documentId);
      
      res.json({ 
        success: true, 
        document,
        chunks,
        stats: {
          totalChunks: chunks.length,
          avgChunkLength: chunks.length > 0 
            ? Math.round(chunks.reduce((sum, c) => sum + c.text.length, 0) / chunks.length)
            : 0
        }
      });
    } catch (error) {
      console.error("获取文档详情失败:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "获取文档详情失败" 
      });
    }
  });

  // RAG查询API
  app.post("/api/rag/query", async (req, res) => {
    try {
      const { queryText, topK, similarityThreshold, rerank, userId, sessionId } = req.body;

      if (!queryText) {
        return res.status(400).json({ error: "缺少查询文本" });
      }

      const result = await ragQueryService.query(storage, queryText, {
        topK: topK || 5,
        similarityThreshold: similarityThreshold || 0.3,
        rerank: rerank !== false, // 默认开启重排序
        userId,
        sessionId
      });

      res.json({ success: true, result });
    } catch (error) {
      console.error("RAG查询失败:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "查询失败" 
      });
    }
  });

  // 获取查询历史
  app.get("/api/rag/queries", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const queries = await storage.getAllRagQueries(limit);
      res.json({ success: true, queries });
    } catch (error) {
      console.error("获取查询历史失败:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "获取查询历史失败" 
      });
    }
  });

  // 提交查询反馈
  app.post("/api/rag/feedback", async (req, res) => {
    try {
      const { queryId, feedbackType, rating, comment, correctedAnswer, relevantChunkIds, userId } = req.body;

      if (!queryId || !feedbackType) {
        return res.status(400).json({ error: "缺少必需字段" });
      }

      const feedback = await storage.createRagFeedback({
        queryId,
        feedbackType,
        rating,
        comment,
        correctedAnswer,
        relevantChunkIds: relevantChunkIds || [],
        userId
      });

      res.json({ success: true, feedback });
    } catch (error) {
      console.error("提交反馈失败:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "提交反馈失败" 
      });
    }
  });

  // 获取查询的反馈
  app.get("/api/rag/queries/:id/feedback", async (req, res) => {
    try {
      const queryId = parseInt(req.params.id);
      const feedback = await storage.getRagFeedbackByQueryId(queryId);
      res.json({ success: true, feedback });
    } catch (error) {
      console.error("获取反馈失败:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "获取反馈失败" 
      });
    }
  });

  const httpServer = createServer(app);

  // 设置WebSocket服务器用于实时项目更新
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });
  
  wss.on("connection", (ws, req) => {
    const url = new URL(req.url || "", `http://${req.headers.host}`);
    const projectId = parseInt(url.searchParams.get("projectId") || "0");
    
    if (projectId > 0) {
      // 将客户端添加到对应项目的订阅列表
      if (!wsClients.has(projectId)) {
        wsClients.set(projectId, new Set());
      }
      wsClients.get(projectId)!.add(ws);
      
      console.log(`WebSocket client connected for project ${projectId}`);
      
      ws.on("close", () => {
        const clients = wsClients.get(projectId);
        if (clients) {
          clients.delete(ws);
          if (clients.size === 0) {
            wsClients.delete(projectId);
          }
        }
        console.log(`WebSocket client disconnected from project ${projectId}`);
      });
      
      // 发送初始连接确认
      ws.send(JSON.stringify({ 
        type: "connected", 
        projectId,
        message: "已连接到项目实时更新" 
      }));
    } else {
      ws.close();
    }
  });

  return httpServer;
}

// 执行单个智能体（用于迭代优化）
async function runSingleAgent(projectId: number, agentType: string, requirement: any, project: any) {
  try {
    const tasks = await storage.getAgentTasksByProjectId(projectId);
    const task = tasks.find(t => t.agentType === agentType);
    
    if (!task) {
      throw new Error(`任务类型 ${agentType} 未找到`);
    }

    // 获取前置任务的输出（用于需要依赖的智能体）
    const allTasksWithOutputs = await Promise.all(
      tasks.map(async (t) => {
        const outputs = await storage.getTaskOutputsByTaskId(t.id);
        return {
          agentType: t.agentType,
          outputs: outputs.length > 0 ? outputs[0].content : null
        };
      })
    );

    const getOutput = (type: string) => {
      const taskOutput = allTasksWithOutputs.find(t => t.agentType === type);
      return taskOutput?.outputs;
    };

    // 根据智能体类型执行相应的逻辑
    switch (agentType) {
      case "market_intelligence": {
        await storage.updateAgentTaskStatus(task.id, "running", 0, "正在重新收集市场情报...");
        broadcastProjectUpdate(projectId, "analyzing", agentType, 0);
        
        const marketIntelligence = new MarketIntelligenceAgent();
        const result = await marketIntelligence.analyze({
          industry: project.industry,
          regulatoryType: project.regulatoryType,
          requirementDescription: requirement.description,
          competitorAnalysis: true
        }, async (progress, message) => {
          await storage.updateAgentTaskStatus(task.id, "running", progress, message);
          broadcastProjectUpdate(projectId, "analyzing", agentType, progress);
        });

        await storage.createTaskOutput({
          taskId: task.id,
          outputType: "intelligence",
          content: result,
          summary: result.summary
        });

        await storage.completeAgentTask(task.id);
        broadcastProjectUpdate(projectId, "analyzing", agentType, 100);
        break;
      }

      case "business_analyst": {
        await storage.updateAgentTaskStatus(task.id, "running", 0, "正在重新分析客户需求...");
        broadcastProjectUpdate(projectId, "analyzing", agentType, 0);
        
        const businessAnalyst = new BusinessAnalystAgent();
        const result = await businessAnalyst.analyze({
          clientName: project.clientName,
          industry: project.industry,
          regulatoryType: project.regulatoryType,
          description: requirement.description,
          budget: requirement.budget,
          timeline: requirement.timeline,
          tags: requirement.tags
        }, async (progress, message) => {
          await storage.updateAgentTaskStatus(task.id, "running", progress, message);
          broadcastProjectUpdate(projectId, "analyzing", agentType, progress);
        });

        await storage.createTaskOutput({
          taskId: task.id,
          outputType: "analysis",
          content: result,
          summary: result.summary
        });

        await storage.completeAgentTask(task.id);
        broadcastProjectUpdate(projectId, "analyzing", agentType, 100);
        break;
      }

      case "solution_designer": {
        const analysisResult = getOutput("business_analyst");
        if (!analysisResult) {
          throw new Error("业务分析结果不存在，无法重新执行方案设计");
        }

        await storage.updateAgentTaskStatus(task.id, "running", 0, "正在重新设计技术方案...");
        broadcastProjectUpdate(projectId, "analyzing", agentType, 0);
        
        const solutionDesigner = new SolutionDesignerAgent();
        const result = await solutionDesigner.design({
          projectName: project.name,
          businessAnalysis: analysisResult,
          clientRequirements: requirement.description,
          budget: requirement.budget,
          timeline: requirement.timeline
        }, async (progress, message) => {
          await storage.updateAgentTaskStatus(task.id, "running", progress, message);
          broadcastProjectUpdate(projectId, "analyzing", agentType, progress);
        });

        await storage.createTaskOutput({
          taskId: task.id,
          outputType: "solution",
          content: result,
          summary: result.summary
        });

        await storage.completeAgentTask(task.id);
        broadcastProjectUpdate(projectId, "analyzing", agentType, 100);
        break;
      }

      case "cost_estimator": {
        const designResult = getOutput("solution_designer");
        if (!designResult) {
          throw new Error("方案设计结果不存在，无法重新执行成本估算");
        }

        await storage.updateAgentTaskStatus(task.id, "running", 0, "正在重新进行成本估算...");
        broadcastProjectUpdate(projectId, "analyzing", agentType, 0);
        
        const costEstimator = new CostEstimatorAgent();
        const result = await costEstimator.estimate({
          projectName: project.name,
          solutionDesign: designResult,
          timeline: requirement.timeline
        }, async (progress, message) => {
          await storage.updateAgentTaskStatus(task.id, "running", progress, message);
          broadcastProjectUpdate(projectId, "analyzing", agentType, progress);
        });

        await storage.createTaskOutput({
          taskId: task.id,
          outputType: "cost_estimate",
          content: result,
          summary: result.summary
        });

        await storage.completeAgentTask(task.id);
        broadcastProjectUpdate(projectId, "analyzing", agentType, 100);
        break;
      }

      case "project_manager": {
        const analysisResult = getOutput("business_analyst");
        const designResult = getOutput("solution_designer");
        const costResult = getOutput("cost_estimator");

        if (!analysisResult || !designResult || !costResult) {
          throw new Error("前置任务结果不完整，无法重新执行项目管理规划");
        }

        await storage.updateAgentTaskStatus(task.id, "running", 0, "正在重新制定项目计划...");
        broadcastProjectUpdate(projectId, "analyzing", agentType, 0);
        
        const projectManager = new ProjectManagerAgent();
        const result = await projectManager.plan({
          projectName: project.name,
          businessAnalysis: analysisResult,
          solutionDesign: designResult,
          costEstimation: costResult,
          timeline: requirement.timeline
        }, async (progress, message) => {
          await storage.updateAgentTaskStatus(task.id, "running", progress, message);
          broadcastProjectUpdate(projectId, "analyzing", agentType, progress);
        });

        await storage.createTaskOutput({
          taskId: task.id,
          outputType: "plan",
          content: result,
          summary: result.summary
        });

        await storage.completeAgentTask(task.id);
        broadcastProjectUpdate(projectId, "analyzing", agentType, 100);
        break;
      }

      case "document_generator": {
        const analysisResult = getOutput("business_analyst");
        const designResult = getOutput("solution_designer");
        const costResult = getOutput("cost_estimator");

        if (!analysisResult || !designResult || !costResult) {
          throw new Error("前置任务结果不完整，无法重新生成文档");
        }

        await storage.updateAgentTaskStatus(task.id, "running", 0, "正在重新生成项目文档...");
        broadcastProjectUpdate(projectId, "analyzing", agentType, 0);
        
        const documentGenerator = new DocumentGeneratorAgent();
        const result = await documentGenerator.generate({
          projectName: project.name,
          clientName: project.clientName,
          businessAnalysis: analysisResult,
          solutionDesign: designResult,
          costEstimation: costResult,
          documentType: "all"
        }, async (progress, message) => {
          await storage.updateAgentTaskStatus(task.id, "running", progress, message);
          broadcastProjectUpdate(projectId, "analyzing", agentType, progress);
        });

        await storage.createTaskOutput({
          taskId: task.id,
          outputType: "document",
          content: result,
          summary: result.summary
        });

        await storage.completeAgentTask(task.id);
        broadcastProjectUpdate(projectId, "analyzing", agentType, 100);
        break;
      }

      default:
        throw new Error(`未知的智能体类型: ${agentType}`);
    }

  } catch (error) {
    console.error(`智能体 ${agentType} 迭代执行失败:`, error);
    const task = await storage.getAgentTasksByProjectId(projectId);
    const failedTask = task.find(t => t.agentType === agentType);
    if (failedTask) {
      await storage.updateAgentTaskStatus(failedTask.id, "failed", 0, `执行失败: ${error instanceof Error ? error.message : "未知错误"}`);
      broadcastProjectUpdate(projectId, "failed", agentType, 0, "执行失败");
    }
    throw error;
  }
}

// 智能体工作流程
async function runAgentWorkflow(projectId: number, requirement: any, project: any) {
  try {
    const tasks = await storage.getAgentTasksByProjectId(projectId);
    
    // 0. 市场情报分析（并行执行）
    const marketIntelligenceTask = tasks.find(t => t.agentType === "market_intelligence");
    let intelligenceResult = null;
    if (marketIntelligenceTask) {
      try {
        await storage.updateAgentTaskStatus(marketIntelligenceTask.id, "running", 0, "正在收集市场情报...");
        broadcastProjectUpdate(projectId, "analyzing", "market_intelligence", 0);
        
        const marketIntelligence = new MarketIntelligenceAgent();
        intelligenceResult = await marketIntelligence.analyze({
          industry: project.industry,
          regulatoryType: project.regulatoryType,
          requirementDescription: requirement.description, // 传入需求描述进行精准市场调研
          competitorAnalysis: true
        }, async (progress, message) => {
          await storage.updateAgentTaskStatus(marketIntelligenceTask.id, "running", progress, message);
          broadcastProjectUpdate(projectId, "analyzing", "market_intelligence", progress);
        });

        await storage.createTaskOutput({
          taskId: marketIntelligenceTask.id,
          outputType: "intelligence",
          content: intelligenceResult,
          summary: intelligenceResult.summary
        });

        await storage.completeAgentTask(marketIntelligenceTask.id);
        broadcastProjectUpdate(projectId, "analyzing", "market_intelligence", 100);
      } catch (error) {
        console.error("市场情报分析失败:", error);
        await storage.updateAgentTaskStatus(marketIntelligenceTask.id, "failed", 0, "市场情报分析失败");
        throw error;
      }
    } else {
      throw new Error("市场情报任务未找到");
    }

    // 1. 业务分析
    const businessAnalystTask = tasks.find(t => t.agentType === "business_analyst");
    let analysisResult;
    if (businessAnalystTask) {
      await storage.updateAgentTaskStatus(businessAnalystTask.id, "running", 0, "正在分析客户需求...");
      broadcastProjectUpdate(projectId, "analyzing", "business_analyst", 0);
      
      const businessAnalyst = new BusinessAnalystAgent();
      analysisResult = await businessAnalyst.analyze({
        clientName: project.clientName,
        industry: project.industry,
        regulatoryType: project.regulatoryType,
        description: requirement.description,
        budget: requirement.budget,
        timeline: requirement.timeline,
        tags: requirement.tags
      }, async (progress, message) => {
        await storage.updateAgentTaskStatus(businessAnalystTask.id, "running", progress, message);
        broadcastProjectUpdate(projectId, "analyzing", "business_analyst", progress);
      });

      // 保存输出
      await storage.createTaskOutput({
        taskId: businessAnalystTask.id,
        outputType: "analysis",
        content: analysisResult,
        summary: analysisResult.summary
      });

      await storage.completeAgentTask(businessAnalystTask.id);
      broadcastProjectUpdate(projectId, "analyzing", "business_analyst", 100);

    } else {
      throw new Error("业务分析任务未找到");
    }

    // 2. 方案设计
    const solutionDesignerTask = tasks.find(t => t.agentType === "solution_designer");
    let designResult;
    if (solutionDesignerTask) {
      await storage.updateAgentTaskStatus(solutionDesignerTask.id, "running", 0, "正在设计技术方案...");
      broadcastProjectUpdate(projectId, "analyzing", "solution_designer", 0);
      
      const solutionDesigner = new SolutionDesignerAgent();
      designResult = await solutionDesigner.design({
        projectName: project.name,
        businessAnalysis: analysisResult,
        clientRequirements: requirement.description,
        budget: requirement.budget,
        timeline: requirement.timeline
      }, async (progress, message) => {
        await storage.updateAgentTaskStatus(solutionDesignerTask.id, "running", progress, message);
        broadcastProjectUpdate(projectId, "analyzing", "solution_designer", progress);
      });

        await storage.createTaskOutput({
          taskId: solutionDesignerTask.id,
          outputType: "solution",
          content: designResult,
          summary: designResult.summary
        });

      await storage.completeAgentTask(solutionDesignerTask.id);
      broadcastProjectUpdate(projectId, "analyzing", "solution_designer", 100);
    } else {
      throw new Error("方案设计任务未找到");
    }

    // 3. 成本估算
    const costEstimatorTask = tasks.find(t => t.agentType === "cost_estimator");
    let costResult;
    if (costEstimatorTask) {
      await storage.updateAgentTaskStatus(costEstimatorTask.id, "running", 0, "正在进行成本估算...");
      broadcastProjectUpdate(projectId, "analyzing", "cost_estimator", 0);
      
      const costEstimator = new CostEstimatorAgent();
      costResult = await costEstimator.estimate({
        projectName: project.name,
        solutionDesign: designResult,
        timeline: requirement.timeline
      }, async (progress, message) => {
        await storage.updateAgentTaskStatus(costEstimatorTask.id, "running", progress, message);
        broadcastProjectUpdate(projectId, "analyzing", "cost_estimator", progress);
      });

          await storage.createTaskOutput({
            taskId: costEstimatorTask.id,
            outputType: "cost_estimate",
            content: costResult,
            summary: costResult.summary
          });

      await storage.completeAgentTask(costEstimatorTask.id);
      broadcastProjectUpdate(projectId, "analyzing", "cost_estimator", 100);
    } else {
      throw new Error("成本估算任务未找到");
    }

    // 4. 项目管理规划
    const projectManagerTask = tasks.find(t => t.agentType === "project_manager");
    let projectPlan;
    if (projectManagerTask) {
      await storage.updateAgentTaskStatus(projectManagerTask.id, "running", 0, "正在制定项目计划...");
      broadcastProjectUpdate(projectId, "analyzing", "project_manager", 0);
      
      const projectManager = new ProjectManagerAgent();
      projectPlan = await projectManager.plan({
        projectName: project.name,
        businessAnalysis: analysisResult,
        solutionDesign: designResult,
        costEstimation: costResult,
        timeline: requirement.timeline
      }, async (progress, message) => {
        await storage.updateAgentTaskStatus(projectManagerTask.id, "running", progress, message);
        broadcastProjectUpdate(projectId, "analyzing", "project_manager", progress);
      });

      await storage.createTaskOutput({
        taskId: projectManagerTask.id,
        outputType: "plan",
        content: projectPlan,
        summary: projectPlan.summary
      });

      await storage.completeAgentTask(projectManagerTask.id);
      broadcastProjectUpdate(projectId, "analyzing", "project_manager", 100);
    }

    // 5. 文档生成
    const documentGeneratorTask = tasks.find(t => t.agentType === "document_generator");
    if (documentGeneratorTask) {
      await storage.updateAgentTaskStatus(documentGeneratorTask.id, "running", 0, "正在生成项目文档...");
      broadcastProjectUpdate(projectId, "analyzing", "document_generator", 0);
      
      const documentGenerator = new DocumentGeneratorAgent();
      const documents = await documentGenerator.generate({
        projectName: project.name,
        clientName: project.clientName,
        businessAnalysis: analysisResult,
        solutionDesign: designResult,
        costEstimation: costResult,
        documentType: "all"
      }, async (progress, message) => {
        await storage.updateAgentTaskStatus(documentGeneratorTask.id, "running", progress, message);
        broadcastProjectUpdate(projectId, "analyzing", "document_generator", progress);
      });

      await storage.createTaskOutput({
        taskId: documentGeneratorTask.id,
        outputType: "document",
        content: documents,
        summary: documents.summary
      });

      await storage.completeAgentTask(documentGeneratorTask.id);
      broadcastProjectUpdate(projectId, "analyzing", "document_generator", 100);
    }

    // 6. 生成Word文档
    try {
      broadcastProjectUpdate(projectId, "analyzing", "document_generator", 90, "正在生成Word文档...");
      
      // 收集所有智能体的输出
      const allTasks = await storage.getAgentTasksByProjectId(projectId);
      const agentOutputs = [];
      
      for (const task of allTasks) {
        const outputs = await storage.getTaskOutputsByTaskId(task.id);
        if (outputs && outputs.length > 0) {
          agentOutputs.push({
            agentType: task.agentType,
            content: outputs[0].content,
            summary: outputs[0].summary || undefined
          });
        }
      }
      
      // 生成Word文档
      const wordDoc = await generateWordDocument(
        project.name,
        project.clientName,
        agentOutputs
      );
      
      // 将文档转换为Buffer
      const buffer = await Packer.toBuffer(wordDoc);
      
      // 检查对象存储是否可用
      const privateDir = process.env.PRIVATE_OBJECT_DIR;
      const publicPaths = process.env.PUBLIC_OBJECT_SEARCH_PATHS;
      const objectStorageAvailable = !!(privateDir && publicPaths);
      
      // 如果对象存储可用，上传文档
      if (objectStorageAvailable) {
        try {
          const objectStorageService = new ObjectStorageService();
          const fileName = `project-${projectId}-${Date.now()}.docx`;
          // 使用完整的私有对象目录路径
          let objectPath = `${privateDir}/documents/${fileName}`;
          // 确保路径以 / 开头
          if (!objectPath.startsWith('/')) {
            objectPath = `/${objectPath}`;
          }
          
          console.log(`正在上传Word文档到: ${objectPath}`);
          
          // 上传到对象存储
          await objectStorageService.uploadObject(objectPath, buffer, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
          
          // 设置ACL为public（允许下载）
          await objectStorageService.setObjectPermission(objectPath, ObjectPermission.READ);
          
          // 生成下载URL（移除开头的/）
          const normalizedPath = objectPath.startsWith('/') ? objectPath.substring(1) : objectPath;
          const documentUrl = `/objects/${encodeURIComponent(normalizedPath)}`;
          
          // 更新项目的documentUrl字段
          await storage.updateProject(projectId, { documentUrl });
          
          console.log(`Word文档已生成并上传: ${documentUrl}`);
        } catch (uploadError) {
          console.error("上传Word文档失败:", uploadError);
          console.error("错误详情:", uploadError instanceof Error ? uploadError.message : String(uploadError));
          // 即使上传失败，也不影响项目完成
        }
      } else {
        console.log("对象存储未配置（PRIVATE_OBJECT_DIR或PUBLIC_OBJECT_SEARCH_PATHS缺失），跳过Word文档上传");
      }
    } catch (docError) {
      console.error("生成Word文档失败:", docError);
      // 即使文档生成失败，也不影响项目完成
    }

    // 更新项目状态为完成
    await storage.updateProjectStatus(projectId, "completed");
    
    // 广播项目完成状态
    broadcastProjectUpdate(projectId, "completed");
  } catch (error) {
    console.error("Agent workflow error:", error);
    await storage.updateProjectStatus(projectId, "failed");
    broadcastProjectUpdate(projectId, "failed");
    throw error;
  }
}

// 在文件末尾添加WebSocket服务器初始化代码到最后的return之前
