// DE QUIÉN HABLA LA PÁGINA (02/12). Esta entrada es la de todo el proyecto: por ella entran los compradores de EditorMax OS y, por otro conector
// («Cerebro Skool SAA»), los miembros del Skool de la academia. Enrique, 02/12: «Skool members who reach EditorMax through the "Cerebro Skool SAA"
// connector […] must not see "EditorMax OS" wording on the sign-in page and email meant for them. […] Buyers must notice nothing».
//
// La página llega solo con el identificador de la autorización. Para qué conector es lo dice el servidor (GET …/editormax-mcp/conexion), y con eso
// se eligen las palabras y la marca. Lo escrito en index.html es lo de EditorMax, tal como estaba: aquí solo se cambia cuando el servidor dice que
// la autorización es del conector del Skool.
//   · Va en la cabecera, antes de que se pinte nada: mientras no se sabe, la marca no se ve (el resto de la página espera con su «Un momento…»).
//     Sin una autorización de por medio no hay nada que preguntar y la página sale como siempre, sin esperar a nada.
//   · Ante la duda, EditorMax: sin respuesta en ESPERA ms, con un fallo o con cualquier otra contestación, la página es la de siempre.
//   · Solo elige palabras. Qué se autoriza, con qué cuenta y adónde se vuelve lo sigue decidiendo app.js con Auth, igual para los dos.
(() => {
  const CFG = window.EM_CONFIG ?? {};
  const AQUI = document.currentScript?.src ?? location.href;
  const raiz = document.documentElement;
  const ID_VALIDO = /^[A-Za-z0-9_-]{8,128}$/;
  // lo que vive una autorización en Supabase (como en app.js)
  const TTL = 10 * 60_000;
  const ESPERA = 2500;
  const CLAVE = "editormax:voz", PENDIENTE = "editormax:autorizacion";

  // lo que cambia cuando se entra por el conector del Skool. `textos`: cada clave es un `data-voz` de index.html
  const VOCES = {
    skool: {
      conector: "Cerebro Skool SAA",
      marca: "SaaS Academy AI",
      logo: "logo-saa.svg",
      icono: "icono-saa.svg",
      textos: {
        lema: "Cerebro Skool SAA",
        nombre: "SaaS Academy AI",
        usa: "Usa el email de tu Skool o de tu compra.",
        conecta: "Conecta Cerebro Skool SAA con esta cuenta:",
        vuelve: "Vuelve a Claude y conecta Cerebro Skool SAA.",
        pie: "Aprende a construir y vender apps con IA.",
      },
    },
  };

  const lee = (clave) => { try { return JSON.parse(localStorage.getItem(clave) ?? "{}") ?? {}; } catch { return {}; } };
  const fresca = (x) => typeof x.t === "number" && Date.now() - x.t < TTL && ID_VALIDO.test(x.id ?? "");
  const q = new URLSearchParams(location.search);
  const enLaUrl = q.get("authorization_id");
  // la autorización de esta visita: la de la dirección o, si no trae, la que este navegador tenía a medias (app.js la guarda)
  const pendiente = lee(PENDIENTE);
  const id = enLaUrl && ID_VALIDO.test(enLaUrl) ? enLaUrl : fresca(pendiente) ? pendiente.id : null;
  const recordar = (c) => { if (id) try { localStorage.setItem(CLAVE, JSON.stringify({ id, c, t: Date.now() })); } catch { /* sin almacenamiento: se pregunta otra vez */ } };

  async function preguntar() {
    if (!CFG.conexion) return "editormax";
    const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), ESPERA);
    try {
      const r = await fetch(`${CFG.conexion}?autorizacion=${encodeURIComponent(id)}`, { signal: corte.signal, cache: "no-store" });
      if (!r.ok) return "editormax";
      const c = (await r.json())?.conector === "skool" ? "skool" : "editormax";
      recordar(c);
      return c;
    } catch { return "editormax"; } finally { clearTimeout(reloj); }
  }

  // lo que se sabe sin preguntar: el enlace del correo de la academia lo dice (`c=skool`), y lo ya preguntado para esta autorización se recuerda
  const sabido = () => {
    if (q.get("c") === "skool") { recordar("skool"); return "skool"; }
    if (!id) return "editormax";
    const g = lee(CLAVE);
    return fresca(g) && g.id === id && (g.c === "skool" || g.c === "editormax") ? g.c : null;
  };

  const lista = () => (document.readyState === "loading" ? new Promise((r) => document.addEventListener("DOMContentLoaded", r, { once: true })) : Promise.resolve());
  async function poner(voz) {
    await lista();
    for (const n of document.querySelectorAll("[data-voz]")) { const t = voz.textos[n.dataset.voz]; if (t) n.textContent = t; }
    document.title = TITULO.replace("EditorMax OS", voz.marca);
    if (ICONO) ICONO.href = new URL(voz.icono, AQUI).href;
    // el logo entero de la academia en el sitio de la marca. Se espera a tenerlo (un momento como mucho) para que no llegue después que el resto
    try {
      const logo = Object.assign(new Image(), { className: "marca-logo", alt: voz.marca, width: 199, height: 40 });
      logo.src = new URL(voz.logo, AQUI).href;
      await Promise.race([logo.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
      document.querySelector(".marca")?.replaceChildren(logo);
    } catch { /* sin logo, el nombre va ya en los textos */ }
  }

  const ya = sabido();
  // con las palabras de EditorMax y sin nada que preguntar, aquí no se toca nada
  if (ya === "editormax") { window.EM_VOZ = { conector: "EditorMax", lista: Promise.resolve("editormax") }; return; }
  // Mientras no se sabe, nada de la página dice un nombre: ni la marca (estilo.css, .sin-voz), ni el título de la pestaña, ni su icono
  const TITULO = document.title, ICONO = document.querySelector('link[rel="icon"]'), cabecera = ICONO?.parentNode;
  raiz.classList.add("sin-voz");
  document.title = TITULO.replace(/^EditorMax OS · /, "");
  ICONO?.remove();
  const voz = (window.EM_VOZ = { conector: "EditorMax", lista: null });
  voz.lista = (async () => {
    let c = "editormax";
    try {
      c = ya ?? (await preguntar());
      if (c === "skool") { voz.conector = VOCES.skool.conector; await poner(VOCES.skool); }
    } catch { /* la página sigue con lo que tenga puesto */ }
    if (c !== "skool") document.title = TITULO;
    if (ICONO) cabecera?.append(ICONO);
    raiz.classList.remove("sin-voz");
    return c;
  })();
})();
