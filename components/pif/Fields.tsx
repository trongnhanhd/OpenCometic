import { HEAVY_METALS, PATHOGENS, type TestKind } from '@/lib/pif'
import FileInput from './FileInput'
import { addTest, uploadFile } from '@/app/my/pif/actions'
import Icon from '@/components/Icon'

/** back: mục kiểm tra cần quay lại sau khi lưu (muc-<số>); bỏ trống thì về đúng thẻ I đến IV */
function Back({ back }: { back?: string }) {
  return back ? <input type="hidden" name="back" value={back} /> : null
}

export function FileSlot({ id, target, label: text, path, url, need, canEdit, back }: {
  id: string; target: string; label: string; path: string | null; url?: string; need: boolean; canEdit: boolean; back?: string
}) {
  return (
    <div className="pif-upload">
      <span className={`pif-file ${path ? 'has' : need ? 'need' : ''}`}><Icon name={path ? 'check' : 'radio_button_unchecked'} label={path ? 'Đã có' : 'Chưa có'} /> {text}</span>
      {path && url && <a className="small" href={url} target="_blank" rel="noreferrer">Xem</a>}
      {canEdit && (
        <form action={uploadFile} className="pif-upload">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="target" value={target} />
          <Back back={back} />
          <FileInput label={`Tệp ${text}`} />
          <button className="btn secondary small" type="submit">{path ? 'Thay' : 'Tải lên'}</button>
        </form>
      )}
    </div>
  )
}

/** Phiếu kiểm nghiệm. strict: bắt buộc đủ ngày và kết quả, dùng khi bổ sung cho mục đang thiếu */
export function TestForm({ id, kind, today, back, strict = false }: { id: string; kind: TestKind; today: string; back?: string; strict?: boolean }) {
  return (
    <form action={addTest} className="card tonal stack small">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="kind" value={kind} />
      <Back back={back} />
      <div className="pif-grid">
        <label className="field"><span>Phòng thử nghiệm</span><input name="lab_name" maxLength={200} /></label>
        <label className="field"><span>Ngày thử</span><input name="tested_on" type="date" max={today} required={strict} /></label>
        {kind === 'micro' && <>
          <label className="field"><span>Tổng vi sinh hiếu khí (cfu/g)</span><input name="tamc" inputMode="decimal" required={strict} /></label>
          {PATHOGENS.map((x) => (
            <label key={x.key} className="field"><span>{x.name}</span>
              <select name={x.key} defaultValue="" required={strict}><option value="">Chưa có</option><option value="absent">Không phát hiện</option><option value="present">Phát hiện</option></select>
            </label>
          ))}
        </>}
        {kind === 'heavy_metal' && HEAVY_METALS.map((m) => (
          <label key={m.key} className="field"><span>{m.name} (mg/kg, tối đa {m.max})</span><input name={m.key} inputMode="decimal" required={strict} /></label>
        ))}
        {kind === 'ph' && <label className="field"><span>pH đo được</span><input name="ph" inputMode="decimal" /></label>}
        {kind === 'challenge' && (
          <label className="field"><span>Kết luận</span><select name="verdict" defaultValue=""><option value="">Chưa có</option><option value="A">Đạt tiêu chí A</option><option value="B">Chỉ đạt tiêu chí B</option><option value="fail">Không đạt</option></select></label>
        )}
        <label className="field"><span>Tệp phiếu (PDF, ảnh){kind !== 'stability' && ', không bắt buộc'}</span><input type="file" name="file" accept="application/pdf,image/jpeg,image/png" required={kind === 'stability'} /></label>
      </div>
      <div><button className="btn small" type="submit">Lưu phiếu</button></div>
    </form>
  )
}
