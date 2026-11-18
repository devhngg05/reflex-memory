/**
 * Combo formatting and state helpers
 */

export function formatCombo(consecutiveCorrect: number, isCorrect: boolean): string {
  if (!isCorrect) {
    return '✗ Sai!';
  }

  const multiplier =
    consecutiveCorrect >= 10 ? 5 :
    consecutiveCorrect >= 5 ? 3 :
    consecutiveCorrect >= 3 ? 2 :
    1;

  return `×${multiplier} (${consecutiveCorrect} đúng)`;
}

export function getComboMilestone(consecutiveCorrect: number): boolean {
  // Milestones for visual celebration: 2, 3, 5, 10, 15...
  return [2, 3, 5, 10, 15, 20].includes(consecutiveCorrect);
}
