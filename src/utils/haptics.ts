export type HapticPattern = 'light' | 'success' | 'warning';

export function triggerHaptic(pattern: HapticPattern = 'light'): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    if (pattern === 'warning') {
      navigator.vibrate([20, 35, 20]);
    } else if (pattern === 'success') {
      navigator.vibrate([10, 25, 10]);
    } else {
      navigator.vibrate(10);
    }
  } catch {
    // Ignore vibration errors on unsupported or blocked devices
  }
}
