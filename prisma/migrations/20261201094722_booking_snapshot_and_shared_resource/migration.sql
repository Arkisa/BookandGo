-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "durationHoursAtBooking" INTEGER,
ADD COLUMN     "priceAtBooking" DECIMAL(10,2);

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "singleBookingAtATime" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "Booking_serviceId_date_idx" ON "Booking"("serviceId", "date");
