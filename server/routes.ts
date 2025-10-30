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
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  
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

  const httpServer = createServer(app);

  return httpServer;
}

// 智能体工作流程
async function runAgentWorkflow(projectId: number, requirement: any, project: any) {
  try {
    const tasks = await storage.getAgentTasksByProjectId(projectId);
    
    // 0. 市场情报分析（并行执行）
    const marketIntelligenceTask = tasks.find(t => t.agentType === "market_intelligence");
    let intelligenceResult = null;
    if (marketIntelligenceTask) {
      await storage.updateAgentTaskStatus(marketIntelligenceTask.id, "running", 0, "正在收集市场情报...");
      
      const marketIntelligence = new MarketIntelligenceAgent();
      intelligenceResult = await marketIntelligence.analyze({
        industry: project.industry,
        regulatoryType: project.regulatoryType,
        competitorAnalysis: true
      }, async (progress, message) => {
        await storage.updateAgentTaskStatus(marketIntelligenceTask.id, "running", progress, message);
      });

      await storage.createTaskOutput({
        taskId: marketIntelligenceTask.id,
        outputType: "intelligence",
        content: intelligenceResult,
        summary: intelligenceResult.summary
      });

      await storage.completeAgentTask(marketIntelligenceTask.id);
    }

    // 1. 业务分析
    const businessAnalystTask = tasks.find(t => t.agentType === "business_analyst");
    let analysisResult;
    if (businessAnalystTask) {
      await storage.updateAgentTaskStatus(businessAnalystTask.id, "running", 0, "正在分析客户需求...");
      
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
      });

      // 保存输出
      await storage.createTaskOutput({
        taskId: businessAnalystTask.id,
        outputType: "analysis",
        content: analysisResult,
        summary: analysisResult.summary
      });

      await storage.completeAgentTask(businessAnalystTask.id);

    } else {
      throw new Error("业务分析任务未找到");
    }

    // 2. 方案设计
    const solutionDesignerTask = tasks.find(t => t.agentType === "solution_designer");
    let designResult;
    if (solutionDesignerTask) {
      await storage.updateAgentTaskStatus(solutionDesignerTask.id, "running", 0, "正在设计技术方案...");
      
      const solutionDesigner = new SolutionDesignerAgent();
      designResult = await solutionDesigner.design({
        projectName: project.name,
        businessAnalysis: analysisResult,
        clientRequirements: requirement.description,
        budget: requirement.budget,
        timeline: requirement.timeline
      }, async (progress, message) => {
        await storage.updateAgentTaskStatus(solutionDesignerTask.id, "running", progress, message);
      });

        await storage.createTaskOutput({
          taskId: solutionDesignerTask.id,
          outputType: "solution",
          content: designResult,
          summary: designResult.summary
        });

      await storage.completeAgentTask(solutionDesignerTask.id);
    } else {
      throw new Error("方案设计任务未找到");
    }

    // 3. 成本估算
    const costEstimatorTask = tasks.find(t => t.agentType === "cost_estimator");
    let costResult;
    if (costEstimatorTask) {
      await storage.updateAgentTaskStatus(costEstimatorTask.id, "running", 0, "正在进行成本估算...");
      
      const costEstimator = new CostEstimatorAgent();
      costResult = await costEstimator.estimate({
        projectName: project.name,
        solutionDesign: designResult,
        timeline: requirement.timeline
      }, async (progress, message) => {
        await storage.updateAgentTaskStatus(costEstimatorTask.id, "running", progress, message);
      });

          await storage.createTaskOutput({
            taskId: costEstimatorTask.id,
            outputType: "cost_estimate",
            content: costResult,
            summary: costResult.summary
          });

      await storage.completeAgentTask(costEstimatorTask.id);
    } else {
      throw new Error("成本估算任务未找到");
    }

    // 4. 项目管理规划
    const projectManagerTask = tasks.find(t => t.agentType === "project_manager");
    let projectPlan;
    if (projectManagerTask) {
      await storage.updateAgentTaskStatus(projectManagerTask.id, "running", 0, "正在制定项目计划...");
      
      const projectManager = new ProjectManagerAgent();
      projectPlan = await projectManager.plan({
        projectName: project.name,
        businessAnalysis: analysisResult,
        solutionDesign: designResult,
        costEstimation: costResult,
        timeline: requirement.timeline
      }, async (progress, message) => {
        await storage.updateAgentTaskStatus(projectManagerTask.id, "running", progress, message);
      });

      await storage.createTaskOutput({
        taskId: projectManagerTask.id,
        outputType: "plan",
        content: projectPlan,
        summary: projectPlan.summary
      });

      await storage.completeAgentTask(projectManagerTask.id);
    }

    // 5. 文档生成
    const documentGeneratorTask = tasks.find(t => t.agentType === "document_generator");
    if (documentGeneratorTask) {
      await storage.updateAgentTaskStatus(documentGeneratorTask.id, "running", 0, "正在生成项目文档...");
      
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
      });

      await storage.createTaskOutput({
        taskId: documentGeneratorTask.id,
        outputType: "document",
        content: documents,
        summary: documents.summary
      });

      await storage.completeAgentTask(documentGeneratorTask.id);
    }

    // 更新项目状态为完成
    await storage.updateProjectStatus(projectId, "completed");
  } catch (error) {
    console.error("Agent workflow error:", error);
    await storage.updateProjectStatus(projectId, "failed");
    throw error;
  }
}
