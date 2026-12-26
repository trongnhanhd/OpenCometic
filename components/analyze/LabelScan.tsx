'use client'

import { useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import { loadFullList } from '@/components/IngredientPick'
import type { OcrLabel } from '@/lib/label-ocr'

/** Đọc bảng thành phần từ ảnh chụp nhãn. Ảnh được đọc ngay trên máy người dùng, không gửi đi đâu. */
export default function LabelScan({ name, action, open, onClose, onRead }: { /** tên ô sẽ điền, để phân biệt khi trang có hai ô */ name: string; /** chữ trên nút gửi */ action: string; open: boolean; onClose: () => void; onRead: (r: OcrLabel) => void }) {
  const [photo, setPhoto] = useState<string | null>(null)
  const [step, setStep] = useState<{ text: string; done: number } | null>(null)
  const [result, setResult] = useState<OcrLabel | null>(null)
  const [error, setError] = useState<string | null>(null)
  const job = useRef<AbortController | null>(null)

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo) }, [photo])
  useEffect(() => () => job.current?.abort(), [])

  function close() {
    job.current?.abort()
    setStep(null)
    setPhoto(null)
    setResult(null)
    setError(null)
    onClose()
  }

  async function read(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    job.current?.abort()
    const ctl = (job.current = new AbortController())
    setError(null)
    setResult(null)
    setPhoto(URL.createObjectURL(file))
    setStep({ text: 'Đang chuẩn bị ảnh', done: 0 })
    try {
      const [{ MAX_PHOTO, ScanError, scanPhoto }, { indexNames, readOcr }] = await Promise.all([import('@/lib/label-scan'), import('@/lib/label-ocr')])
      if (file.size > MAX_PHOTO) throw new ScanError('Ảnh quá lớn (tối đa 15 MB).')
      // Thư viện tên chỉ để sửa chữ đọc lệch: tải không được thì vẫn dùng chữ máy đọc
      const names = loadFullList().catch(() => [])
      const raw = await scanPhoto(file, (text, done) => { if (!ctl.signal.aborted) setStep({ text, done }) }, ctl.signal).catch((err) => {
        if (err instanceof ScanError || ctl.signal.aborted) throw err
        console.error(err)
        throw new ScanError('Chưa tải được bộ đọc chữ. Kiểm tra mạng rồi thử lại.')
      })
      const label = readOcr(raw, indexNames(await names))
      if (ctl.signal.aborted) return
      if (!label.known && label.count < 4) throw new ScanError('Chưa thấy bảng thành phần trong ảnh. Hãy chụp gần hơn, thẳng góc và đủ sáng, chỉ lấy phần thành phần.')
      setResult(label)
      onRead(label)
    } catch (err) {
      if (!ctl.signal.aborted) setError(err instanceof Error && !(err instanceof TypeError) ? err.message : 'Không đọc được ảnh này.')
    } finally {
      if (job.current === ctl) setStep(null)
    }
  }

  if (!open) return null
  return (
    <div className="scan-box small" role="region" aria-label={`Quét từ ảnh: ${name}`}>
      {/* Ảnh ở máy người dùng, không qua máy chủ nên không dùng next/image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo && <a href={photo} target="_blank" rel="noreferrer" title="Mở ảnh cỡ lớn để so"><img src={photo} alt="Ảnh nhãn vừa chọn" /></a>}
      <div className="scan-main">
        <div className="scan-head">
          <strong>{result ? `Đọc được ${result.count} thành phần, ${result.known} có trong thư viện` : 'Chụp mặt sau chai, chỉ lấy phần thành phần'}</strong>
          <button type="button" className="icon-btn" onClick={close} aria-label="Đóng khung quét"><Icon name="close" /></button>
        </div>
        {step ? (
          <>
            <progress max={1} value={step.text === 'Đang đọc chữ' ? step.done : undefined} aria-label={step.text} />
            <p className="muted m-0" role="status">{step.text}{step.text === 'Đang đọc chữ' && ` ${Math.round(step.done * 100)}%`}…{step.text === 'Đang tải bộ đọc chữ' && ' Lần đầu tải vài MB.'}</p>
          </>
        ) : result ? (
          <>
            <p className="m-0">Đã điền vào khung bên trên. Hãy so lại với nhãn trước khi bấm {action}.</p>
            {result.fixed.length > 0 && <p className="muted m-0">Đã sửa theo thư viện: {result.fixed.map((f) => `${f.from} thành ${f.to}`).join('; ')}.</p>}
            {result.unsure.length > 0 && <p className="warn-text m-0">Nên xem kỹ: {result.unsure.slice(0, 8).join(', ')}{result.unsure.length > 8 ? ` và ${result.unsure.length - 8} tên khác` : ''}.</p>}
          </>
        ) : (
          <p className="muted m-0">Chụp thẳng góc, đủ sáng, chữ rõ nét. Chai cong thì chụp từng mặt gần hơn. Ảnh được đọc ngay trên máy của bạn, không gửi lên trang.</p>
        )}
        {error && <p className="error m-0" role="alert">{error}</p>}
        <div className="formula-tools">
          {step ? (
            <button type="button" className="btn secondary pill small-btn" onClick={() => { job.current?.abort(); setStep(null) }}>Dừng</button>
          ) : (
            <>
              <label className="btn pill small-btn formula-upload scan-camera"><Icon name="photo_camera" /> {photo ? 'Chụp lại' : 'Chụp ảnh'}<input type="file" accept="image/*" capture="environment" onChange={read} className="sr-only" /></label>
              <label className="btn secondary pill small-btn formula-upload"><Icon name="assignment" /> {photo ? 'Chọn ảnh khác' : 'Chọn ảnh có sẵn'}<input type="file" accept="image/*" onChange={read} className="sr-only" /></label>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
