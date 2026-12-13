-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Booking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "tickets" INTEGER NOT NULL,
    "ticketPriceAtBooking" REAL NOT NULL,
    "totalPrice" REAL NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "paymentOrderId" TEXT,
    "paymentId" TEXT,
    "paymentMethod" TEXT,
    "paymentStatus" TEXT NOT NULL DEFAULT 'PAID',
    "status" TEXT NOT NULL DEFAULT 'CONFIRMED',
    "bookedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Booking" ("bookedAt", "eventId", "id", "status", "ticketPriceAtBooking", "tickets", "totalPrice", "updatedAt", "userId") SELECT "bookedAt", "eventId", "id", "status", "ticketPriceAtBooking", "tickets", "totalPrice", "updatedAt", "userId" FROM "Booking";
DROP TABLE "Booking";
ALTER TABLE "new_Booking" RENAME TO "Booking";
CREATE INDEX "Booking_userId_idx" ON "Booking"("userId");
CREATE INDEX "Booking_eventId_idx" ON "Booking"("eventId");
CREATE TABLE "new_Event" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "venue" TEXT NOT NULL,
    "city" TEXT NOT NULL DEFAULT 'Mumbai',
    "category" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'English',
    "rating" REAL NOT NULL DEFAULT 4.7,
    "dateTime" DATETIME NOT NULL,
    "ticketPrice" REAL NOT NULL,
    "availableSeats" INTEGER NOT NULL,
    "imageUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Event" ("availableSeats", "category", "createdAt", "dateTime", "description", "eventCode", "id", "imageUrl", "name", "ticketPrice", "updatedAt", "venue") SELECT "availableSeats", "category", "createdAt", "dateTime", "description", "eventCode", "id", "imageUrl", "name", "ticketPrice", "updatedAt", "venue" FROM "Event";
DROP TABLE "Event";
ALTER TABLE "new_Event" RENAME TO "Event";
CREATE UNIQUE INDEX "Event_eventCode_key" ON "Event"("eventCode");
CREATE INDEX "Event_dateTime_idx" ON "Event"("dateTime");
CREATE INDEX "Event_category_idx" ON "Event"("category");
CREATE INDEX "Event_city_idx" ON "Event"("city");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
