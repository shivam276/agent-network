// Orchestrator - Main coordination hub

import { Task, ImplementationPlan, AnalysisResult, AgentCapability } from './shared/types';
import { TaskParser } from './parser/taskParser';
import { AgentRegistry } from './router/agentRegistry';
import { TaskRouter } from './router/taskRouter';
import { PlanAggregator } from './planner/planAggregator';

export class Orchestrator {
  private taskParser: TaskParser;
  private agentRegistry: AgentRegistry;
  private taskRouter: TaskRouter;
  private planAggregator: PlanAggregator;
  private pendingAnalyses: Map<string, AnalysisResult[]> = new Map();

  constructor() {
    this.taskParser = new TaskParser();
    this.agentRegistry = new AgentRegistry();
    this.taskRouter = new TaskRouter(this.agentRegistry);
    this.planAggregator = new PlanAggregator();
  }

  /**
   * Register a new agent
   */
  registerAgent(capability: AgentCapability): void {
    this.agentRegistry.register(capability);
  }

  /**
   * Unregister an agent
   */
  unregisterAgent(agentId: string): void {
    this.agentRegistry.unregister(agentId);
  }

  /**
   * Submit a new task
   */
  async submitTask(description: string): Promise<ImplementationPlan> {
    console.log('=== Submitting New Task ===');

    // Parse task
    const task = await this.taskParser.parse(description);
    console.log(`Task parsed: ${task.id}`);
    console.log(`Priority: ${task.priority}`);
    console.log(`Stakeholders: ${task.stakeholders.join(', ')}`);

    // Route to relevant agents
    const relevantAgents = this.taskRouter.routeTask(task);
    console.log(`Routed to ${relevantAgents.length} agents`);

    // Collect analyses (in production, this would be async with real agents)
    const analyses = await this.collectAnalyses(task, relevantAgents);
    console.log(`Collected ${analyses.length} analyses`);

    // Aggregate into plan
    const plan = await this.planAggregator.aggregate(task, analyses);
    console.log(`Plan generated with ${plan.phases.length} phases`);

    return plan;
  }

  /**
   * Collect analyses from agents
   */
  private async collectAnalyses(task: Task, agents: AgentCapability[]): Promise<AnalysisResult[]> {
    // In production, this would send messages to actual agents and wait for responses
    // For demo, we'll simulate responses

    const analyses: AnalysisResult[] = [];

    for (const agent of agents) {
      // Simulated analysis (would call actual agent in production)
      const analysis: AnalysisResult = {
        agentId: agent.agentId,
        teamId: agent.teamId,
        affectedComponents: this.simulateComponentDetection(task, agent),
        requiredChanges: this.simulateChangeGeneration(task, agent),
        risks: this.simulateRiskAssessment(task, agent),
        estimatedEffort: Math.floor(Math.random() * 20) + 5,
        dependencies: agent.dependencies,
        confidence: 0.7 + Math.random() * 0.3,
      };

      analyses.push(analysis);
    }

    return analyses;
  }

  /**
   * Simulate component detection (placeholder for real implementation)
   */
  private simulateComponentDetection(task: Task, agent: AgentCapability): any[] {
    return agent.domains.slice(0, 2).map((domain, i) => ({
      id: `comp-${agent.teamId}-${i}`,
      name: `${domain}-service`,
      type: 'service' as const,
      path: `/src/${domain}`,
      teamId: agent.teamId,
      dependencies: [],
    }));
  }

  /**
   * Simulate change generation
   */
  private simulateChangeGeneration(task: Task, agent: AgentCapability): any[] {
    return [{
      componentId: `comp-${agent.teamId}-0`,
      type: 'modify' as const,
      description: `Update to support: ${task.description.substring(0, 30)}...`,
      effort: Math.floor(Math.random() * 8) + 2,
      risk: Math.random() > 0.7 ? 'high' : 'medium' as const,
    }];
  }

  /**
   * Simulate risk assessment
   */
  private simulateRiskAssessment(task: Task, agent: AgentCapability): any[] {
    if (Math.random() > 0.5) {
      return [{
        id: `risk-${Date.now()}`,
        description: 'Potential integration complexity',
        severity: 'medium' as const,
        mitigation: 'Add integration tests',
        affectedComponents: [],
      }];
    }
    return [];
  }

  /**
   * Get system status
   */
  getStatus(): {
    agents: number;
    pendingTasks: number;
    messages: number;
  } {
    const stats = this.taskRouter.getStats();
    return {
      agents: this.agentRegistry.getAllAgents().length,
      pendingTasks: this.pendingAnalyses.size,
      messages: stats.pendingMessages,
    };
  }

  /**
   * Get all registered agents
   */
  getAgents(): AgentCapability[] {
    return this.agentRegistry.getAllAgents();
  }
}
