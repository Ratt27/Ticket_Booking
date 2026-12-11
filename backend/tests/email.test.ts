import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendBookingConfirmationEmail } from '../src/utils/email';

describe('Brevo Email Helper (sendBookingConfirmationEmail)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends an HTML booking confirmation email via Brevo SMTP API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ messageId: '<msg-123@smtp-relay.mailin.fr>' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await sendBookingConfirmationEmail(
      {
        to: 'alice@example.com',
        userName: 'Alice Johnson',
        bookingId: 'booking-abc-123',
        eventName: 'Acoustic Sunset & Jazz Quartet',
        eventCode: 'CON-2026-05',
        venue: 'Botanical Amphitheatre',
        eventDateTime: '2027-01-10T18:00:00.000Z',
        tickets: 2,
        seatIds: ['D4', 'D5'],
        totalPrice: 84,
        bookedAt: '2026-12-11T05:30:00.000Z',
      },
      {
        apiKey: 'xkeysib-test-key',
        senderEmail: 'bookings@mygmail.com',
      }
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({
      accept: 'application/json',
      'api-key': 'xkeysib-test-key',
      'content-type': 'application/json',
    });

    const body = JSON.parse(String(init?.body));
    expect(body.sender).toEqual({
      name: 'Booking App',
      email: 'bookings@mygmail.com',
    });
    expect(body.to).toEqual([{ email: 'alice@example.com' }]);
    expect(body.subject).toMatch(/Booking Confirmed!/i);
    expect(body.htmlContent).toContain('Alice Johnson');
    expect(body.htmlContent).toContain('booking-abc-123');
    expect(body.htmlContent).toContain('Acoustic Sunset &amp; Jazz Quartet');
    expect(body.htmlContent).toContain('D4, D5');
    expect(body.htmlContent).toContain('$84.00');
  });

  it('logs error and does not throw when Brevo returns non-OK or fetch rejects', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'unauthorized', message: 'Key not found' }), {
          status: 401,
        })
      )
      .mockRejectedValueOnce(new Error('Network timeout'));

    await expect(
      sendBookingConfirmationEmail(
        {
          to: 'alice@example.com',
          userName: 'Alice',
          bookingId: 'b-1',
          eventName: 'Jazz Night',
          eventCode: 'J-1',
          venue: 'Main Hall',
          eventDateTime: '2027-01-10T18:00:00.000Z',
          tickets: 1,
          seatIds: ['A1'],
          totalPrice: 42,
          bookedAt: '2026-12-11T05:30:00.000Z',
        },
        {
          apiKey: 'xkeysib-test-key',
          senderEmail: 'bookings@mygmail.com',
        }
      )
    ).resolves.toBeUndefined();

    await expect(
      sendBookingConfirmationEmail(
        {
          to: 'alice@example.com',
          userName: 'Alice',
          bookingId: 'b-2',
          eventName: 'Jazz Night',
          eventCode: 'J-1',
          venue: 'Main Hall',
          eventDateTime: '2027-01-10T18:00:00.000Z',
          tickets: 1,
          seatIds: ['A2'],
          totalPrice: 42,
          bookedAt: '2026-12-11T05:30:00.000Z',
        },
        {
          apiKey: 'xkeysib-test-key',
          senderEmail: 'bookings@mygmail.com',
        }
      )
    ).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(errorSpy).toHaveBeenCalledTimes(2);
    errorSpy.mockRestore();
  });
});
