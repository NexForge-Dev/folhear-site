// Índice de Privacidade e Termos: aberto na tela larga, recolhido no celular, e marca a seção que está sendo lida.
// Sem este arquivo o índice continua funcionando, só que começa recolhido.
(() => {
  const caixa = document.querySelector(".indice details"), larga = matchMedia("(min-width:940px)");
  const ajustar = () => { caixa.open = larga.matches; };
  ajustar(); larga.addEventListener("change", ajustar);
  const links = [...document.querySelectorAll(".indice a")], secoes = links.map((a) => document.getElementById(a.hash.slice(1)));
  let marcado = null, pedido = false;
  const marcar = () => {
    pedido = false;
    const fim = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const alvo = secoes.findIndex((s) => "#" + s.id === location.hash);
    let i = secoes.findLastIndex((s) => s.getBoundingClientRect().top <= innerHeight * .3);
    // No fim da página as últimas seções não chegam ao alto: vale a que a pessoa escolheu.
    if (fim && alvo > i) i = alvo;
    const novo = links[Math.max(i, 0)];
    if (novo === marcado) return;
    marcado?.removeAttribute("aria-current"); novo.setAttribute("aria-current", "true"); marcado = novo;
  };
  const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(marcar); } };
  addEventListener("scroll", pedir, { passive: true }); addEventListener("hashchange", pedir); marcar();
})();
