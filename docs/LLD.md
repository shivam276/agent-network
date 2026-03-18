# Low-Level Design (LLD)

## Detailed Component Design

### 1. Orchestrator

#### 1.1 Task Parser

**File:** `orchestrator/src/parser/taskParser.ts`

**Purpose:** Convert natural language tasks to structured format

**Class:** `TaskParser`

**Methods:**

```typescript
class TaskParser {
  // Main entry point
  async parse(description: string): Promise<Task>
  
  // Private helpers
  private generateId(): string
  private extractPriority(text: string): Task['priority']
  private extractStakeholders(text: string): string[]
  private extractDeadline(text: string): Date | undefined
  private cleanDescription(text: string): string
}
```

**Algorithm:**

```
parse(description):
  1. Generate unique task ID
  2. Extract priority:
     - Scan for keywords: "urgent", "critical", "asap", "high priority"
     - Default: "medium"
  3. Extract stakeholders:
     - Pattern match: "team X", "frontend", "backend", etc.
     - Match against registered team IDs
  4. Extract deadline:
     - Pattern match: "by DATE", "before DATE", "due DATE"
     - Parse natural date (requires date library)
  5. Clean description:
     - Remove priority indicators
     - Normalize whitespace
  6. Return Task object
```

**Edge Cases:**
- No priority mentioned → default to "medium"
- No stakeholders → return empty array (broadcast to all)
- Invalid date → undefined
- Empty description → error

**Testing:**
```typescript
test('extracts high priority', () => {
  const parser = new TaskParser();
  const task = parser.parse('Urgent: fix payment API');
  expect(task.priority).toBe('critical');
});

test('extracts teams', () => {
  const task = parser.parse('Frontend and backend need to coordinate');
  expect(task.stakeholders).toContain('frontend');
  expect(task.stakeholders).toContain('backend');
});
```

---

#### 1.2 Agent Registry

**File:** `orchestrator/src/router/agentRegistry.ts`

**Purpose:** Manage agent registration and discovery

**Class:** `AgentRegistry`

**Data Structures:**

```typescript
class AgentRegistry {
  private agents: Map<string, AgentCapability>
  private domainIndex: Map<string, Set<string>>  // domain -> agent IDs
  
  // Inverted index for fast lookups
  private teamIndex: Map<string, string>  // teamId -> agentId
  private apiIndex: Map<string, Set<string>>  // api -> agent IDs
}
```

**Methods:**

```typescript
class AgentRegistry {
  // CRUD operations
  register(capability: AgentCapability): void
  unregister(agentId: string): void
  getAgent(agentId: string): AgentCapability | undefined
  getAllAgents(): AgentCapability[]
  
  // Discovery
  findRelevantAgents(task: Task): AgentCapability[]
  getAgentsByDomain(domain: string): AgentCapability[]
  
  // Health
  checkHealth(agentId: string): Promise<boolean>
}
```

**Algorithm (findRelevantAgents):**

```
findRelevantAgents(task):
  relevantAgents = Set()
  
  // Match by team
  for teamId in task.stakeholders:
    for agent in agents:
      if agent.teamId == teamId:
        relevantAgents.add(agent.agentId)
  
  // Match by domain keywords
  keywords = extractKeywords(task.description)
  for keyword in keywords:
    for (domain, agentIds) in domainIndex:
      if domain.contains(keyword) OR keyword.contains(domain):
        relevantAgents.addAll(agentIds)
  
  // Match by API
  for api in task.apis:
    if apiIndex.has(api):
      relevantAgents.addAll(apiIndex.get(api))
  
  return [getAgent(id) for id in relevantAgents]
```

**Indexing Strategy:**

```
register(capability):
  // Primary storage
  agents.set(capability.agentId, capability)
  
  // Build indexes
  for domain in capability.domains:
    if !domainIndex.has(domain):
      domainIndex.set(domain, Set())
    domainIndex.get(domain).add(capability.agentId)
  
  teamIndex.set(capability.teamId, capability.agentId)
  
  for api in capability.apis:
    if !apiIndex.has(api):
      apiIndex.set(api, Set())
    apiIndex.get(api).add(capability.agentId)
```

