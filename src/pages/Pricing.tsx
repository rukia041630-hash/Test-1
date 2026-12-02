import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Link } from '../components/Link';
import { Check, Coins, ArrowRight } from 'lucide-react';

const plans = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    blurb: 'For trying out automations on personal tasks.',
    credits: '200 credits / month',
    cta: 'Start for free',
    to: '/dashboard',
    featured: false,
    features: [
      '200 AI credits per month',
      'Up to 3 active workflows',
      '10+ core integrations',
      '7-day execution history',
      'Community support',
    ],
  },
  {
    name: 'Pro',
    price: '$29',
    period: 'per month',
    blurb: 'For professionals running their day on autopilot.',
    credits: '1,000 credits / month',
    cta: 'Start Pro trial',
    to: '/dashboard',
    featured: true,
    features: [
      '1,000 AI credits per month',
      'Unlimited active workflows',
      'All 80+ integrations',
      '90-day execution history',
      'Priority email support',
      'Team workspace (up to 5 seats)',
    ],
  },
  {
    name: 'Team',
    price: '$99',
    period: 'per month',
    blurb: 'For teams automating shared operations at scale.',
    credits: '5,000 credits / month',
    cta: 'Contact sales',
    to: '/dashboard',
    featured: false,
    features: [
      '5,000 AI credits per month',
      'Everything in Pro',
      'Unlimited team seats',
      'SSO and audit logs',
      'Dedicated success manager',
      'Custom integrations',
    ],
  },
];

const creditRows = [
  { action: 'Simple step (webhook, filter, delay)', cost: '1 credit' },
  { action: 'AI step (summarize, classify, draft)', cost: '3 credits' },
  { action: 'Workflow run (per execution)', cost: '1 credit' },
  { action: 'Bulk AI processing (per 100 items)', cost: '50 credits' },
];

export function Pricing() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-brand-300">Pricing</p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Simple plans, <span className="text-gradient">credit-based usage</span>
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-slate-400">
          Start free, upgrade when you automate more. Credits are consumed only when a workflow actually runs.
        </p>
      </div>

      <div className="mt-14 grid gap-6 lg:grid-cols-3">
        {plans.map((plan) => (
          <Card
            key={plan.name}
            hover
            className={`relative p-6 sm:p-8 ${
              plan.featured ? 'border-brand-500/50 shadow-glow-sm lg:-my-4 lg:py-12' : ''
            }`}
          >
            {plan.featured && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-gradient px-4 py-1 text-xs font-semibold text-white shadow-glow-sm">
                Most popular
              </span>
            )}
            <h2 className="font-display text-xl font-semibold text-white">{plan.name}</h2>
            <p className="mt-1 text-sm text-slate-400">{plan.blurb}</p>
            <div className="mt-6 flex items-baseline gap-2">
              <span className="font-display text-4xl font-bold text-white">{plan.price}</span>
              <span className="text-sm text-slate-500">{plan.period}</span>
            </div>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-brand-300">
              <Coins className="h-3.5 w-3.5" />
              {plan.credits}
            </p>

            <ul className="mt-6 space-y-3">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-slate-300">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  {f}
                </li>
              ))}
            </ul>

            <Link to={plan.to} className="mt-8 block">
              <Button variant={plan.featured ? 'primary' : 'secondary'} className="w-full">
                {plan.cta}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </Card>
        ))}
      </div>

      {/* Credit usage table */}
      <div className="mx-auto mt-20 max-w-2xl">
        <h2 className="text-center font-display text-2xl font-bold text-white">What a credit buys</h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          Credits are deducted per action. Unused credits roll over for 30 days.
        </p>
        <Card className="mt-8 divide-y divide-white/5">
          {creditRows.map((row) => (
            <div key={row.action} className="flex items-center justify-between gap-4 p-4">
              <span className="text-sm text-slate-300">{row.action}</span>
              <span className="shrink-0 font-mono text-sm font-medium text-brand-300">{row.cost}</span>
            </div>
          ))}
        </Card>
        <p className="mt-6 text-center text-xs text-slate-500">
          Need more volume? Additional credit packs are available in the dashboard at $5 per 500 credits.
        </p>
      </div>
    </div>
  );
}
