// Task Parser - Natural Language to Structured Task

import { Task } from '../shared/types';

export class TaskParser {
  /**
   * Parse natural language task description into structured format
   */
  async parse(description: string): Promise<Task> {
    const id = this.generateId();

    // Extract priority
    const priority = this.extractPriority(description);

    // Extract stakeholders
    const stakeholders = this.extractStakeholders(description);

    // Extract deadline if mentioned
    const deadline = this.extractDeadline(description);

    // Clean and structure the description
    const cleanedDescription = this.cleanDescription(description);

    return {
      id,
      description: cleanedDescription,
      priority,
      deadline,
      stakeholders,
      metadata: {
        originalText: description,
        parsedAt: new Date(),
      },
    };
  }

  private generateId(): string {
    return `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private extractPriority(text: string): Task['priority'] {
    const lowerText = text.toLowerCase();

    if (lowerText.includes('urgent') || lowerText.includes('critical') || lowerText.includes('asap')) {
      return 'critical';
    }
    if (lowerText.includes('high priority') || lowerText.includes('important')) {
      return 'high';
    }
    if (lowerText.includes('low priority') || lowerText.includes('when possible')) {
      return 'low';
    }

    return 'medium';
  }

  private extractStakeholders(text: string): string[] {
    const stakeholders: string[] = [];

    // Extract team mentions
    const teamPatterns = [
      /team\s+(\w+)/gi,
      /(\w+)\s+team/gi,
      /frontend/gi,
      /backend/gi,
      /data\s*team/gi,
      /infra/gi,
      /mobile/gi,
      /api/gi,
    ];

    teamPatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        matches.forEach(match => {
          const team = match.toLowerCase().replace(/\s+/g, '-');
          if (!stakeholders.includes(team)) {
            stakeholders.push(team);
          }
        });
      }
    });

    return stakeholders;
  }

  private extractDeadline(text: string): Date | undefined {
    // Simple deadline extraction
    const patterns = [
      /by\s+(\w+\s+\d{1,2})/i,
      /before\s+(\w+\s+\d{1,2})/i,
      /deadline[:\s]+(\w+\s+\d{1,2})/i,
      /due\s+(\w+\s+\d{1,2})/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        // Parse date (simplified - would use date library in production)
        const dateStr = match[1];
        return new Date(dateStr);
      }
    }

    return undefined;
  }

  private cleanDescription(text: string): string {
    // Remove priority indicators
    let cleaned = text
      .replace(/urgent|critical|asap|high priority|low priority/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    return cleaned;
  }
}