**Performance:**
- Register: O(d + a) where d = domains, a = APIs
- Find: O(k × d) where k = keywords, d = avg domains per keyword
- Memory: O(n × d) where n = agents, d = avg domains

---

#### 1.3 Task Router

**File:** `orchestrator/src/router/taskRouter.ts`

**Purpose:** Route tasks to agents via message queue

**Class:** `TaskRouter`

**Data Structures:**

```typescript
class TaskRouter {
  private registry: AgentRegistry
  private messageQueue: AgentMessage[]
  
  // Priority queue (future)
  private priorityQueue: PriorityQueue<AgentMessage>
}
```

**Methods:**

```typescript
class TaskRouter {
  // Routing
  routeTask(task: Task): AgentCapability[]
  
  // Message management
  getMessagesForAgent(agentId: string): AgentMessage[]
  getBroadcastMessages(): AgentMessage[]
  clearMessages(messageIds: string[]): void
  
  // Broadcasting
  broadcast(type: AgentMessage['type'], payload: any): void
  
  // Stats
  getStats(): { totalMessages, pendingMessages, agentsAvailable }
}
```

**Message Format:**

```typescript
interface AgentMessage {
  id: string
  from: string  // 'orchestrator' | agentId
  to: string | 'broadcast'
  type: 'task' | 'analysis' | 'query' | 'response' | 'conflict'
  payload: any
  timestamp: Date
  ttl?: number  // Time to live in seconds
  priority?: number  // For priority queue
}
```

**Routing Algorithm:**

```
routeTask(task):
  agents = registry.findRelevantAgents(task)
  
  if agents.length == 0:
    log.warn("No agents found")
    return getAllAgents()  // Broadcast to all
  
  for agent in agents:
    message = {
      id: generateId(),
      from: 'orchestrator',
      to: agent.agentId,
      type: 'task',
      payload: {
        task,
        requestedAnalysis: ['components', 'changes', 'risks', 'dependencies']
      },
      timestamp: now()
    }
    messageQueue.push(message)
  
  return agents
```

---

#### 1.4 Plan Aggregator

**File:** `orchestrator/src/planner/planAggregator.ts`

**Purpose:** Synthesize agent analyses into comprehensive plan

**Class:** `PlanAggregator`

**Methods:**

```typescript
class PlanAggregator {
  // Main aggregation
  aggregate(task: Task, analyses: AnalysisResult[]): Promise<ImplementationPlan>
  
  // Component merging
  private mergeComponents(analyses: AnalysisResult[]): Component[]
  private mergeChanges(analyses: AnalysisResult[]): Change[]
  
  // Analysis
  private identifyTouchpoints(analyses: AnalysisResult[]): Touchpoint[]
  private aggregateRisks(analyses: AnalysisResult[]): Risk[]
  
  // Planning
  private createPhases(changes: Change[], touchpoints: Touchpoint[]): Phase[]
  private createAssignments(analyses: AnalysisResult[], phases: Phase[]): TaskAssignment[]
  private calculateTimeline(phases: Phase[]): Timeline
  
  // Utilities
  private calculateTotalEffort(analyses: AnalysisResult[]): number
  private calculateConfidence(analyses: AnalysisResult[]): number
  private generateSummary(task: Task, analyses: AnalysisResult[]): string
}
```

**Aggregation Algorithm:**

```
aggregate(task, analyses):
  // 1. Merge components
  allComponents = mergeComponents(analyses)
  
  // 2. Merge changes
  allChanges = mergeChanges(analyses)
  
  // 3. Identify touchpoints
  touchpoints = identifyTouchpoints(analyses)
  
  // 4. Aggregate risks
  risks = aggregateRisks(analyses)
  
  // 5. Create phases
  phases = createPhases(allChanges, touchpoints)
  
  // 6. Create assignments
  assignments = createAssignments(analyses, phases)
  
  // 7. Calculate timeline
  timeline = calculateTimeline(phases)
  
  // 8. Calculate metrics
  totalEffort = sum(analysis.estimatedEffort)
  confidence = avg(analysis.confidence)
  
  return ImplementationPlan {
    taskId: task.id,
    summary: generateSummary(task, analyses),
    phases,
    touchpoints,
    timeline,
    risks,
    assignments,
    totalEffort,
    confidence
  }
```

**Touchpoint Detection:**

