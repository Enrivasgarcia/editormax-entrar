// La página de entrada vive en entrar.saasacademyai.com desde el 27/12/2026. Quien llega aquí (un correo de antes, una pestaña guardada) sigue
// allí con lo mismo que traía: la autorización de la dirección y lo que va detrás de «#», que no pasa por ningún servidor.
(() => {
  const resto = location.pathname.replace(/^\/editormax-entrar/, "").replace(/index\.html$/, "") || "/";
  const destino = new URL("https://entrar.saasacademyai.com" + (/^\/(oauth\/consent\/?)?$/.test(resto) ? resto : "/"));
  destino.search = location.search;
  destino.hash = location.hash;
  location.replace(destino.href);
})();
