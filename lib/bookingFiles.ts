import { prisma } from "@/lib/prisma";
import type { BookingFileData } from "@/lib/calendarFile";

// Loads a booking for the calendar and receipt downloads.
// Returns null if it doesn't exist OR doesn't belong to this user.
export async function getBookingForUser(
  bookingId: string,
  userId: string,
  role: string
): Promise<BookingFileData | null> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      customer: { select: { name: true } },
      service: {
        include: { provider: { select: { name: true, businessName: true } } },
      },
    },
  });
  if (!booking) return null;

  const isCustomer = role === "CUSTOMER" && booking.customerId === userId;
  const isProvider = role === "PROVIDER" && booking.service.providerId === userId;
  if (!isCustomer && !isProvider) return null;

  return {
    id: booking.id,
    status: booking.status,
    date: booking.date,
    time: booking.time,
    notes: booking.notes,
    serviceName: booking.service.name,
    price: Number(booking.priceAtBooking ?? booking.service.price),
    durationHours: booking.durationHoursAtBooking ?? booking.service.durationHours,
    providerName: booking.service.provider.businessName || booking.service.provider.name,
    customerName: booking.customer.name,
  };
}