```
identifyTouchpoints(analyses):
  touchpoints = []
  checkedPairs = Set()
  
  for i in 0..analyses.length:
    for j in i+1..analyses.length:
      pairKey = sort(analyses[i].teamId, analyses[j].teamId).join('-')
      
      if checkedPairs.has(pairKey):
        continue
      
      // Find shared dependencies
      shared = analyses[i].dependencies ∩ analyses[j].dependencies
      
      if shared.length > 0:
        touchpoints.append({
          sourceAgent: analyses[i].agentId,
          targetAgent: analyses[j].agentId,
          type: inferType(shared),
          description: "Shared dependencies: " + shared.join(', '),
          impact: shared.length > 2 ? 'high' : 'medium'
        })
      
      checkedPairs.add(pairKey)
  
  return touchpoints
```

**Phase Creation:**

```
createPhases(changes, touchpoints):
  phases = []
  
  // Phase 1: Preparation
  phases.append({
    name: "Preparation & Planning",
    order: 1,
    estimatedDuration: 4
  })
  
  // Phase 2: Core changes
  lowRiskChanges = changes.filter(c => c.risk == 'low')
  phases.append({
    name: "Core Implementation",
    order: 2,
    estimatedDuration: sum(lowRiskChanges.effort)
  })
  
  // Phase 3: Integration
  if touchpoints.length > 0:
    phases.append({
      name: "Integration & Coordination",
      order: 3,
      estimatedDuration: touchpoints.length * 2
    })
  
  // Phase 4: High-risk changes
  highRiskChanges = changes.filter(c => c.risk == 'high')
  if highRiskChanges.length > 0:
    phases.append({
      name: "Critical Changes",
      order: 4,
      estimatedDuration: sum(highRiskChanges.effort) * 1.5
    })
  
  // Phase 5: Testing
  phases.append({
    name: "Testing & Validation",
    order: 5,
    estimatedDuration: 8
  })
  
  return phases
```

---

### 2. Agent Layer

#### 2.1 Base Agent

**File:** `agents/base-agent/agent.ts`

**Purpose:** Abstract foundation for all agents

**Class:** `BaseAgent` (abstract)

**Properties:**

```typescript
abstract class BaseAgent {
  protected capability: AgentCapability
  protected messageQueue: AgentMessage[]
  protected context: AgentContext  // Conversation history, etc.
}
```

**Methods:**

```typescript
abstract class BaseAgent {
  // Identity
  getId(): string
  getTeamId(): string
  getCapabilities(): AgentCapability
  
  // Communication
  receiveMessage(message: AgentMessage): void
  protected abstract processMessage(message: AgentMessage): void
  sendMessage(to: string | 'broadcast', type: AgentMessage['type'], payload: any): AgentMessage
  
  // Analysis (abstract - must implement)
  abstract analyzeTask(task: Task): Promise<AnalysisResult>
  abstract findAffectedComponents(task: Task): Promise<Component[]>
  abstract generateChanges(task: Task, components: Component[]): Promise<Change[]>
  abstract assessRisks(task: Task, changes: Change[]): Promise<Risk[]>
  
  // Lifecycle
  healthCheck(): Promise<boolean>
  updateCapabilities(updates: Partial<AgentCapability>): void
}
```

**Message Processing:**

```
receiveMessage(message):
  messageQueue.push(message)
  processMessage(message)

processMessage(message):  // Abstract
  // Subclass implements
```

---

#### 2.2 Team Agent

**File:** `agents/team-agent/teamAgent.ts`

**Purpose:** Concrete agent for a team's codebase

**Class:** `TeamAgent extends BaseAgent`

**Properties:**

```typescript
class TeamAgent extends BaseAgent {
  private codebaseIndex: Map<string, string[]>  // file -> keywords
  private ragEngine: RAGEngine  // Future: embedding-based search
  private llmClient: LLMClient  // Future: LLM integration
}
```

**Methods:**

