/**
 * Timer utilities for quiz UI
 * - Format milliseconds to "MM:SS"
 * - Determine timer color based on elapsed time
 * - Warning thresholds: <8s (green), 8-12s (yellow), >12s (red)
 */

export function formatTime(milliseconds: number): string {
  const totalSeconds = Math.round(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export type TimerColor = 'green' | 'yellow' | 'red';

/**
 * Get color for current question timer (0-30s scale for daily)
 * Green: < 8s (fast, mastered)
 * Yellow: 8-12s (good)
 * Red: > 12s (slow)
 */
export function getQuestionTimerColor(elapsedSeconds: number): TimerColor {
  if (elapsedSeconds < 8) return 'green';
  if (elapsedSeconds <= 12) return 'yellow';
  return 'red';
}

/**
 * Get color for overall session timer (arena 60s or daily 30min)
 * Red pulse at <3s remaining
 */
export function getSessionTimerColor(
  remainingSeconds: number,
  isLow: boolean
): TimerColor {
  if (isLow && remainingSeconds < 3) return 'red';
  if (remainingSeconds < 10) return 'red';
  if (remainingSeconds < 30) return 'yellow';
  return 'green';
}

export function shouldPlayTickSound(remainingSeconds: number): boolean {
  return remainingSeconds === 3;
}
