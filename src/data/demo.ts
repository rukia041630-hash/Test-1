export type WorkflowStatus = 'active' | 'paused' | 'draft';

export interface WorkflowStep {
  id: string;
  title: string;
  detail: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  status: WorkflowStatus;
  trigger: string;
  steps: WorkflowStep[];
  runs: number;
  successRate: number;
  updatedAt: string;
}

export type ExecutionStatus = 'success' | 'running' | 'failed';

export interface Execution {
  id: string;
  workflowName: string;
  status: ExecutionStatus;
  duration: string;
  creditsUsed: number;
  time: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export interface User {
  name: string;
  email: string;
  initials: string;
  plan: string;
  credits: number;
  creditsTotal: number;
  renewDate: string;
}

export const demoUser: User = {
  name: 'Alex Morgan',
  email: 'alex@northwind.io',
  initials: 'AM',
  plan: 'Pro',
  credits: 420,
  creditsTotal: 1000,
  renewDate: 'Jan 1, 2027',
};

export const demoWorkflows: Workflow[] = [
  {
    id: 'wf-001',
    name: 'Lead Digest to Slack',
    description: 'Summarize new CRM leads each morning and post them to the #sales channel.',
    status: 'active',
    trigger: 'Every weekday at 8:00 AM',
    steps: [
      { id: 's1', title: 'Schedule trigger', detail: 'Runs every weekday at 8:00 AM' },
      { id: 's2', title: 'Fetch CRM leads', detail: 'Query leads created in the last 24h' },
      { id: 's3', title: 'Summarize with AI', detail: 'Group by pipeline stage and score' },
      { id: 's4', title: 'Post to Slack', detail: 'Send digest to #sales as thread' },
    ],
    runs: 128,
    successRate: 99.2,
    updatedAt: '2 hours ago',
  },
  {
    id: 'wf-002',
    name: 'Support Ticket Triage',
    description: 'Classify incoming support tickets by urgency and route them to the right queue.',
    status: 'active',
    trigger: 'When a new ticket is created',
    steps: [
      { id: 's1', title: 'Webhook trigger', detail: 'Fires on new ticket event' },
      { id: 's2', title: 'Classify with AI', detail: 'Detect urgency, topic, and sentiment' },
      { id: 's3', title: 'Route ticket', detail: 'Assign to Urgent, Billing, or General queue' },
      { id: 's4', title: 'Notify on-call', detail: 'Page on-call if urgency is critical' },
    ],
    runs: 861,
    successRate: 97.8,
    updatedAt: 'yesterday',
  },
  {
    id: 'wf-003',
    name: 'Invoice Reminder',
    description: 'Send polite payment reminders for overdue invoices, escalating after 14 days.',
    status: 'paused',
    trigger: 'Daily at 9:00 AM',
    steps: [
      { id: 's1', title: 'Schedule trigger', detail: 'Runs daily at 9:00 AM' },
      { id: 's2', title: 'Find overdue invoices', detail: 'Filter invoices past due date' },
      { id: 's3', title: 'Draft reminder email', detail: 'Tone adapts to days overdue' },
      { id: 's4', title: 'Send and log', detail: 'Email the client and log activity' },
    ],
    runs: 342,
    successRate: 99.9,
    updatedAt: '3 days ago',
  },
  {
    id: 'wf-004',
    name: 'Competitor Watch',
    description: 'Track competitor blog and changelog updates, then brief the product team weekly.',
    status: 'draft',
    trigger: 'Weekly on Monday',
    steps: [
      { id: 's1', title: 'Schedule trigger', detail: 'Runs every Monday at 7:00 AM' },
      { id: 's2', title: 'Scrape sources', detail: 'Check 5 competitor blogs and changelogs' },
      { id: 's3', title: 'Detect changes', detail: 'Diff against last week snapshot' },
      { id: 's4', title: 'Email briefing', detail: 'Send summary to product team' },
    ],
    runs: 12,
    successRate: 100,
    updatedAt: 'last week',
  },
];

export const demoExecutions: Execution[] = [
  { id: 'ex-101', workflowName: 'Support Ticket Triage', status: 'success', duration: '4.2s', creditsUsed: 3, time: '2 min ago' },
  { id: 'ex-102', workflowName: 'Lead Digest to Slack', status: 'success', duration: '7.8s', creditsUsed: 5, time: '18 min ago' },
  { id: 'ex-103', workflowName: 'Invoice Reminder', status: 'running', duration: '—', creditsUsed: 1, time: '31 min ago' },
  { id: 'ex-104', workflowName: 'Support Ticket Triage', status: 'success', duration: '3.9s', creditsUsed: 3, time: '1 hr ago' },
  { id: 'ex-105', workflowName: 'Competitor Watch', status: 'failed', duration: '12.1s', creditsUsed: 2, time: '3 hr ago' },
  { id: 'ex-106', workflowName: 'Lead Digest to Slack', status: 'success', duration: '6.4s', creditsUsed: 5, time: '5 hr ago' },
];

export const suggestedPrompts = [
  'When I get a new Stripe payment, add the customer to my Mailchimp list and notify #wins in Slack',
  'Every morning, summarize my RSS feeds with AI and email me the top 5 stories',
  'When someone fills my Typeform, create a Trello card and send a welcome SMS',
];

export const aiSeedResponses: Record<string, { reply: string; steps: { title: string; detail: string }[] }> = {
  default: {
    reply:
      'Here is a workflow I drafted from your instructions. You can edit any step below, then run or save it.',
    steps: [
      { title: 'Trigger', detail: 'Starts when the event you described occurs' },
      { title: 'Fetch data', detail: 'Pull the records related to this event' },
      { title: 'AI step', detail: 'Process the data according to your instructions' },
      { title: 'Deliver result', detail: 'Send the output to your chosen destination' },
    ],
  },
};
