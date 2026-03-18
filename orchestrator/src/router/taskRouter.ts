// Task Router - Routes tasks to relevant agents

import { Task, AgentCapability, AgentMessage } from '../shared/types';
import { AgentRegistry } from './agentRegistry';

export class TaskRouter {
  private registry: AgentRegistry;
  private messageQueue: AgentMessage[] = [];

  constructor(registry: AgentRegistry) {
    this.registry = registry;
  }

  /**
   * Route task to relevant agents
   */
  routeTask(task: Task): AgentCapability[] {
    const relevantAgents = this.registry.findRelevantAgents(task);

    if (relevantAgents.length === 0) {
      console.warn(`No agents found for task: ${task.id}`);
      // Could broadcast to all agents or ask for manual assignment
      return this.registry.getAllAgents();
    }

    // Create messages for each agent
    relevantAgents.forEach(agent => {
      const message: AgentMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        from: 'orchestrator',
        to: agent.agentId,
        type: 'task',
        payload: {
          task,
          requestedAnalysis: ['components', 'changes', 'risks', 'dependencies'],
        },
        timestamp: new Date(),
      };

      this.messageQueue.push(message);
    });

    console.log(`Routed task ${task.id} to ${relevantAgents.length} agents`);
    return relevantAgents;
  }

  /**
   * Get pending messages for an agent
   */
  getMessagesForAgent(agentId: string): AgentMessage[] {
    return this.messageQueue.filter(msg => msg.to === agentId);
  }

  /**
   * Get all broadcast messages
   */
  getBroadcastMessages(): AgentMessage[] {
    return this.messageQueue.filter(msg => msg.to === 'broadcast');
  }

  /**
   * Clear processed messages
   */
  clearMessages(messageIds: string[]): void {
    this.messageQueue = this.messageQueue.filter(msg => !messageIds.includes(msg.id));
  }

  /**
   * Broadcast message to all agents
   */
  broadcast(type: AgentMessage['type'], payload: any): void {
    const message: AgentMessage = {
      id: `broadcast-${Date.now()}`,
      from: 'orchestrator',
      to: 'broadcast',
      type,
      payload,
      timestamp: new Date(),
    };

    this.messageQueue.push(message);
  }

  /**
   * Get routing statistics
   */
  getStats(): {
    totalMessages: number;
    pendingMessages: number;
    agentsAvailable: number;
  } {
    return {
      totalMessages: this.messageQueue.length,
      pendingMessages: this.messageQueue.filter(msg => msg.to !== 'broadcast').length,
      agentsAvailable: this.registry.getAllAgents().length,
    };
  }
}
