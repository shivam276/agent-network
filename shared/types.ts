// Shared types for Agent Network

export interface Task {
  id: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  deadline?: Date;
  stakeholders: string[];
  metadata?: Record<string, any>;
}

export interface AgentCapability {
  agentId: string;
  teamId: string;
  domains: string[];
  codebasePath: string;
  apis: string[];
  dependencies: string[];
  lastUpdated: Date;
}

export interface Component {
  id: string;
  name: string;
  type: 'service' | 'api' | 'database' | 'frontend' | 'library';
  path: string;
  teamId: string;
  dependencies: string[];
}

export interface Change {
  componentId: string;
  type: 'create' | 'modify' | 'delete';
  description: string;
  effort: number; // hours
  risk: 'low' | 'medium' | 'high';
}

export interface Risk {
  id: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  mitigation: string;
  affectedComponents: string[];
}

export interface AnalysisResult {
  agentId: string;
  teamId: string;
  affectedComponents: Component[];
  requiredChanges: Change[];
  risks: Risk[];
  estimatedEffort: number;
  dependencies: string[];
  confidence: number; // 0-1
}

export interface Touchpoint {
  id: string;
  type: 'api' | 'database' | 'event' | 'shared-library';
  sourceAgent: string;
  targetAgent: string;
  description: string;
  impact: 'low' | 'medium' | 'high';
}

export interface Phase {
  id: string;
  name: string;
  order: number;
  tasks: TaskAssignment[];
  dependencies: string[];
  estimatedDuration: number; // hours
}

export interface TaskAssignment {
  taskId: string;
  agentId: string;
  teamId: string;
  estimatedEffort: number;
  dependencies: string[];
}

export interface Timeline {
  startDate: Date;
  endDate: Date;
  phases: Phase[];
  criticalPath: string[];
}

export interface ImplementationPlan {
  taskId: string;
  summary: string;
  phases: Phase[];
  touchpoints: Touchpoint[];
  timeline: Timeline;
  risks: Risk[];
  assignments: TaskAssignment[];
  totalEffort: number; // hours
  confidence: number;
}

export interface AgentMessage {
  id: string;
  from: string;
  to: string | 'broadcast';
  type: 'task' | 'analysis' | 'query' | 'response' | 'conflict';
  payload: any;
  timestamp: Date;
}

export interface ConflictResolution {
  id: string;
  agents: string[];
  issue: string;
  proposedSolutions: string[];
  selectedSolution: string;
  resolvedAt: Date;
}
