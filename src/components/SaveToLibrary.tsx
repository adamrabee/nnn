import { Cloud, Download, Save } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sound } from '../audio/sound'
import { downloadLessons, isSample, isSavedLocally, saveLesson, saveLocal } from '../lib/lessons'
import { cloudEnabled, useSession } from '../lib/supabase'
import { useStore } from '../state/store'

/**
 * Save controls for the current lesson:
 *  - always: save on this device + export to a file,
 *  - when cloud sync is configured and the teacher is signed in: upload to the shared library.
 */
export function SaveToLibrary() {
  const session = useSession()
  const { bundle, setBundle } = useStore()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  if (!bundle) return null
  const saved = !isSample(bundle) && isSavedLocally(bundle.lesson.id)

  const saveHere = () => {
    try {
      const b = saveLocal(bundle)
      if (b !== bundle) setBundle(b)
      setMsg({ ok: true, text: 'حُفظ على هذا الجهاز — تجده في «مكتبة الدروس» حتى بدون إنترنت.' })
      sound.play('stage')
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
    }
  }

  const upload = async () => {
    setBusy(true)
    try {
      const b = isSample(bundle) ? saveLocal(bundle) : bundle
      const id = await saveLesson(b)
      const next = { ...b, remoteId: id }
      setBundle(next)
      saveLocal(next)
      setMsg({ ok: true, text: 'رُفع إلى المكتبة السحابية — يظهر على أي جهاز.' })
      sound.play('stage')
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <span className="save-wrap">
      <span className="row">
        <button type="button" className="btn btn-primary" onClick={saveHere}>
          <Save size={18} /> {saved ? 'حفظ التعديلات' : isSample(bundle) ? 'حفظ نسخة في دروسي' : 'حفظ على هذا الجهاز'}
        </button>
        <button type="button" className="btn btn-soft" onClick={() => downloadLessons([bundle])} title="ملف يمكن فتحه على جهاز الفصل عبر «استيراد»">
          <Download size={18} /> تصدير ملف
        </button>
        {cloudEnabled &&
          (session ? (
            <button type="button" className="btn btn-soft" onClick={upload} disabled={busy}>
              <Cloud size={18} /> {busy ? 'جارٍ الرفع…' : bundle.remoteId ? 'تحديث في السحابة' : 'رفع إلى السحابة'}
            </button>
          ) : session === null ? (
            <Link to="/teacher" className="btn btn-ghost btn-sm">
              <Cloud size={16} /> سجّل الدخول للمزامنة
            </Link>
          ) : null)}
      </span>
      {msg && (
        <span className={msg.ok ? 'save-ok' : 'error small'} role={msg.ok ? 'status' : 'alert'}>
          {msg.text}
        </span>
      )}
    </span>
  )
}
