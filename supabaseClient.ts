import { createClient, type RealtimeChannel } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseBrowser =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export function subscribeToSkillSwapUpdates(onChange: () => void): () => void {
  if (!supabaseBrowser) return () => undefined;

  const channel: RealtimeChannel = supabaseBrowser
    .channel('skillswap-live-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'skill_offers' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'time_slots' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'credit_ledger' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, onChange)
    .subscribe();

  return () => {
    void supabaseBrowser.removeChannel(channel);
  };
}
