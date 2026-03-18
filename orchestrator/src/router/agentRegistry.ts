// Agent Registry - Manages agent discovery and registration

import { AgentCapability, Task } from '../shared/types';

export class AgentRegistry {
  private agents: Map<string, AgentCapability> = new Map();
  private domainIndex: Map<string, Set<string>> = new Map(); // domain -> agent IDs

  /**
   * Register a new agent
   */
  register(capability: AgentCapability): void {
    this.agents.set(capability.agentId, capability);

    // Index by domains
    capability.domains.forEach(domain => {
      if (!this.domainIndex.has(domain)) {
        this.domainIndex.set(domain, new Set());
      }
      this.domainIndex.get(domain)!.add(capability.agentId);
    });

    console.log(`Registered agent: ${capability.agentId} for team ${capability.teamId}`);
  }

  /**
   * Unregister an agent
   */
  unregister(agentId: string): void {
    const capability = this.agents.get(agentId);
    if (capability) {
      // Remove from domain index
      capability.domains.forEach(domain => {
        this.domainIndex.get(domain)?.delete(agentId);
      });

      this.agents.delete(agentId);
      console.log(`Unregistered agent: ${agentId}`);
    }
  }

  /**
   * Get agent by ID
   */
  getAgent(agentId: string): AgentCapability | undefined {
    return this.agents.get(agentId);
  }

  /**
   * Get all agents
   */
  getAllAgents(): AgentCapability[] {
    return Array.from(this.agents.values());
  }

  /**
   * Find relevant agents for a task
   */
  findRelevantAgents(task: Task): AgentCapability[] {
    const relevantAgentIds = new Set<string>();

    // Match by stakeholders (team IDs)
    task.stakeholders.forEach(teamId => {
      this.agents.forEach((capability, agentId) => {
        if (capability.teamId === teamId) {
          relevantAgentIds.add(agentId);
        }
      });
    });

    // Match by domain keywords in task description
    const taskKeywords = this.extractKeywords(task.description);
    taskKeywords.forEach(keyword => {
      this.domainIndex.forEach((agentIds, domain) => {
        if (domain.includes(keyword) || keyword.includes(domain)) {
          agentIds.forEach(id => relevantAgentIds.add(id));
        }
      });
    });

    return Array.from(relevantAgentIds).map(id => this.agents.get(id)!).filter(Boolean);
  }

  /**
   * Extract keywords from task description
   */
  private extractKeywords(text: string): string[] {
    // Simple keyword extraction (would use NLP in production)
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for']);

    return text
      .toLowerCase()
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.has(word))
      .map(word => word.replace(/[^a-z0-9]/g, ''))
      .filter(word => word.length > 0);
  }

  /**
   * Get agents by domain
   */
  getAgentsByDomain(domain: string): AgentCapability[] {
    const agentIds = this.domainIndex.get(domain) || new Set();
    return Array.from(agentIds).map(id => this.agents.get(id)!).filter(Boolean);
  }

  /**
   * Check agent health
   */
  async checkHealth(agentId: string): Promise<boolean> {
    // In production, this would ping the agent
    const agent = this.agents.get(agentId);
    if (!agent) return false;

    // Check if agent was updated recently
    const hoursSinceUpdate = (Date.now() - agent.lastUpdated.getTime()) / (1000 * 60 * 60);
    return hoursSinceUpdate < 24; // Consider unhealthy if not updated in 24 hours
  }
}
