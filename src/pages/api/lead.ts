// Receives consultation requests from LeadForm and emails them to the office through Amazon SES (SES_REGION is set, as on AWS)
// or Resend (RESEND_API_KEY). LEAD_TO and LEAD_FROM are optional; the From address must be on a domain verified
// with the service used. On SES the app's IAM user, whose key is in S3_*, may only send from website@mountbell.com.
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import type { APIRoute } from 'astro';
import { site } from '../../data/site';

export const prerender = false;

const fields = ['name', 'phone', 'profession', 'country', 'experience', 'page'] as const;

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const json = (body: object, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ request }) => {
  const { RESEND_API_KEY: key, SES_REGION: region } = process.env;
  if (!key && !region) return json({ error: 'Email is not set up.' }, 503);

  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return json({ error: 'Bad request.' }, 400);
  }

  const data = Object.fromEntries(fields.map((f) => [f, String(input[f] ?? '').trim().slice(0, 200)]));
  if (data.name.length < 2 || !/^\+91[6-9]\d{9}$/.test(data.phone) || !data.profession) {
    return json({ error: 'Missing details.' }, 400);
  }

  const rows: [string, string][] = [
    ['Name', data.name],
    ['Phone', data.phone],
    ['Profession', data.profession],
    ['Preferred country', data.country || 'Not given'],
    ['Experience', data.experience ? `${data.experience} years` : 'Not given'],
    ['Sent from', `${site.url}${data.page}`],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  const html = `<p>New consultation request from the website.</p><table cellpadding="6" style="border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="color:#666">${k}</td><td><strong>${escape(v)}</strong></td></tr>`)
    .join('')}</table>`;

  const from = process.env.LEAD_FROM || 'Mount Bell Website <website@mountbell.com>';
  const to = (process.env.LEAD_TO || site.email).split(',').map((s) => s.trim());
  const subject = `New consultation request: ${data.name} (${data.profession})`;
  try {
    await (region ? sendWithSes(region, from, to, subject, text, html) : sendWithResend(key!, from, to, subject, text, html));
  } catch (err) {
    console.error('[lead] email not sent', err);
    return json({ error: 'Could not send.' }, 502);
  }
  return json({ ok: true }, 200);
};

async function sendWithSes(region: string, from: string, to: string[], subject: string, text: string, html: string) {
  const client = new SESv2Client({
    region,
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID ?? '', secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? '' },
  });
  const part = (Data: string) => ({ Data, Charset: 'UTF-8' });
  await client.send(new SendEmailCommand({
    FromEmailAddress: from,
    Destination: { ToAddresses: to },
    Content: { Simple: { Subject: part(subject), Body: { Text: part(text), Html: part(html) } } },
  }));
}

async function sendWithResend(key: string, from: string, to: string[], subject: string, text: string, html: string) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, text, html }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}
