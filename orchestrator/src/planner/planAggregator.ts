// Plan Aggregator - Synthesizes agent analyses into comprehensive plan

import {
  Task,
  AnalysisResult,
  ImplementationPlan,
  Phase,
  Touchpoint,
  Timeline,
  Risk,
  TaskAssignment,
  Component,
  Change,
} from '../shared/types';

export class PlanAggregator {
  /**
   * Aggregate analyses from multiple agents into a comprehensive plan
   */
  async aggregate(task: Task, analyses: AnalysisResult[]): Promise<ImplementationPlan> {
    // Deduplicate and merge components
    const allComponents = this.mergeComponents(analyses);

    // Deduplicate and merge changes
    const allChanges = this.mergeChanges(analyses);

    // Identify touchpoints between teams
    const touchpoints = this.identifyTouchpoints(analyses);

    // Aggregate and prioritize risks
    const risks = this.aggregateRisks(analyses);

    // Create implementation phases
    const phases = this.createPhases(allChanges, touchpoints);

    // Create assignments
    const assignments = this.createAssignments(analyses, phases);

    // Calculate timeline
    const timeline = this.calculateTimeline(phases);

    // Calculate total effort
    const totalEffort = this.calculateTotalEffort(analyses);

    // Calculate overall confidence
    const confidence = this.calculateConfidence(analyses);

    return {
      taskId: task.id,
      summary: this.generateSummary(task, analyses),
      phases,
      touchpoints,
      timeline,
      risks,
      assignments,
      totalEffort,
      confidence,
    };
  }

  /**
   * Merge components from all analyses
   */
  private mergeComponents(analyses: AnalysisResult[]): Component[] {
    const componentMap = new Map<string, Component>();

    analyses.forEach(analysis => {
      analysis.affectedComponents.forEach(comp => {
        if (!componentMap.has(comp.id)) {
          componentMap.set(comp.id, comp);
        }
      });
    });

    return Array.from(componentMap.values());
  }

  /**
   * Merge changes from all analyses
   */
  private mergeChanges(analyses: AnalysisResult[]): Change[] {
    const changeMap = new Map<string, Change>();

    analyses.forEach(analysis => {
      analysis.requiredChanges.forEach(change => {
        const key = `${change.componentId}-${change.type}`;
        if (!changeMap.has(key)) {
          changeMap.set(key, change);
        }
      });
    });

    return Array.from(changeMap.values());
  }

  /**
   * Identify touchpoints between teams
   */
  private identifyTouchpoints(analyses: AnalysisResult[]): Touchpoint[] {
    const touchpoints: Touchpoint[] = [];
    const teamPairs = new Set<string>();

    analyses.forEach((analysis1, i) => {
      analyses.forEach((analysis2, j) => {
        if (i >= j) return;

        const pairKey = [analysis1.teamId, analysis2.teamId].sort().join('-');
        if (teamPairs.has(pairKey)) return;
        teamPairs.add(pairKey);

        // Check for shared dependencies
        const sharedDeps = analysis1.dependencies.filter(dep =>
          analysis2.dependencies.includes(dep)
        );

        if (sharedDeps.length > 0) {
          touchpoints.push({
            id: `touchpoint-${Date.now()}-${i}-${j}`,
            type: 'api', // Default, would analyze in production
            sourceAgent: analysis1.agentId,
            targetAgent: analysis2.agentId,
            description: `Shared dependencies: ${sharedDeps.join(', ')}`,
            impact: sharedDeps.length > 2 ? 'high' : 'medium',
          });
        }
      });
    });

    return touchpoints;
  }

  /**
   * Aggregate and prioritize risks
   */
  private aggregateRisks(analyses: AnalysisResult[]): Risk[] {
    const riskMap = new Map<string, Risk>();

    analyses.forEach(analysis => {
      analysis.risks.forEach(risk => {
        // Deduplicate similar risks
        const key = risk.description.toLowerCase().replace(/\s+/g, '-');
        if (!riskMap.has(key)) {
          riskMap.set(key, risk);
        } else {
          // Merge - take higher severity
          const existing = riskMap.get(key)!;
          if (this.severityLevel(risk.severity) > this.severityLevel(existing.severity)) {
            riskMap.set(key, risk);
          }
        }
      });
    });

    // Sort by severity
    return Array.from(riskMap.values()).sort((a, b) =>
      this.severityLevel(b.severity) - this.severityLevel(a.severity)
    );
  }

