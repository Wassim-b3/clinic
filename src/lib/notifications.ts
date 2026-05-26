import { supabase } from '@/integrations/supabase/client';

export type NotificationType = 'appointment' | 'prescription' | 'reminder' | 'system' | 'message';

export async function createNotification({
  userId,
  type,
  title,
  body,
  data = {},
}: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: any;
}) {
  try {
    await supabase.from('notifications').insert({
      user_id: userId,
      type,
      title,
      body,
      data,
    });
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
}

export function subscribeToNotifications(userId: string, onNotify: (payload: any) => void) {
  return supabase
    .channel(`public:notifications:user_id=eq.${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        onNotify(payload.new);
      }
    )
    .subscribe();
}

export async function markAsRead(notificationId: string) {
  await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', notificationId);
}
