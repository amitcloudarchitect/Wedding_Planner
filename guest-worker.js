// Only handle navigations within this invitation. Never store wedding records.
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate' || !event.request.url.startsWith(self.registration.scope)) return
  event.respondWith(fetch(event.request).catch(() => new Response(
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Mallik Shaadi</title><h2>You are offline</h2><p>Connect to the internet to see the latest wedding schedule.</p><a href="./">Try again</a>',
    { headers: { 'Content-Type':'text/html; charset=utf-8' } }
  )))
})