```typescript
class TeamAgent extends BaseAgent {
  // Codebase indexing
  private initializeCodebaseIndex(): Promise<void>
  private indexFile(path: string): void
  
  // Message handling
  protected processMessage(message: AgentMessage): void
  private handleTaskAssignment(message: AgentMessage): Promise<void>
  private handleQuery(message: AgentMessage): void
  private handleConflict(message: AgentMessage): void
  
  // Analysis implementation
  async analyzeTask(task: Task): Promise<AnalysisResult>
  async findAffectedComponents(task: Task): Promise<Component[]>
  async generateChanges(task: Task, components: Component[]): Promise<Change[]>
  async assessRisks(task: Task, changes: Change[]): Promise<Risk[]>
  
  // Utilities
  private extractKeywords(text: string): string[]
  private fileToComponent(file: string): Component
  private inferComponentType(file: string): Component['type']
  private estimateEffort(component: Component): number
  private assessComponentRisk(component: Component): Change['risk']
  private answerQuery(query: string): any
}
```

**Component Detection Algorithm:**

```
findAffectedComponents(task):
  keywords = extractKeywords(task.description)
  affectedFiles = []
  
  for (file, fileKeywords) in codebaseIndex:
    matches = keywords.some(kw =>
      fileKeywords.some(fkw =>
        fkw.contains(kw) OR kw.contains(fkw)
      )
    )
    
    if matches:
      affectedFiles.push(file)
  
  return affectedFiles.map(file => fileToComponent(file))

fileToComponent(file):
  return {
    id: generateId(),
    name: file.filename,
    type: inferComponentType(file),
    path: file,
    teamId: this.teamId,
    dependencies: []  // Would extract from imports
  }

inferComponentType(file):
  if file.contains('/api/') OR file.contains('controller'):
    return 'api'
  if file.contains('/db/') OR file.contains('model'):
    return 'database'
  if file.contains('/ui/') OR file.contains('component'):
    return 'frontend'
  if file.contains('lib') OR file.contains('util'):
    return 'library'
  return 'service'
```

**Change Generation:**

```
generateChanges(task, components):
  return components.map(comp => ({
    componentId: comp.id,
    type: 'modify',  // Could infer create/delete
    description: `Update ${comp.name} to support: ${task.description}`,
    effort: estimateEffort(comp),
    risk: assessComponentRisk(comp)
  }))

estimateEffort(component):
  baseEffort = {
    service: 4,
    api: 3,
    database: 6,
    frontend: 5,
    library: 2
  }
  return baseEffort[component.type] || 4

assessComponentRisk(component):
  if component.dependencies.length > 5:
    return 'high'
  if component.dependencies.length > 2:
    return 'medium'
  return 'low'
```

---

### 3. Data Models

#### 3.1 Core Types

**File:** `shared/types.ts`

```typescript
// Task
interface Task {
  id: string
  description: string
  priority: 'low' | 'medium' | 'high' | 'critical'
  deadline?: Date
  stakeholders: string[]
  metadata?: Record<string, any>
}

// Agent
interface AgentCapability {
  agentId: string
  teamId: string
  domains: string[]
  codebasePath: string
  apis: string[]
  dependencies: string[]
  lastUpdated: Date
}

// Analysis
interface AnalysisResult {
  agentId: string
  teamId: string
  affectedComponents: Component[]
  requiredChanges: Change[]
  risks: Risk[]
  estimatedEffort: number
  dependencies: string[]
  confidence: number
}

// Plan
interface ImplementationPlan {
  taskId: string
  summary: string
  phases: Phase[]
  touchpoints: Touchpoint[]
  timeline: Timeline
  risks: Risk[]
  assignments: TaskAssignment[]
  totalEffort: number
  confidence: number
}
```

---

### 4. Database Schema

#### 4.1 PostgreSQL

```sql
-- Agents
CREATE TABLE agents (
  agent_id VARCHAR(255) PRIMARY KEY,
  team_id VARCHAR(255) UNIQUE NOT NULL,
  domains TEXT[],
  codebase_path TEXT,
  apis TEXT[],
  dependencies TEXT[],
  last_updated TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Tasks
CREATE TABLE tasks (
  task_id VARCHAR(255) PRIMARY KEY,
  description TEXT NOT NULL,
  priority VARCHAR(50),
  deadline TIMESTAMP,
  stakeholders TEXT[],
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Plans
CREATE TABLE plans (
  plan_id VARCHAR(255) PRIMARY KEY,
  task_id VARCHAR(255) REFERENCES tasks(task_id),
  summary TEXT,
  total_effort INTEGER,
  confidence DECIMAL(3,2),
  plan_data JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Analyses
CREATE TABLE analyses (
  analysis_id VARCHAR(255) PRIMARY KEY,
  task_id VARCHAR(255) REFERENCES tasks(task_id),
  agent_id VARCHAR(255) REFERENCES agents(agent_id),
  analysis_data JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### 4.2 Redis

```
// Message Queue
agent:messages:{agentId} -> List<AgentMessage>

