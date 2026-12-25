import type { Category } from '../types';

const icons: Record<Category, string> = {
  transport: '🚗',
  food: '🍔',
  outings: '🎬',
  bills: '📱',
  work: '💼',
  health: '💊',
  shopping: '🛍️',
  freelance_income: '💰',
  other: '📌',
};

export function categoryIcon(cat: Category): string {
  return icons[cat];
}