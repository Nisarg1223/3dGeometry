// Intercept only the outbound email request, keeping signing, routing and SQL real.
module.exports = function inbox(t) {
  Object.assign(process.env, {
    RESEND_API_KEY: 'fixture',
    EMAIL_FROM: 'Tilzo <verify@example.org>',
    APP_URL: 'http://localhost:5173',
  });
  const http = global.fetch;
  const messages = [];
  t.mock.method(global, 'fetch', async (url, opts) => {
    if (String(url) !== 'https://api.resend.com/emails') return http(url, opts);
    if (messages.rejection) return Response.json(messages.rejection, { status: 403 });
    if (messages.offline) return Response.json({ error: 'Unavailable' }, { status: 503 });
    const message = JSON.parse(opts.body);
    messages.push({ ...message, ticket: message.html.match(/#verify=([a-zA-Z0-9_-]{43})/)[1] });
    return Response.json({ id: 'mock' });
  });
  return messages;
};
