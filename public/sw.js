/* Só guarda a tela de "sem conexão" e o joguinho dela. Pedidos, painel e preços sempre vêm da rede. */
const CACHE = "tapefoods-v4";
const OFFLINE = "/offline.html";
const ARQUIVOS = [OFFLINE, "/offline/jogo.mjs", "/offline/regras.mjs"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const { pathname, origin } = new URL(e.request.url);
  const doJogo = origin === location.origin && ARQUIVOS.includes(pathname);
  if (e.request.mode !== "navigate" && !doJogo) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(doJogo ? pathname : OFFLINE)));
});