  /**
   * Get numeric severity level
   */
  private severityLevel(severity: Risk['severity']): number {
    const levels = { low: 1, medium: 2, high: 3, critical: 4 };
    return levels[severity] || 0;
  }

  /**
   * Create implementation phases
   */
  private createPhases(changes: Change[], touchpoints: Touchpoint[]): Phase[] {
    const phases: Phase[] = [];

    // Phase 1: Preparation
    phases.push({
      id: 'phase-1',
      name: 'Preparation & Planning',
      order: 1,
      tasks: [],
      dependencies: [],
      estimatedDuration: 4, // hours
    });

    // Phase 2: Core changes
    const coreChanges = changes.filter(c => c.risk === 'low');
    phases.push({
      id: 'phase-2',
      name: 'Core Implementation',
      order: 2,
      tasks: [],
      dependencies: ['phase-1'],
      estimatedDuration: this.sumEffort(coreChanges),
    });

    // Phase 3: Integration
    if (touchpoints.length > 0) {
      phases.push({
        id: 'phase-3',
        name: 'Integration & Coordination',
        order: 3,
        tasks: [],
        dependencies: ['phase-2'],
        estimatedDuration: touchpoints.length * 2, // 2 hours per touchpoint
      });
    }

    // Phase 4: High-risk changes
    const highRiskChanges = changes.filter(c => c.risk === 'high');
    if (highRiskChanges.length > 0) {
      phases.push({
        id: 'phase-4',
        name: 'Critical Changes',
        order: 4,
        tasks: [],
        dependencies: touchpoints.length > 0 ? ['phase-3'] : ['phase-2'],
        estimatedDuration: this.sumEffort(highRiskChanges) * 1.5, // Extra buffer
      });
    }

    // Phase 5: Testing & Validation
    phases.push({
      id: 'phase-5',
      name: 'Testing & Validation',
      order: 5,
      tasks: [],
      dependencies: [`phase-${phases.length}`],
      estimatedDuration: 8, // hours
    });

    return phases;
  }

  /**
   * Sum effort of changes
   */
  private sumEffort(changes: Change[]): number {
    return changes.reduce((sum, change) => sum + change.effort, 0);
  }

  /**
   * Create task assignments
   */
  private createAssignments(analyses: AnalysisResult[], phases: Phase[]): TaskAssignment[] {
    const assignments: TaskAssignment[] = [];

    analyses.forEach(analysis => {
      analysis.requiredChanges.forEach(change => {
        assignments.push({
          taskId: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          agentId: analysis.agentId,
          teamId: analysis.teamId,
          estimatedEffort: change.effort,
          dependencies: [],
        });
      });
    });

    return assignments;
  }

  /**
   * Calculate timeline
   */
  private calculateTimeline(phases: Phase[]): Timeline {
    const now = new Date();
    let currentDate = new Date(now);

    const phasesWithDuration = phases.map(phase => {
      const startDate = new Date(currentDate);
      const endDate = new Date(currentDate.getTime() + phase.estimatedDuration * 60 * 60 * 1000);
      currentDate = new Date(endDate);

      return {
        ...phase,
        startDate,
        endDate,
      };
    });

    return {
      startDate: now,
      endDate: currentDate,
      phases: phasesWithDuration,
      criticalPath: phases.filter(p => p.dependencies.length > 0).map(p => p.id),
    };
  }

  /**
   * Calculate total effort
   */
  private calculateTotalEffort(analyses: AnalysisResult[]): number {
    return analyses.reduce((sum, analysis) => sum + analysis.estimatedEffort, 0);
  }

  /**
   * Calculate overall confidence
   */
  private calculateConfidence(analyses: AnalysisResult[]): number {
    if (analyses.length === 0) return 0;

    const avgConfidence = analyses.reduce((sum, a) => sum + a.confidence, 0) / analyses.length;
    return Math.round(avgConfidence * 100) / 100;
  }

  /**
   * Generate summary
   */
  private generateSummary(task: Task, analyses: AnalysisResult[]): string {
    const totalComponents = analyses.reduce((sum, a) => sum + a.affectedComponents.length, 0);
    const totalChanges = analyses.reduce((sum, a) => sum + a.requiredChanges.length, 0);
    const teamsInvolved = [...new Set(analyses.map(a => a.teamId))];

    return `Task "${task.description.substring(0, 50)}..." involves ${teamsInvolved.length} teams, ` +
      `${totalComponents} components, and ${totalChanges} changes. ` +
      `Estimated effort: ${this.calculateTotalEffort(analyses)} hours.`;
  }
}
