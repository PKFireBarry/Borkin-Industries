import { collection, getDocs, limit, query, where } from 'firebase/firestore'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/firebase'
import { bookingForCaller } from '@/lib/auth/api-guard'
import { getCouponByCode, recordCouponUsage } from '@/lib/firebase/coupons'
import { ensureServerSession } from '@/lib/firebase/server-session'

/** Counts a coupon against a new booking, using what the booking says. */
export async function POST(request: NextRequest) {
  await ensureServerSession()
  const { bookingId } = await request.json()
  const result = await bookingForCaller(bookingId, 'client')
  if ('response' in result) return result.response
  const { booking } = result

  const { couponCode, couponDiscount, originalPrice } = booking
  if (!couponCode || !couponDiscount || !originalPrice) return NextResponse.json({ ok: false })

  const used = await getDocs(query(collection(db, 'couponUsage'), where('bookingId', '==', bookingId), limit(1)))
  if (!used.empty) return NextResponse.json({ ok: true })

  const coupon = await getCouponByCode(couponCode)
  if (!coupon || (coupon.contractorId && coupon.contractorId !== booking.contractorId)) {
    return NextResponse.json({ ok: false })
  }
  await recordCouponUsage(
    coupon.id,
    bookingId,
    booking.clientId,
    booking.contractorId,
    Math.round(couponDiscount * 100),
    Math.round(originalPrice * 100),
    Math.round(booking.paymentAmount * 100),
  )
  return NextResponse.json({ ok: true })
}
