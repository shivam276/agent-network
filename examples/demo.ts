// Usage Example - How to use the Agent Network

import { Orchestrator } from './orchestrator/src/orchestrator';
import { AgentCapability } from './shared/types';

async function main() {
  console.log('🤖 Agent-to-Agent Peer Network Demo\n');

  // Initialize orchestrator
  const orchestrator = new Orchestrator();

  // Register team agents
  console.log('📡 Registering team agents...\n');

  const frontendAgent: AgentCapability = {
    agentId: 'agent-frontend-001',
    teamId: 'frontend',
    domains: ['ui', 'components', 'web', 'mobile'],
    codebasePath: '/repos/frontend',
    apis: ['api/users', 'api/products'],
    dependencies: ['backend-api', 'auth-service'],
    lastUpdated: new Date(),
  };

  const backendAgent: AgentCapability = {
    agentId: 'agent-backend-001',
    teamId: 'backend',
    domains: ['api', 'services', 'database', 'auth'],
    codebasePath: '/repos/backend',
    apis: ['api/users', 'api/products', 'api/orders'],
    dependencies: ['database', 'cache', 'auth-service'],
    lastUpdated: new Date(),
  };

  const dataAgent: AgentCapability = {
    agentId: 'agent-data-001',
    teamId: 'data',
    domains: ['analytics', 'etl', 'reports', 'ml'],
    codebasePath: '/repos/data-pipeline',
    apis: ['api/analytics', 'api/reports'],
    dependencies: ['database', 'backend-api'],
    lastUpdated: new Date(),
  };

  orchestrator.registerAgent(frontendAgent);
  orchestrator.registerAgent(backendAgent);
  orchestrator.registerAgent(dataAgent);

  console.log('✅ Registered 3 agents\n');

  // Submit a task
  console.log('📋 Submitting task...\n');

  const taskDescription = `
    We need to implement a new user dashboard that shows:
    - Real-time analytics from the data team
    - User activity history from backend
    - Personalized recommendations

    This involves frontend UI, backend API changes, and data pipeline updates.
    High priority - deadline next Friday.
  `;

  const plan = await orchestrator.submitTask(taskDescription);

  // Display the plan
  console.log('\n📊 Implementation Plan Generated!\n');
  console.log('=' .repeat(60));
  console.log(`Task ID: ${plan.taskId}`);
  console.log(`Summary: ${plan.summary}`);
  console.log(`\n📈 Statistics:`);
  console.log(`  - Total Effort: ${plan.totalEffort} hours`);
  console.log(`  - Confidence: ${(plan.confidence * 100).toFixed(0)}%`);
  console.log(`  - Phases: ${plan.phases.length}`);
  console.log(`  - Touchpoints: ${plan.touchpoints.length}`);
  console.log(`  - Risks: ${plan.risks.length}`);

  console.log(`\n📅 Phases:`);
  plan.phases.forEach(phase => {
    console.log(`  ${phase.order}. ${phase.name} (${phase.estimatedDuration}h)`);
  });

  if (plan.touchpoints.length > 0) {
    console.log(`\n🔗 Team Touchpoints:`);
    plan.touchpoints.forEach(tp => {
      console.log(`  - ${tp.sourceAgent} ↔ ${tp.targetAgent}: ${tp.description}`);
    });
  }

  if (plan.risks.length > 0) {
    console.log(`\n⚠️  Risks:`);
    plan.risks.forEach(risk => {
      console.log(`  - [${risk.severity.toUpperCase()}] ${risk.description}`);
      console.log(`    Mitigation: ${risk.mitigation}`);
    });
  }

  console.log(`\n📅 Timeline:`);
  console.log(`  Start: ${plan.timeline.startDate.toLocaleDateString()}`);
  console.log(`  End: ${plan.timeline.endDate.toLocaleDateString()}`);

  console.log('\n' + '='.repeat(60));
  console.log('✅ Demo Complete!\n');

  // Show system status
  const status = orchestrator.getStatus();
  console.log('📊 System Status:');
  console.log(`  - Agents: ${status.agents}`);
  console.log(`  - Pending Tasks: ${status.pendingTasks}`);
  console.log(`  - Messages: ${status.messages}`);
}

// Run demo
main().catch(console.error);
