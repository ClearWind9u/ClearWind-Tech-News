import { BrainCircuit, Cloud, Code2, Rocket, ShieldCheck, Smartphone, type LucideIcon } from 'lucide-react';

export type CategoryScene = 'ai' | 'code' | 'security' | 'cloud' | 'mobile' | 'trends';

export interface CategoryVisual {
  scene: CategoryScene;
  icon: LucideIcon;
  /** Text/icon color, AA on surface in both themes. */
  tone: string;
  /** Soft tinted background for covers, badges and active tabs. */
  tint: string;
}

const CATEGORY_VISUALS: Record<string, CategoryVisual> = {
  'AI & Machine Learning': { scene: 'ai', icon: BrainCircuit, tone: 'text-violet-700 dark:text-violet-300', tint: 'bg-violet-500/10' },
  'Software Engineering': { scene: 'code', icon: Code2, tone: 'text-emerald-700 dark:text-emerald-300', tint: 'bg-emerald-500/10' },
  Cybersecurity: { scene: 'security', icon: ShieldCheck, tone: 'text-rose-700 dark:text-rose-300', tint: 'bg-rose-500/10' },
  'DevOps & Cloud': { scene: 'cloud', icon: Cloud, tone: 'text-sky-700 dark:text-sky-300', tint: 'bg-sky-500/10' },
  'Mobile & Web': { scene: 'mobile', icon: Smartphone, tone: 'text-cyan-800 dark:text-cyan-300', tint: 'bg-cyan-500/10' },
  'Tech Trends & Startups': { scene: 'trends', icon: Rocket, tone: 'text-amber-800 dark:text-amber-300', tint: 'bg-amber-500/10' },
};

export function getCategoryVisual(category: string): CategoryVisual {
  return CATEGORY_VISUALS[category] ?? CATEGORY_VISUALS['Tech Trends & Startups'];
}
