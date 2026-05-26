import { supabase } from '@/integrations/supabase/client';
import { AuditAction } from '@/types';

type AuditLogParams = {
  action: AuditAction;
  tableName?: string;
  recordId?: string;
  oldData?: any;
  newData?: any;
};

export async function logAudit(params: AuditLogParams) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from('audit_logs').insert({
      user_id: user.id,
      action: params.action,
      table_name: params.tableName,
      record_id: params.recordId,
      old_data: params.oldData,
      new_data: params.newData,
      user_agent: navigator.userAgent,
      // ip_address is typically handled backend-side in Supabase (e.g., using a Postgres function or default value that reads headers), 
      // but we leave it out here for client side insertion
    });
  } catch (error) {
    console.error('Failed to log audit event:', error);
  }
}
