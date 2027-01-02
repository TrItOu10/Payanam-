export interface NotificationPrefs {
  showToasts: boolean;
  showDeliveryToasts: boolean;
  autoPauseCriticalOnly: boolean;
  monthlyRecapModal: boolean;
}

const PREFS_KEY = 'payanam_notification_prefs_v1';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  showToasts: true,
  showDeliveryToasts: false,
  autoPauseCriticalOnly: true,
  monthlyRecapModal: false,
};

export function loadNotificationPrefs(): NotificationPrefs {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATION_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    return {
      showToasts: typeof parsed.showToasts === 'boolean' ? parsed.showToasts : DEFAULT_NOTIFICATION_PREFS.showToasts,
      showDeliveryToasts:
        typeof parsed.showDeliveryToasts === 'boolean'
          ? parsed.showDeliveryToasts
          : DEFAULT_NOTIFICATION_PREFS.showDeliveryToasts,
      autoPauseCriticalOnly:
        typeof parsed.autoPauseCriticalOnly === 'boolean'
          ? parsed.autoPauseCriticalOnly
          : DEFAULT_NOTIFICATION_PREFS.autoPauseCriticalOnly,
      monthlyRecapModal:
        typeof parsed.monthlyRecapModal === 'boolean'
          ? parsed.monthlyRecapModal
          : DEFAULT_NOTIFICATION_PREFS.monthlyRecapModal,
    };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export function saveNotificationPrefs(prefs: NotificationPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}
