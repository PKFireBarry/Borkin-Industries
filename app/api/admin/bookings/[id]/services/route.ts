import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@clerk/nextjs/server'
import { isAdmin } from '@/lib/auth/role-helpers'
import { db } from '@/firebase'
import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { moveCardHold, PriceChangeError } from '@/lib/stripe/move-card-hold'
import { billedUnits, bookingDays, discountedBase, priceWithFees, serviceTotal, withUnit } from '@/lib/booking/pricing'
import { getBookedCoupon } from '@/lib/firebase/coupons'
import { sendAdminPriceUpdatedNotifications } from '@/lib/email/notifications'
import type { Booking } from '@/types/booking'
import type { Client } from '@/types/client'
import type { Contractor } from '@/types/contractor'
import { getAllPlatformServices } from '@/lib/firebase/services'
import { ensureServerSession } from '@/lib/firebase/server-session'

/** Tells the owner and the sitter. False when either email did not go out. */
async function emailNewPrice(updated: Booking, previousServices: NonNullable<Booking['services']>): Promise<boolean> {
  const [clientSnap, contractorSnap, platformServices] = await Promise.all([
    getDoc(doc(db, 'clients', updated.clientId)),
    getDoc(doc(db, 'contractors', updated.contractorId)),
    getAllPlatformServices()
  ])
  if (!clientSnap.exists() || !contractorSnap.exists()) return false
  return sendAdminPriceUpdatedNotifications(
    updated,
    { id: clientSnap.id, ...clientSnap.data() } as Client,
    { id: contractorSnap.id, ...contractorSnap.data() } as Contractor,
    platformServices,
    previousServices
  )
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureServerSession()
  try {
    const { id } = await params
    const user = await currentUser()

    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { services } = await request.json() as {
      services: Array<{
        serviceId: string
        paymentType: 'one_time' | 'daily'
        price: number
        name?: string
      }>
    }

    if (!services || !Array.isArray(services) || services.length === 0) {
      return NextResponse.json({ error: 'Services array is required' }, { status: 400 })
    }

    // Fetch the booking
    const bookingRef = doc(db, 'bookings', id)
    const bookingSnap = await getDoc(bookingRef)

    if (!bookingSnap.exists()) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
    }

    const booking = { id: bookingSnap.id, ...bookingSnap.data() } as Booking

    if (booking.status !== 'pending' && booking.status !== 'approved') {
      return NextResponse.json({ error: 'Can only edit pending or approved bookings' }, { status: 400 })
    }

    // Save previous services for email diff
    const previousServices = booking.services || []

    // Recalculate fees: service prices are in cents. A daily service counts every day.
    const days = booking.numberOfDays || bookingDays(booking.startDate, booking.endDate) || 1
    const nightlyServices = (services as NonNullable<Booking['services']>).map(withUnit)
    const originalCents = serviceTotal(nightlyServices, days)
    // Editing a price used to drop the owner's coupon and charge them in full.
    const coupon = booking.couponCode ? await getBookedCoupon(booking.couponCode, booking.createdAt).catch(() => null) : null
    const baseServiceAmountCents = discountedBase(originalCents, billedUnits(nightlyServices, days), coupon, booking)
    if (baseServiceAmountCents <= 0) {
      return NextResponse.json({ error: 'The total for these services must be more than zero.' }, { status: 400 })
    }
    const couponFields = booking.couponCode
      ? { couponDiscount: (originalCents - baseServiceAmountCents) / 100, originalPrice: originalCents / 100 }
      : {}
    const priced = priceWithFees(baseServiceAmountCents)
    const fees = {
      totalAmount: priced.total / 100,
      baseAmount: priced.base / 100,
      platformFee: priced.platformFee / 100,
      stripeFee: priced.stripeFee / 100,
    }

    // Stripe first, then the record. If either step fails the other is left, or put
    // back, as it was, so the saved price and the card hold always match.
    const moved = await moveCardHold(booking, priced.total, baseServiceAmountCents)
    try {
      await updateDoc(bookingRef, {
        services: nightlyServices,
        paymentAmount: fees.totalAmount,
        baseServiceAmount: fees.baseAmount,
        platformFee: fees.platformFee,
        stripeFee: fees.stripeFee,
        ...couponFields,
        ...moved.bookingFields,
        updatedAt: new Date().toISOString()
      })
    } catch (error) {
      console.error('Price change not saved, putting the card hold back:', error)
      await moved.undo()
      throw new PriceChangeError('The new price could not be saved, so nothing changed. Please try again.', 500)
    }
    await moved.finish()

    // The price is saved from here on, so a problem with the emails is not a failed save.
    let emailsSent = false
    try {
      emailsSent = await emailNewPrice({
        ...booking,
        ...moved.bookingFields,
        services: nightlyServices,
        paymentAmount: fees.totalAmount,
        baseServiceAmount: fees.baseAmount,
        platformFee: fees.platformFee,
        stripeFee: fees.stripeFee
      }, previousServices)
    } catch (error) {
      console.error('Price saved, but the emails were not sent:', error)
    }

    return NextResponse.json({
      success: true,
      emailsSent,
      booking: {
        id,
        services: nightlyServices,
        paymentAmount: fees.totalAmount,
        baseServiceAmount: fees.baseAmount,
        platformFee: fees.platformFee,
        stripeFee: fees.stripeFee,
        paymentIntentId: moved.bookingFields.paymentIntentId ?? booking.paymentIntentId,
        ...couponFields
      }
    })
  } catch (error) {
    if (error instanceof PriceChangeError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    console.error('Error updating booking services:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
