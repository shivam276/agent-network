// Base Agent - Foundation for all team agents

import {
  AgentCapability,
  Task,
  AnalysisResult,
  Component,
  Change,
  Risk,
  AgentMessage,
} from '../shared/types';

export abstract class BaseAgent {
  protected capability: AgentCapability;
  protected messageQueue: AgentMessage[] = [];

  constructor(capability: AgentCapability) {
    this.capability = capability;
  }

  /**
   * Get agent ID
   */
  getId(): string {
    return this.capability.agentId;
  }

  /**
   * Get team ID
   */
  getTeamId(): string {
    return this.capability.teamId;
  }

  /**
   * Get capabilities
   */
  getCapabilities(): AgentCapability {
    return this.capability;
  }

  /**
   * Receive a message
   */
  receiveMessage(message: AgentMessage): void {
    this.messageQueue.push(message);
    this.processMessage(message);
  }

  /**
   * Process incoming messages
   */
  protected abstract processMessage(message: AgentMessage): void;

  /**
   * Analyze a task and return impact assessment
   */
  abstract analyzeTask(task: Task): Promise<AnalysisResult>;

  /**
   * Find affected components in codebase
   */
  abstract findAffectedComponents(task: Task): Promise<Component[]>;

  /**
   * Generate required changes
   */
  abstract generateChanges(task: Task, components: Component[]): Promise<Change[]>;

  /**
   * Assess risks
   */
  abstract assessRisks(task: Task, changes: Change[]): Promise<Risk[]>;

  /**
   * Send message to another agent or broadcast
   */
  sendMessage(to: string | 'broadcast', type: AgentMessage['type'], payload: any): AgentMessage {
    const message: AgentMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      from: this.capability.agentId,
      to,
      type,
      payload,
      timestamp: new Date(),
    };

    // In production, this would go through message broker
    return message;
  }

  /**
   * Get pending messages
   */
  getPendingMessages(): AgentMessage[] {
    return this.messageQueue;
  }

  /**
   * Clear processed messages
   */
  clearMessages(messageIds: string[]): void {
    this.messageQueue = this.messageQueue.filter(msg => !messageIds.includes(msg.id));
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    return true;
  }

  /**
   * Update capabilities
   */
  updateCapabilities(updates: Partial<AgentCapability>): void {
    this.capability = {
      ...this.capability,
      ...updates,
      lastUpdated: new Date(),
    };
  }
}
