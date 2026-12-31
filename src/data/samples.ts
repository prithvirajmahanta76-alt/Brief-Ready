export interface SampleRequest {
  id: string;
  label: string;
  description: string;
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'minimal',
    label: 'Minimal Request (Round 1)',
    description: 'Short, vague request with hidden assumptions',
    text: 'Build a modern website quickly.',
  },
  {
    id: 'bakery',
    label: 'Bakery Site (Round 1)',
    description: 'Mix of deliverables, responsibility, deadline, and vague scope',
    text: "We need a simple site for our bakery with a menu page and contact form. I'll send photos. Launch before 10 March.",
  },
  {
    id: 'detailed',
    label: 'Detailed SaaS Landing',
    description: 'Clear deliverables, constraints, exclusions, and budget',
    text: 'We need a landing page, pricing page, and contact form for our analytics tool. Must be mobile-responsive and built in React. No blog needed. We will provide all written copy and brand assets. Budget is $3,500 and we want to launch before 15 April.',
  },
  {
    id: 'contradictory',
    label: 'Contradictory & Hedged',
    description: 'Tests conflict detection, hedging, and negation handling',
    text: "We want a simple site ASAP with e-commerce checkout and user accounts. Maybe add a blog later, not sure yet. No backend please. We'll see about the logo.",
  },
];
