import crypto from 'crypto';
import { env } from '../config/env';

export function generateTicketCode(bookingId: string, eventId: string): string {
  const payload = `${bookingId}:${eventId}`;
  const sig = crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(payload)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();
  const shortId = bookingId.replace(/-/g, '').slice(0, 8).toUpperCase();
  return `EF-${shortId}-${sig}`;
}

export function verifyTicketCodeSignature(
  ticketCode: string,
  bookingId: string,
  eventId: string
): boolean {
  try {
    const expected = generateTicketCode(bookingId, eventId);
    const expectedBuf = Buffer.from(expected, 'utf8');
    const actualBuf = Buffer.from(ticketCode.trim(), 'utf8');
    if (expectedBuf.length !== actualBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, actualBuf);
  } catch {
    return false;
  }
}
