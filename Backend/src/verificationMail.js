function configured() {
  const { APP_URL, EMAIL_FROM, RESEND_API_KEY } = process.env;
  if (!EMAIL_FROM || !RESEND_API_KEY || !URL.canParse(APP_URL)) return false;
  const url = new URL(APP_URL);
  return (
    url.protocol === 'https:' ||
    (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
  );
}

async function send(email, ticket) {
  const link = new URL('/#verify=' + ticket, process.env.APP_URL).href;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [email],
      subject: 'Verify your email for Tilzo Labs',
      text:
        'Verify your email and sign in to Tilzo Labs within 30 minutes. Open ' +
        link +
        ' in the browser where you signed up. If you did not create an account, ignore this message.',
      html: `<div style="background:#101513;color:#f5f8f6;padding:32px;font:16px/1.6 Arial,sans-serif;max-width:520px;margin:auto">
        <strong style="color:#a9f6cf">Tilzo Labs</strong>
        <h1 style="font-size:26px">Verify your email</h1>
        <p>Open this link in the browser where you signed up to finish creating your account and sign in.</p>
        <a href="${link}" style="display:inline-block;background:#a9f6cf;color:#082c20;padding:12px 22px;border-radius:24px;text-decoration:none;font-weight:bold">Verify email and sign in &rarr;</a>
        <p>This link expires in 30 minutes and works once. If you didn’t request this account, ignore this email.</p>
        <p style="font-size:13px;overflow-wrap:anywhere">If the button doesn’t work, copy this link into your browser.<br><a style="color:#a9f6cf" href="${link}">${link}</a></p>
      </div>`,
    }),
  });
  if (!response.ok || !(await response.json()).id) throw new Error('Delivery failed');
}
module.exports = { configured, send };
