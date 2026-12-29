// The privacy page says our database keeps no IP address. The preference routes
// still need to tell one connection from another for an hour, to slow down
// somebody asking for many email changes. They store this instead: the daily
// marker the agent log and The 15-Hour Week use (agent-log/salt.ts). Its salt is
// deleted when the UTC day ends, and after that nobody can work the address back
// out. The columns keep their old names, `ip` and `requester_ip`.
// Mirror across the three sites.

import { getSupabaseAdmin } from '@/lib/supabase'
import { visitorDay } from '@/lib/agent-log/salt'

// No salt means no marker, never the address.
export async function ipMarker(ip: string | null | undefined): Promise<string | null> {
  if (!ip) return null
  try {
    const { data, error } = await getSupabaseAdmin().rpc('page_request_salt')
    const row = (Array.isArray(data) ? data[0] : data) as { salt?: string } | null
    if (error || !row?.salt) return null
    return await visitorDay(row.salt, ip, 'preferences')
  } catch {
    return null
  }
}