// Agent Cache
agent:capabilities:{agentId} -> JSON

// Task Cache
task:{taskId} -> JSON

// Locks
lock:agent:{agentId} -> TTL
```

#### 4.3 Vector DB (Pinecone)

```typescript
// Codebase embeddings
namespace: "codebase-{teamId}"
vector: [0.1, 0.2, ...] // 1536 dimensions
metadata: {
  file: "/src/api/users.ts",
  type: "api",
  team: "backend"
}
```

---

### 5. API Endpoints

#### 5.1 REST API

```yaml
POST /api/tasks
  Body: { description: string }
  Response: { taskId: string, plan: ImplementationPlan }

GET /api/tasks/{taskId}
  Response: { task: Task, plan: ImplementationPlan }

POST /api/agents
  Body: AgentCapability
  Response: { agentId: string, status: "registered" }

GET /api/agents
  Response: { agents: AgentCapability[] }

GET /api/health
  Response: { status: "ok", agents: number, pendingTasks: number }
```

#### 5.2 WebSocket

```yaml
WS /ws/tasks/{taskId}
  Events:
    - analysis:started
    - analysis:completed
    - plan:generated
    - conflict:detected
```

---

### 6. Configuration

```yaml
# config.yaml
orchestrator:
  port: 3000
  timeout: 30000  # ms

agents:
  healthCheckInterval: 60000  # ms
  analysisTimeout: 5000  # ms

database:
  postgres:
    host: localhost
    port: 5432
    database: agent_network
  redis:
    host: localhost
    port: 6379
  vectorDb:
    provider: pinecone
    apiKey: ${PINECONE_API_KEY}

llm:
  provider: openai
  model: gpt-4
  apiKey: ${OPENAI_API_KEY}
```

---

### 7. Error Handling

```typescript
// Custom errors
class AgentNotFoundError extends Error {
  constructor(agentId: string) {
    super(`Agent not found: ${agentId}`)
  }
}

class AnalysisTimeoutError extends Error {
  constructor(agentId: string, timeout: number) {
    super(`Analysis timed out for agent ${agentId} after ${timeout}ms`)
  }
}

class ConflictResolutionError extends Error {
  constructor(conflict: Conflict) {
    super(`Failed to resolve conflict: ${conflict.issue}`)
  }
}

// Error handling middleware
app.use((err, req, res, next) => {
  if (err instanceof AgentNotFoundError) {
    res.status(404).json({ error: err.message })
  } else if (err instanceof AnalysisTimeoutError) {
    res.status(504).json({ error: err.message })
  } else {
    res.status(500).json({ error: 'Internal server error' })
  }
})
```

---

### 8. Testing Strategy

#### 8.1 Unit Tests

```typescript
// TaskParser
describe('TaskParser', () => {
  it('extracts priority correctly', () => { ... })
  it('extracts stakeholders', () => { ... })
  it('handles empty description', () => { ... })
})

// AgentRegistry
describe('AgentRegistry', () => {
  it('registers agent', () => { ... })
  it('finds relevant agents by domain', () => { ... })
  it('finds relevant agents by team', () => { ... })
})

// PlanAggregator
describe('PlanAggregator', () => {
  it('merges components', () => { ... })
  it('identifies touchpoints', () => { ... })
  it('creates phases', () => { ... })
})
```

#### 8.2 Integration Tests

```typescript
describe('Orchestrator', () => {
  it('end-to-end task processing', async () => {
    const orchestrator = new Orchestrator()
    orchestrator.registerAgent(mockAgent)
    
    const plan = await orchestrator.submitTask('Test task')
    
    expect(plan.phases.length).toBeGreaterThan(0)
    expect(plan.totalEffort).toBeGreaterThan(0)
  })
})
```

---

**Version:** 1.0
**Author:** Shivam
**Date:** 2026-03-07
