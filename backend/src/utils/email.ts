import { env } from '../config/env';

const BREVO_SMTP_EMAIL_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

export interface BookingConfirmationEmailParams {
  to: string;
  userName: string;
  bookingId: string;
  eventName: string;
  eventCode: string;
  venue: string;
  eventDateTime: string;
  tickets: number;
  seatIds?: string[];
  totalPrice: number;
  bookedAt: string;
}

export interface BrevoEmailConfigOverride {
  apiKey?: string;
  senderEmail?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDisplayDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

/**
 * Sends a formatted HTML booking confirmation email via the Brevo Transactional Email API.
 * Never throws so email delivery errors cannot disrupt or roll back bookings.
 */
export async function sendBookingConfirmationEmail(
  params: BookingConfirmationEmailParams,
  configOverride?: BrevoEmailConfigOverride
): Promise<void> {
  const apiKey = (configOverride?.apiKey ?? env.brevoApiKey).trim();
  const senderEmail = (configOverride?.senderEmail ?? env.brevoSenderEmail).trim();

  if (
    !apiKey ||
    apiKey === 'xkeysib-your-brevo-api-key-here' ||
    !senderEmail ||
    senderEmail === 'your-verified-sender@example.com'
  ) {
    console.warn(
      'Skipping booking confirmation email: BREVO_API_KEY or BREVO_SENDER_EMAIL is not configured in backend/.env'
    );
    return;
  }

  const seatsRow =
    params.seatIds && params.seatIds.length > 0
      ? `<tr>
           <td style="padding: 8px 0; color: #6E685F; font-size: 14px;">Seats</td>
           <td style="padding: 8px 0; color: #1F1D1A; font-size: 14px; font-weight: 600; text-align: right;">${escapeHtml(
             params.seatIds.join(', ')
           )}</td>
         </tr>`
      : '';

  const htmlContent = `
    <div style="background-color: #FAF8F5; padding: 32px 16px; font-family: 'Helvetica Neue', Arial, sans-serif; color: #1F1D1A;">
      <div style="max-width: 560px; margin: 0 auto; background-color: #F2EFE9; border: 1px solid #E2DDD5; border-radius: 12px; overflow: hidden;">
        <div style="height: 6px; background-color: #C85A32;"></div>
        <div style="padding: 28px;">
          <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #C85A32;">
            EventHub Box Office
          </p>
          <h1 style="margin: 0 0 12px; font-size: 24px; line-height: 1.25; color: #1F1D1A;">
            Booking Confirmed!
          </h1>
          <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.5; color: #6E685F;">
            Hi ${escapeHtml(params.userName)}, your tickets for <strong style="color: #1F1D1A;">${escapeHtml(
    params.eventName
  )}</strong> are confirmed.
          </p>

          <div style="background-color: #FAF8F5; border: 1px solid #E2DDD5; border-radius: 10px; padding: 16px 18px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #6E685F; font-size: 14px;">Booking ID</td>
                <td style="padding: 8px 0; color: #1F1D1A; font-size: 13px; font-family: monospace; text-align: right;">${escapeHtml(
                  params.bookingId
                )}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6E685F; font-size: 14px;">Event Code</td>
                <td style="padding: 8px 0; color: #1F1D1A; font-size: 14px; font-weight: 600; text-align: right;">${escapeHtml(
                  params.eventCode
                )}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6E685F; font-size: 14px;">Venue</td>
                <td style="padding: 8px 0; color: #1F1D1A; font-size: 14px; font-weight: 600; text-align: right;">${escapeHtml(
                  params.venue
                )}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6E685F; font-size: 14px;">Event Date &amp; Time</td>
                <td style="padding: 8px 0; color: #1F1D1A; font-size: 14px; font-weight: 600; text-align: right;">${escapeHtml(
                  formatDisplayDate(params.eventDateTime)
                )}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6E685F; font-size: 14px;">Tickets</td>
                <td style="padding: 8px 0; color: #1F1D1A; font-size: 14px; font-weight: 600; text-align: right;">${
                  params.tickets
                }</td>
              </tr>
              ${seatsRow}
              <tr>
                <td style="padding: 12px 0 4px; border-top: 1px dashed #D6CFC3; color: #1F1D1A; font-size: 15px; font-weight: 700;">Total Paid</td>
                <td style="padding: 12px 0 4px; border-top: 1px dashed #D6CFC3; color: #A84724; font-size: 18px; font-weight: 800; text-align: right;">$${params.totalPrice.toFixed(
                  2
                )}</td>
              </tr>
            </table>
          </div>

          <p style="margin: 18px 0 0; font-size: 12px; color: #6E685F;">
            Booked at ${escapeHtml(formatDisplayDate(params.bookedAt))}
          </p>
        </div>
      </div>
    </div>
  `;

  try {
    const response = await fetch(BREVO_SMTP_EMAIL_ENDPOINT, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': apiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: 'Booking App',
          email: senderEmail,
        },
        to: [{ email: params.to }],
        subject: `Booking Confirmed! ${params.eventName}`,
        htmlContent,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.error(
        `Brevo booking confirmation email failed (HTTP ${response.status}):`,
        errorText
      );
    }
  } catch (error) {
    console.error('Failed to send booking confirmation email via Brevo:', error);
  }
}
