import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

// Cloud sync is OPTIONAL. It is enabled only when both variables are set at build time
// (e.g. in Vercel → Project → Settings → Environment Variables). Without them the
// platform runs fully on the device: local library + file export/import.
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim()

export const cloudEnabled = Boolean(url && key)

const TIMEOUT_MS = 6000

/** Fails fast on slow/unreachable networks instead of hanging the classroom screen. */
const timeoutFetch: typeof fetch = (input, init) => {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  init?.signal?.addEventListener('abort', () => ctrl.abort())
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer))
}

export const supabase: SupabaseClient | null = cloudEnabled
  ? createClient(url!, key!, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'droos-auth' },
      global: { fetch: timeoutFetch },
    })
  : null

/** Current teacher session: null when signed out or cloud disabled, undefined while loading. */
export function useSession(): Session | null | undefined {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)
  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}

/** Turns network/auth errors into short Arabic messages for teachers. */
export function arabicError(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e)
  if (/failed to fetch|network|abort|timeout|load failed/i.test(m)) return 'تعذّر الاتصال بالخادم. تحقق من الإنترنت، فالدروس المحفوظة على هذا الجهاز تعمل بدون اتصال.'
  if (/invalid login/i.test(m)) return 'البريد أو كلمة المرور غير صحيحة.'
  if (/already registered/i.test(m)) return 'هذا البريد مسجّل بالفعل، سجّل الدخول.'
  if (/at least 6/i.test(m)) return 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.'
  if (/email not confirmed/i.test(m)) return 'لم يتم تأكيد البريد بعد. افتح رسالة التأكيد ثم سجّل الدخول.'
  if (/row-level security|permission|jwt/i.test(m)) return 'لا تملك صلاحية تعديل هذا الدرس. سجّل الدخول بحساب صاحبه.'
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.'
}
