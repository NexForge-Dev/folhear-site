// Index of the Privacy and Terms pages: open on wide screens, collapsed on phones, and marks the section being read.
// Without this file the index still works, it just starts collapsed.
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
    // At the end of the page the last sections never reach the top: the one the person chose wins.
    if (fim && alvo > i) i = alvo;
    const novo = links[Math.max(i, 0)];
    if (novo === marcado) return;
    marcado?.removeAttribute("aria-current"); novo.setAttribute("aria-current", "true"); marcado = novo;
  };
  const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(marcar); } };
  addEventListener("scroll", pedir, { passive: true }); addEventListener("hashchange", pedir); marcar();
})();
