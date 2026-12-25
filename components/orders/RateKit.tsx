import { rateKitOrder } from '@/app/cua-toi/don-hang/shop-actions'
import Icon from '@/components/Icon'

/** Đánh giá bộ kit OpenCosmetic đóng: 1 đến 5 sao và nhận xét ngắn, sửa lại được */
export default function RateKit({ id, rating, review, back }: { id: string; rating: number | null; review: string | null; back: string }) {
  return (
    <details className="order-more" id={`danh-gia-${id}`}>
      <summary className="btn secondary pill small-btn">{rating ? `Bạn đã chấm ${rating} sao, sửa đánh giá` : 'Đánh giá Bộ Kit'}</summary>
      <form action={rateKitOrder} className="stack">
        <input type="hidden" name="id" value={id} /><input type="hidden" name="back" value={back} />
        <fieldset className="rate-stars">
          <legend className="small">Bộ kit có đủ, đúng và đóng gói cẩn thận không?</legend>
          {/* Xếp ngược để CSS tô được các sao đứng trước sao đang chọn */}
          {[5, 4, 3, 2, 1].map((n) => <label key={n}><input type="radio" name="rating" value={n} required defaultChecked={rating === n} aria-label={`${n} sao`} /><Icon name="star" fill /></label>)}
        </fieldset>
        <label className="field"><span className="sr-only">Nhận xét</span><textarea name="review" rows={2} maxLength={500} defaultValue={review ?? ''} placeholder="Nhận xét, không bắt buộc" /></label>
        <button type="submit" className="btn pill small-btn">{rating ? 'Lưu đánh giá' : 'Gửi đánh giá'}</button>
      </form>
    </details>
  )
}
