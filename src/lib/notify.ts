// Local reminders: one notification at 9 AM on each patient follow-up day. Best-effort, never throws.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Repo } from '../db/repo';
import { parseYmd, todayStr } from './dates';
import { translate, Lang } from './i18n';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function ensureNotifyPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('reminders', { name: 'Reminders', importance: Notifications.AndroidImportance.DEFAULT });
    }
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch { return false; }
}

export async function cancelReminders() {
  try { await Notifications.cancelAllScheduledNotificationsAsync(); } catch { /* ignore */ }
}

export async function syncReminders(lang: Lang) {
  try {
    const s = await Repo.getSettings();
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!s.notifyEnabled) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    const list = await Repo.upcomingFollowUps(60);
    const today = todayStr();
    const now = Date.now();
    const jobs: { at: Date; name: string }[] = [];
    for (const f of list) {
      if (f.date < today) continue;
      const at = parseYmd(f.date); at.setHours(9, 0, 0, 0);
      if (at.getTime() <= now) continue;
      jobs.push({ at, name: f.name });
    }
    jobs.sort((a, b) => a.at.getTime() - b.at.getTime());
    for (const j of jobs.slice(0, 60)) { // iOS keeps at most 64 pending local notifications
      await Notifications.scheduleNotificationAsync({
        content: { title: translate('notifTitle', lang), body: translate('notifBody', lang).replace('{name}', j.name) },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: j.at, channelId: 'reminders' },
      });
    }
  } catch { /* reminders are best-effort */ }
}
