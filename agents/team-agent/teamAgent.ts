// Team Agent - Specialized agent for a team

import {
  BaseAgent
} from '../base-agent/agent';
import {
  AgentCapability,
  Task,
  AnalysisResult,
  Component,
  Change,
  Risk,
  AgentMessage,
} from '../shared/types';

export class TeamAgent extends BaseAgent {
  private codebaseIndex: Map<string, string[]> = new Map(); // file -> keywords

  constructor(capability: AgentCapability) {
    super(capability);
    this.initializeCodebaseIndex();
  }

  /**
   * Initialize codebase index
   */
  private async initializeCodebaseIndex(): Promise<void> {
    // In production, this would scan actual codebase
    // For now, we'll use mock data
    console.log(`Initializing codebase index for team ${this.capability.teamId}`);
  }

  /**
   * Process incoming messages
   */
  protected processMessage(message: AgentMessage): void {
    switch (message.type) {
      case 'task':
        this.handleTaskAssignment(message);
        break;
      case 'query':
        this.handleQuery(message);
        break;
      case 'conflict':
        this.handleConflict(message);
        break;
      default:
        console.log(`Unknown message type: ${message.type}`);
    }
  }

  /**
   * Handle task assignment
   */
  private async handleTaskAssignment(message: AgentMessage): Promise<void> {
    const task = message.payload.task as Task;

    // Analyze task
    const analysis = await this.analyzeTask(task);

    // Send analysis back to orchestrator
    const response = this.sendMessage(
      message.from,
      'response',
      { analysis, taskId: task.id }
    );

    console.log(`Team ${this.capability.teamId} analyzed task ${task.id}`);
  }

  /**
   * Handle query from another agent
   */
  private handleQuery(message: AgentMessage): void {
    // Respond to queries about components, APIs, etc.
    const query = message.payload.query;
    const response = this.answerQuery(query);

    this.sendMessage(message.from, 'response', response);
  }

  /**
   * Handle conflict resolution
   */
  private handleConflict(message: AgentMessage): void {
    // Participate in conflict resolution
    const conflict = message.payload;
    console.log(`Conflict received: ${conflict.issue}`);
  }

  /**
   * Analyze a task
   */
  async analyzeTask(task: Task): Promise<AnalysisResult> {
    const components = await this.findAffectedComponents(task);
    const changes = await this.generateChanges(task, components);
    const risks = await this.assessRisks(task, changes);

    const totalEffort = changes.reduce((sum, change) => sum + change.effort, 0);

    return {
      agentId: this.capability.agentId,
      teamId: this.capability.teamId,
      affectedComponents: components,
      requiredChanges: changes,
      risks,
      estimatedEffort: totalEffort,
      dependencies: this.capability.dependencies,
      confidence: 0.85, // Would be calculated based on analysis quality
    };
  }

  /**
   * Find affected components
   */
  async findAffectedComponents(task: Task): Promise<Component[]> {
    // Extract keywords from task
    const keywords = this.extractKeywords(task.description);

    // Search codebase index
    const affectedFiles: string[] = [];

    this.codebaseIndex.forEach((fileKeywords, file) => {
      const matches = keywords.some(kw =>
        fileKeywords.some(fkw => fkw.includes(kw) || kw.includes(fkw))
      );

      if (matches) {
        affectedFiles.push(file);
      }
    });

    // Convert files to components
    return affectedFiles.map(file => this.fileToComponent(file));
  }

  /**
   * Generate required changes
   */
  async generateChanges(task: Task, components: Component[]): Promise<Change[]> {
    return components.map(comp => ({
      componentId: comp.id,
      type: 'modify' as const,
      description: `Update ${comp.name} to support: ${task.description.substring(0, 50)}...`,
      effort: this.estimateEffort(comp),
      risk: this.assessComponentRisk(comp),
    }));
  }

  /**
   * Assess risks
   */
  async assessRisks(task: Task, changes: Change[]): Promise<Risk[]> {
    const risks: Risk[] = [];

    // Check for high-risk changes
    const highRiskChanges = changes.filter(c => c.risk === 'high');
    if (highRiskChanges.length > 0) {
      risks.push({
        id: `risk-${Date.now()}`,
        description: 'High-risk changes detected',
        severity: 'high',
        mitigation: 'Review changes carefully and add extra testing',
        affectedComponents: highRiskChanges.map(c => c.componentId),
      });
    }

    // Check for dependency conflicts
    if (this.capability.dependencies.length > 3) {
      risks.push({
        id: `risk-${Date.now()}-deps`,
        description: 'Multiple dependencies may be affected',
        severity: 'medium',
        mitigation: 'Coordinate with dependent teams',
        affectedComponents: [],
      });
    }

    return risks;
  }

  /**
   * Answer a query
   */
  private answerQuery(query: string): any {
    // Simple query answering (would use RAG in production)
    return {
      answer: `Team ${this.capability.teamId} can help with: ${this.capability.domains.join(', ')}`,
      relevantComponents: [],
    };
  }

  /**
   * Extract keywords from text
   */
  private extractKeywords(text: string): string[] {
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for']);

    return text
      .toLowerCase()
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.has(word))
      .map(word => word.replace(/[^a-z0-9]/g, ''))
      .filter(word => word.length > 0);
  }

  /**
   * Convert file path to component
   */
  private fileToComponent(file: string): Component {
    const name = file.split('/').pop() || file;
    const type = this.inferComponentType(file);

    return {
      id: `comp-${this.capability.teamId}-${Date.now()}`,
      name,
      type,
      path: file,
      teamId: this.capability.teamId,
      dependencies: [],
    };
  }

  /**
   * Infer component type from file path
   */
  private inferComponentType(file: string): Component['type'] {
    if (file.includes('/api/') || file.includes('controller')) return 'api';
    if (file.includes('/db/') || file.includes('model')) return 'database';
    if (file.includes('/ui/') || file.includes('component')) return 'frontend';
    if (file.includes('lib') || file.includes('util')) return 'library';
    return 'service';
  }

  /**
   * Estimate effort for a component
   */
  private estimateEffort(component: Component): number {
    // Simple heuristic (would be more sophisticated in production)
    const baseEffort = {
      service: 4,
      api: 3,
      database: 6,
      frontend: 5,
      library: 2,
    };

    return baseEffort[component.type] || 4;
  }

  /**
   * Assess component risk
   */
  private assessComponentRisk(component: Component): Change['risk'] {
    // Simple risk assessment
    if (component.dependencies.length > 5) return 'high';
    if (component.dependencies.length > 2) return 'medium';
    return 'low';
  }
}
