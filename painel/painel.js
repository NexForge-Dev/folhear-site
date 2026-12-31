// Tudo aqui é só desenho: quem confere o código e decide o que cada entrada vê é o servidor.
// Nome e e-mail são escritos por estranhos: entram sempre como texto (textContent), nunca como HTML.
"use strict";
// Navegador sem armazenamento: a entrada e o tema valem enquanto a página estiver aberta.
const ler = (onde, chave) => { try { return window[onde].getItem(chave); } catch { return null; } };
const guardar = (onde, chave, v) => { try { v ? window[onde].setItem(chave, v) : window[onde].removeItem(chave); } catch { /* segue sem guardar */ } };

// ---------- o que foi digitado ----------
// Limpo aqui e de novo no servidor, que faz as mesmas contas (_comum/codigo.ts). Casos de teste: teste/entrada-casos.json.
const limpar = { codigo: (t) => t.replace(/[^0-9]/g, ""), palavra: (t) => t.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "") };
const falta = { codigo: (t) => t.length === 6 ? "" : "O código tem 6 números.", palavra: (t) => t.length < 8 ? "A palavra-passe tem 8 letras ou mais." : t.length > 64 ? `A palavra-passe tem no máximo 64 letras. Você digitou ${t.length}.` : "" };

// ---------- tema ----------
// Este arquivo é lido antes do corpo da página, para o tema errado não piscar.
const tema = { CHAVE: "folhear-painel-tema", noite: matchMedia("(prefers-color-scheme:dark)"), escolha: null,
  escuro: () => tema.escolha ? tema.escolha === "escuro" : tema.noite.matches,
  pintar() { const escuro = tema.escuro(), b = document.getElementById("tema"); if (b) { b.title = escuro ? "Mudar para o tema claro" : "Mudar para o tema escuro"; b.setAttribute("aria-label", b.title); } document.documentElement.dataset.tema = escuro ? "escuro" : "claro"; document.querySelector("meta[name=theme-color]").content = escuro ? "#182438" : "#f7fafe"; },
  ler() { const t = ler("localStorage", tema.CHAVE); tema.escolha = t === "claro" || t === "escuro" ? t : null; tema.pintar(); } };
tema.ler(); tema.noite.addEventListener("change", tema.pintar);

addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id), SESSAO = "folhear-painel", NAVEGADOR = "folhear-painel-navegador", HORA = 3600000;
  const local = ["localhost", "127.0.0.1"].includes(location.hostname), demonstracao = local && location.hash.startsWith("#demo");
  if (top !== self) { document.body.replaceChildren(); return; } // dentro da página de outro, não abre

  // ---------- peças ----------
  const el = (nome, atributos = {}, ...filhos) => {
    const e = document.createElement(nome);
    for (const [k, v] of Object.entries(atributos)) if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
    e.append(...filhos.flat().filter((f) => f != null && f !== false)); return e;
  };
  const svg = (nome, atributos = {}, texto) => { const e = document.createElementNS("http://www.w3.org/2000/svg", nome); for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v); if (texto != null) e.textContent = texto; return e; };
  const inteiro = (n) => n.toLocaleString("pt-BR");
  const quantos = (n, um, varios) => `${inteiro(n)} ${n === 1 ? um : varios}`;
  const parte = (n, total) => total ? `${inteiro(n)} de ${inteiro(total)} (${Math.round(n / total * 100)}%)` : "0";
  const FUSO = "America/Sao_Paulo", dataHora = (ms) => new Date(ms).toLocaleString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const dia = (iso) => iso ? iso.split("-").reverse().join("/") : "";
  const mesDe = (m, forma = "long") => new Date(m + "-15T12:00:00Z").toLocaleString("pt-BR", { month: forma, timeZone: "UTC" }).replace(".", "");
  const mesAno = (m) => `${mesDe(m)} de ${m.slice(0, 4)}`, maiuscula = (t) => t[0].toUpperCase() + t.slice(1);
  const anterior = (m) => { const [a, n] = m.split("-").map(Number); return n === 1 ? `${a - 1}-12` : `${a}-${String(n - 1).padStart(2, "0")}`; };

  // ---------- conversa com o servidor ----------
  let demo = null, sessao = null, fim = Infinity, parada = 0, relogio, volta = 0;
  class Falha extends Error { constructor(erro, mensagem, espera = 0) { super(mensagem); this.erro = erro; this.espera = espera; } }
  async function pedir(acao, dados = {}) {
    const corpo = { acao, sessao, navegador: ler("localStorage", NAVEGADOR), ...dados }; let j;
    if (demonstracao) j = await demo.responder(corpo, location.hash);
    else {
      let r;
      try { r = await fetch(`${window.FOLHEAR.url}/functions/v1/painel`, { method: "POST", headers: { apikey: window.FOLHEAR.chave, "content-type": "application/json" }, body: JSON.stringify(corpo), cache: "no-store" }); }
      catch { throw new Falha("rede", "Sem conexão com o servidor. Tente de novo."); }
      j = await r.json().catch(() => ({}));
      if (!r.ok && !j.erro) j = { erro: "servidor", mensagem: "O servidor não respondeu. Tente de novo em alguns minutos." };
    }
    if (j.erro) throw new Falha(j.erro, j.mensagem, j.espera);
    parada = Date.now() + HORA; return j;
  }
  const dizer = (t = "") => { $("recado").textContent = t; };

  function fechar(aviso) {
    sessao = null; volta++; guardar("sessionStorage", SESSAO); clearInterval(relogio); fim = Infinity;
    $("dados").replaceChildren(); $("dados").hidden = $("comandos").hidden = true; $("entrar").hidden = false; passar("codigo"); dizer(aviso);
  }
  const falhou = (e) => { if (e.erro === "sessao" || e.erro === "sem_palavra") fechar(e.message); else if (e instanceof Falha) dizer(e.message); else { console.error(e); dizer("Algo deu errado nesta página. Tente atualizar."); } };
  const venceu = () => { if (sessao && Date.now() > Math.min(fim, parada)) { pedir("sair").catch(() => {}); fechar("A entrada venceu. Digite o código de novo."); } };

  // ---------- gráfico de colunas ----------
  /** itens: [{rotulo, curto, valor, texto}]. O maior e o último levam o número; os outros aparecem ao passar o dedo ou as setas, e na tabela. */
  function colunas(itens, resumo) {
    const ALTO = 190, BAIXO = 26, CIMA = 22, desenho = svg("svg", { height: ALTO, role: "img", tabindex: 0, "aria-label": `${resumo} Use as setas para ver cada um.` }), dica = el("div", { class: "dica", hidden: true });
    const caixa = el("div", { class: "grafico" }, desenho, dica), maior = Math.max(...itens.map((i) => i.valor), 1), passo = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 1e4, 2e4, 5e4, 1e5].find((p) => maior / p <= 4) ?? maior, teto = Math.ceil(maior / passo) * passo;
    const y = (v) => ALTO - BAIXO - v / teto * (ALTO - BAIXO - CIMA); let faixas = [], aceso = -1;
    const acender = (i) => {
      faixas[aceso]?.barra?.classList.remove("acesa"); aceso = i; dica.hidden = i < 0; if (i < 0) return;
      const f = faixas[i]; f.barra?.classList.add("acesa"); dica.replaceChildren(el("b", {}, itens[i].texto), itens[i].rotulo);
      dica.style.left = Math.max(0, Math.min(caixa.clientWidth - dica.offsetWidth, f.meio - dica.offsetWidth / 2)) + "px"; dica.style.top = Math.max(-8, y(itens[i].valor) - dica.offsetHeight - 8) + "px";
    };
    const desenhar = () => {
      const largo = caixa.clientWidth; if (!largo) return;
      const esq = 14 + String(inteiro(teto)).length * 8, banda = (largo - esq) / itens.length, grosso = Math.max(2, Math.min(24, banda - 2)), pular = Math.ceil(44 / banda), pico = itens.findIndex((i) => i.valor === maior);
      desenho.setAttribute("viewBox", `0 0 ${largo} ${ALTO}`); desenho.replaceChildren(); acender(-1);
      for (let v = 0; v <= teto; v += passo) desenho.append(svg("line", { class: v ? "risco" : "chao", x1: esq, x2: largo, y1: y(v), y2: y(v) }), svg("text", { x: esq - 8, y: y(v) + 4, "text-anchor": "end" }, inteiro(v)));
      faixas = itens.map((item, i) => {
        const x = esq + banda * i, meio = x + banda / 2, a = meio - grosso / 2, b = meio + grosso / 2, h = y(item.valor), r = Math.min(4, grosso / 2, ALTO - BAIXO - h); let barra = null;
        if (item.valor) { barra = svg("path", { class: "coluna", d: `M${a} ${y(0)}V${h + r}Q${a} ${h} ${a + r} ${h}H${b - r}Q${b} ${h} ${b} ${h + r}V${y(0)}Z` }); desenho.append(barra); }
        // Conta de trás para a frente: o último dia ou mês sempre tem nome.
        if ((itens.length - 1 - i) % pular === 0) desenho.append(svg("text", { x: Math.min(meio, largo - 14), y: ALTO - 8, "text-anchor": "middle" }, item.curto));
        if (item.valor && (i === pico || i === itens.length - 1 && itens.length - 1 - pico > 1)) desenho.append(svg("text", { class: "forte", x: Math.min(meio, largo - 8), y: h - 6, "text-anchor": "middle" }, inteiro(item.valor)));
        return { meio, barra };
      });
    };
    desenho.addEventListener("pointermove", (e) => { const q = desenho.getBoundingClientRect(), i = faixas.findIndex((f, n) => e.clientX - q.left < (f.meio + (faixas[n + 1]?.meio ?? Infinity)) / 2); if (i !== aceso) acender(i); });
    desenho.addEventListener("pointerleave", () => acender(-1)); desenho.addEventListener("blur", () => acender(-1));
    desenho.addEventListener("keydown", (e) => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); acender(Math.max(0, Math.min(itens.length - 1, aceso < 0 ? itens.length - 1 : aceso + s))); } else if (e.key === "Escape") acender(-1); });
    new ResizeObserver(desenhar).observe(caixa); return caixa;
  }
  const tabela = (titulo, cabeca, linhas) => el("details", {}, el("summary", {}, titulo), el("div", { class: "rolar", tabindex: 0 }, el("table", {}, el("thead", {}, el("tr", {}, cabeca.map((c, i) => el("th", { scope: "col", class: i ? "dir" : "" }, c)))), el("tbody", {}, linhas.map((l) => el("tr", {}, l.map((c, i) => el("td", { class: i ? "dir" : "" }, c))))))));

  // ---------- partes da página ----------
  const secao = (titulo, nota, ...filhos) => el("section", {}, el("h2", {}, titulo), nota && el("p", { class: "suave" }, nota), filhos);
  const numero = (rotulo, valor, notas, classe = "") => el("div", { class: "cartao numero " + classe }, el("span", { class: "rotulo" }, rotulo), el("span", { class: "valor" }, valor), [notas].flat().filter(Boolean).map((n) => el("p", { class: "nota" }, n)));
  /** "3 a mais que em novembro (5)". */
  const comparar = (n, antes, quando) => n === antes ? `Igual a ${quando}` : `${inteiro(Math.abs(n - antes))} a ${n > antes ? "mais" : "menos"} que em ${quando} (${inteiro(antes)})`;
  /** Barras deitadas, uma cor só. itens: [{nome, valor, texto, nota}] */
  const barras = (itens, total = Math.max(...itens.map((i) => i.valor), 1)) => el("ul", { class: "barras" }, itens.map((i) => { const b = el("i", { class: i.valor ? "" : "zero" }); b.style.width = `${i.valor / total * 70}%`; return el("li", {}, i.nome, el("div", { class: "linha" }, b, el("b", {}, i.texto)), i.nota && el("p", { class: "nota" }, i.nota)); }));

  const PLANOS = [["pro", "Pro", "c1"], ["teste", "Testando o Pro", "c2"], ["cortesia", "Contas grátis (Pro sem pagar)", "c3"], ["gratis", "Free", "c4"]], NOME_PLANO = { pro: "Pro", teste: "Testando o Pro", cortesia: "Conta grátis", gratis: "Free" };
  const AJUSTES = { teste_dias: "Dias de teste do Pro", teste_espera_horas: "Horas até poder começar o teste", emails_ligados: "E-mails ligados", emails_fim_dias: "Dias antes do fim do teste para avisar por e-mail", emails_por_dia: "Máximo de e-mails por dia", emails_saudade_dias: "Dias sem usar até o e-mail de saudade", emails_dicas_por_dia: "Máximo de dicas e ofertas por dia", pro_a_venda: "Pro à venda nos e-mails" };

  function mostrar(d) {
    const antes = mesDe(anterior(d.mes)), primeiro = d.mes === d.meses.at(-1), n = d.neste, a = d.antes, u = d.uso;
    const comp = (campo) => primeiro ? "Primeiro mês, ainda sem comparação" : comparar(n[campo], a[campo], antes);
    const hora = new Date(d.agora), ate = `dia ${hora.toLocaleString("pt-BR", { timeZone: FUSO, day: "numeric" })}`;
    const partes = [];
    if (!d.total_contas) partes.push(el("p", { class: "recado" }, "Ainda não há contas. Os números começam a aparecer aqui quando a primeira pessoa criar e confirmar a conta."));

    partes.push(secao(`Resumo de ${mesAno(d.mes)}`, primeiro ? null : d.andamento ? `O mês ainda não acabou. Para ser justa, a comparação é com ${antes} só até o mesmo ponto do mês, ${ate}.` : `Mês completo, comparado com ${antes}.`,
      el("div", { class: "grade dois" }, numero("Contas novas", inteiro(n.contas), comp("contas")), numero("Contas ao todo", inteiro(d.total_contas), "Todas as que confirmaram o e-mail, até hoje"))));

    const total = PLANOS.reduce((s, [k]) => s + d.planos[k], 0), quando = d.andamento ? "agora" : `no fim de ${mesDe(d.mes)}`;
    const fatias = el("div", { class: "fatias", "aria-hidden": "true" }, PLANOS.filter(([k]) => d.planos[k]).map(([k, , c]) => { const i = el("i", { class: c }); i.style.flex = `${d.planos[k]} 0 0`; return i; }));
    partes.push(secao("Em que plano as pessoas estão", `Como está ${quando}, comparado com o fim de ${antes}.`, el("div", { class: "cartao" }, total ? fatias : null,
      total ? el("ul", { class: "planos" }, PLANOS.map(([k, nome, c]) => el("li", {}, el("span", { class: `cor ${c}` }), nome, el("b", {}, inteiro(d.planos[k])), el("span", { class: "nota" }, `${parte(d.planos[k], total)}. ${primeiro ? "" : d.planos[k] === d.planos_antes[k] ? `Igual ao fim de ${antes}.` : `Eram ${inteiro(d.planos_antes[k])} no fim de ${antes}.`}`)))) : el("p", { class: "vazio" }, `Nenhuma conta ${d.andamento ? "por enquanto" : "naquele mês"}.`))));

    const pico = u.dias.reduce((m, x) => x.pessoas > m.pessoas ? x : m, u.dias[0]), pessoas = (x) => quantos(x, "pessoa", "pessoas");
    partes.push(secao("Quem usou o app", "Só conta quem entrou na conta e estava com internet. Quem lê sem conta não aparece aqui.",
      el("div", { class: `grade ${d.andamento ? "tres" : ""}` }, d.andamento && numero("Hoje", inteiro(u.hoje), [`Ontem: ${inteiro(u.ontem)}`, "O dia ainda não acabou"]), d.andamento && numero("Últimos 7 dias", inteiro(u.semana), u.semana === u.semana_antes ? "Igual aos 7 dias anteriores" : `${inteiro(Math.abs(u.semana - u.semana_antes))} a ${u.semana > u.semana_antes ? "mais" : "menos"} que nos 7 dias anteriores (${inteiro(u.semana_antes)})`),
        numero(d.andamento ? "Neste mês" : maiuscula(mesDe(d.mes)), inteiro(n.pessoas), [comp("pessoas"), "Cada pessoa conta uma vez"])),
      el("div", { class: "cartao" }, el("h3", {}, `Pessoas por dia em ${mesDe(d.mes)}`), pico.pessoas ? [colunas(u.dias.map((x) => ({ valor: x.pessoas, curto: String(+x.dia.slice(8)), rotulo: dia(x.dia), texto: pessoas(x.pessoas) })), `Pessoas por dia em ${mesAno(d.mes)}. O maior foi ${pessoas(pico.pessoas)}, em ${dia(pico.dia)}.`),
        tabela("Ver em tabela", ["Dia", "Pessoas"], u.dias.map((x) => [dia(x.dia), inteiro(x.pessoas)]))] : el("p", { class: "vazio" }, u.desde && u.desde.slice(0, 7) <= d.mes ? "Ninguém abriu o app neste mês." : "Ainda não há uso registrado neste mês."))));

    const passos = (titulo, c) => el("div", { class: "cartao" }, el("h3", {}, titulo), el("br"), c.contas ? barras([{ nome: "Criou a conta", valor: c.contas, texto: inteiro(c.contas) }, { nome: "Começou o teste do Pro", valor: c.teste, texto: parte(c.teste, c.contas) }], c.contas) : el("p", { class: "vazio" }, "Nenhuma conta."));
    partes.push(secao("Quem experimentou o Pro", "O teste só pode começar algum tempo depois de criar a conta. Ficam fora as contas grátis.",
      el("div", { class: "grade dois" }, passos(`Quem criou a conta em ${mesDe(d.mes)}`, d.caminho.neste), passos("Todo mundo, desde o começo", d.caminho.total))));
    partes.push(secao("Vendas", null, el("p", { class: "recado" }, "As vendas ainda não começaram.")));

    partes.push(pessoasDe());
    const VIA = { codigo: "entrou com o código", palavra: "liberou um aparelho novo, com a palavra-passe" };
    partes.push(secao("Quem entrou neste painel", "Se aparecer uma entrada que não foi de vocês, troquem o código e a palavra-passe.", el("div", { class: "cartao" }, el("table", {}, el("tbody", {}, d.entradas.map((e) => el("tr", {}, el("td", {}, `${e.nome} ${VIA[e.via]}`), el("td", { class: "dir" }, dataHora(e.quando)))))), el("br"),
      el("p", { class: "suave" }, `Nos últimos 7 dias: ${quantos(d.erros, "código errado", "códigos errados")}, ${quantos(d.erros_palavra, "palavra-passe errada", "palavras-passe erradas")} e ${quantos(d.bloqueios, "bloqueio", "bloqueios")}.`), d.erros_palavra ? el("p", {}, "Só chega à palavra-passe quem acertou o código. Se quem errou não foi um de vocês, troquem o código.") : null)));
    partes.push(secao("Histórico de ajustes", "O que foi mudado nos ajustes do Folhear, que ficam no Supabase.", el("div", { class: "cartao" }, d.mudancas.length ? el("table", { class: "historico" }, el("tbody", {}, d.mudancas.map((m) => el("tr", {}, el("td", {}, `${AJUSTES[m.o_que] ?? m.o_que}: de ${m.antes} para ${m.depois}`), el("td", { class: "dir" }, dataHora(m.quando)))))) : el("p", { class: "vazio" }, "Nada mudou ainda."))));
    $("dados").replaceChildren(...partes);
  }

  // ---------- uma pessoa ----------
  const EMAIL = { boas_vindas: "Boas-vindas", teste_liberado: "Teste do Pro liberado", fim_teste: "Teste do Pro acabando", teste_acabou: "Teste do Pro acabou", saudade: "Um mês sem usar o app" }, DICAS = ["teste_liberado", "teste_acabou", "saudade"], IDIOMA = { pt: "português", en: "inglês", es: "espanhol" };
  const em = (ms) => new Date(ms).toLocaleString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  /** Em que ponto a pessoa está, do cadastro ao Pro. */
  function etapa(p) {
    if (p.plano === "pro") return ["Pro", `Vai até ${em(p.ate)}.`];
    if (p.plano === "cortesia") return ["Conta grátis", "Tem o Pro sem pagar."];
    if (p.plano === "teste") return [`Testando o Pro: dia ${Math.min(p.teste_dia, p.teste_dias)} de ${p.teste_dias}`, `O teste acaba em ${em(p.ate)}.`];
    if (p.teste_fim) return ["Free: o teste do Pro acabou", `Acabou em ${em(p.teste_fim)}.`];
    if (p.teste_desde > p.agora) return ["Free: esperando a oferta do teste", `O app oferece o teste a partir de ${em(p.teste_desde)}.`];
    if (p.teste_desde) return ["Free: já pode testar o Pro", `Ainda não começou. O app oferece desde ${em(p.teste_desde)}.`];
    return ["Free", "Não há teste do Pro para oferecer a esta conta."];
  }
  function situacao(e) {
    const q = em(e.quando);
    if (e.situacao === "enviado") return `Enviado em ${q}`;
    if (e.situacao === "fila") return e.tentativas ? `Pendente. Não saiu em ${q}; vai tentar de novo` : "Pendente, na fila";
    if (e.situacao === "enviando") return "Saindo agora";
    return e.situacao === "falhou" ? `Falhou em ${q}. Não vai tentar de novo` : `Sem confirmação em ${q}: pode ter saído ou não`;
  }
  function ficha(p) {
    const [titulo, nota] = etapa(p), saiu = p.emails.filter((e) => e.situacao === "enviado").length, falta = p.emails.length - saiu, linha = (nome, texto, classe = "") => el("li", { class: classe }, el("b", {}, nome), el("span", {}, texto));
    const codigos = [p.codigo_confirmar && linha("Último código para confirmar a conta", `Pedido em ${em(p.codigo_confirmar)}`), p.codigo_outro && linha("Último código para trocar a senha ou apagar a conta", `Pedido em ${em(p.codigo_outro)}`)].filter(Boolean);
    return [el("h3", {}, titulo), el("p", {}, nota), p.sem_usar >= 30 ? el("p", {}, `Não usa o app há ${quantos(p.sem_usar, "dia", "dias")}.`) : null,
      el("p", {}, p.dicas ? `Aceitou receber dicas e ofertas em ${em(p.dicas_em)}.` : p.dicas_em ? `Não quer dicas e ofertas desde ${em(p.dicas_em)}.` : "Não marcou que quer dicas e ofertas.", ` E-mails em ${IDIOMA[p.idioma]}.`),
      el("h4", {}, saiu ? quantos(saiu, "e-mail enviado", "e-mails enviados") : "Nenhum e-mail enviado", falta ? `, ${inteiro(falta)} ${falta === 1 ? "pendente ou com falha" : "pendentes ou com falha"}` : ""),
      p.emails.length ? el("ul", { class: "enviados" }, p.emails.map((e) => linha(EMAIL[e.tipo] ?? e.tipo, situacao(e) + (DICAS.includes(e.tipo) ? " (dicas e ofertas)" : ""), e.situacao === "falhou" ? "falhou" : ""))) : null,
      codigos.length ? [el("h4", {}, "Códigos"), el("ul", { class: "enviados" }, codigos)] : null,
      el("p", { class: "suave nota" }, "“Enviado” quer dizer que saiu da nossa caixa. Não dá para saber se chegou ou se a pessoa leu. Dos códigos, só o último pedido de cada tipo fica anotado, e eles não entram na conta.")];
  }

  // ---------- pessoas ----------
  let filtro = { busca: "", plano: "", pagina: 1 };
  function pessoasDe() {
    const lista = el("div", { "aria-live": "polite" }); let vez = 0;
    const plano = el("select", { onchange: () => { filtro.plano = plano.value; filtro.pagina = 1; buscar(); } }, el("option", { value: "" }, "Todos"), PLANOS.map(([k]) => el("option", { value: k }, NOME_PLANO[k]))); plano.value = filtro.plano;
    const busca = el("input", { type: "search", maxlength: 100, autocomplete: "off", placeholder: "Parte do nome ou do e-mail" }); busca.value = filtro.busca;
    const forma = el("form", { class: "busca", onsubmit: (e) => { e.preventDefault(); filtro.busca = busca.value.trim(); filtro.pagina = 1; buscar(); } }, el("label", {}, "Buscar", busca));
    let digitando; busca.addEventListener("input", () => { clearTimeout(digitando); digitando = setTimeout(() => { if (busca.isConnected && busca.value.trim() !== filtro.busca) forma.requestSubmit(); }, 500); });

    /** Tocar no e-mail abre a ficha logo abaixo; tocar de novo fecha. */
    async function abrirFicha(botao, id) {
      const linha = botao.closest("tr"), minha = volta;
      if (botao.getAttribute("aria-expanded") === "true") { linha.nextElementSibling.remove(); botao.setAttribute("aria-expanded", "false"); return; }
      const dentro = el("div", { class: "ficha", role: "status" }, el("p", { class: "suave" }, "Abrindo…")); linha.after(el("tr", { class: "linha-ficha" }, el("td", { colspan: 5 }, dentro))); botao.setAttribute("aria-expanded", "true");
      try { const p = await pedir("pessoa", { pessoa: id }); if (minha === volta) dentro.replaceChildren(...ficha(p).flat().filter(Boolean)); }
      catch (e) { if (minha !== volta) return; if (e.erro === "sessao") falhou(e); else dentro.replaceChildren(el("p", {}, e instanceof Falha ? e.message : "Algo deu errado. Feche e abra de novo.")); }
    }
    async function buscar() {
      const v = ++vez, minha = volta; lista.setAttribute("aria-busy", "true");
      try {
        const r = await pedir("pessoas", filtro); if (v !== vez || minha !== volta) return;
        const paginas = Math.max(1, Math.ceil(r.total / r.por_pagina)), COLUNAS = ["Pessoa", "Conta desde", "Plano", "Até", "Última vez no app"];
        const cel = (nome, ...f) => el("td", { "data-nome": nome }, ...f);
        lista.replaceChildren(el("p", { class: "suave" }, `${quantos(r.total, "pessoa", "pessoas")}. Toque num e-mail para ver em que ponto a pessoa está e o que enviamos para ela.`),
          r.pessoas.length ? el("table", { class: "pessoas" }, el("thead", {}, el("tr", {}, COLUNAS.map((c) => el("th", { scope: "col" }, c)))), el("tbody", {}, r.pessoas.map((p) => el("tr", {},
            cel(COLUNAS[0], el("button", { type: "button", class: "abrir", "aria-expanded": "false", onclick: (e) => abrirFicha(e.currentTarget, p.id) }, p.email), el("br"), el("span", { class: "suave" }, p.nome || "Sem nome")), cel(COLUNAS[1], dia(p.desde)),
            cel(COLUNAS[2], el("span", { class: "etiqueta" }, el("span", { class: `cor ${PLANOS.find(([k]) => k === p.plano)[2]}` }), NOME_PLANO[p.plano])), cel(COLUNAS[3], !p.ate ? "Sem prazo" : p.ate > "2090" ? "Sempre" : dia(p.ate)),
            cel(COLUNAS[4], p.ultimo ? dia(p.ultimo) : "Sem registro"))))) : el("p", { class: "vazio" }, filtro.busca || filtro.plano ? "Ninguém com esse filtro." : "Ainda não há contas."),
          paginas > 1 && el("div", { class: "paginas" }, el("button", { type: "button", class: "contorno", disabled: r.pagina <= 1, onclick: () => { filtro.pagina--; buscar(); } }, "Anteriores"), `Página ${r.pagina} de ${paginas}`, el("button", { type: "button", class: "contorno", disabled: r.pagina >= paginas, onclick: () => { filtro.pagina++; buscar(); } }, "Próximas")) || "");
      } catch (e) { if (v === vez && minha === volta) falhou(e); } finally { lista.removeAttribute("aria-busy"); }
    }
    buscar();
    return secao("Pessoas", null, el("div", { class: "cartao" }, el("div", { class: "ferramentas" }, forma, el("label", {}, "Plano", plano)), lista));
  }

  // ---------- entrar e sair ----------
  async function abrir(mes) {
    const minha = volta; $("dados").setAttribute("aria-busy", "true"); dizer();
    try {
      const d = await pedir("resumo", { mes }); if (minha !== volta) return;
      fim = Date.now() + d.fim - d.agora; clearInterval(relogio); relogio = setInterval(venceu, 30000);
      $("mes").replaceChildren(...d.meses.map((m) => el("option", { value: m }, maiuscula(mesAno(m))))); $("mes").value = d.mes;
      $("entrar").hidden = true; $("comandos").hidden = $("dados").hidden = false; mostrar(d);
    } catch (e) { if (minha === volta) { if ($("dados").hidden) $("entrar").hidden = false; if (e.erro === "palavra") passar("palavra"); else falhou(e); } } finally { $("dados").removeAttribute("aria-busy"); }
  }
  // Primeiro o código. A palavra-passe só aparece num aparelho que o servidor não conhece, e depois do código certo.
  let passo = "codigo";
  function passar(p) {
    const campo = $("codigo"), palavra = p === "palavra"; passo = p; campo.value = ""; esconder(campo);
    $("rotulo").textContent = palavra ? "Palavra-passe" : "Código"; campo.inputMode = palavra ? "text" : "numeric"; campo.autocomplete = palavra ? "off" : "current-password"; $("explica").hidden = $("outro").hidden = !palavra; campo.focus();
  }
  $("outro").addEventListener("click", () => { pedir("sair").catch(() => {}); fechar(); });
  $("entrar").addEventListener("submit", async (e) => {
    e.preventDefault(); const b = $("entrar").querySelector(".cheio"), campo = $("codigo"), digitado = limpar[passo](campo.value), erro = falta[passo](digitado); if (erro) { dizer(erro); campo.select(); return; }
    b.disabled = true; dizer();
    try {
      if (passo === "palavra") guardar("localStorage", NAVEGADOR, (await pedir("palavra", { palavra: digitado })).navegador);
      else { sessao = (await pedir("entrar", { codigo: digitado, sessao: undefined })).sessao; guardar("sessionStorage", SESSAO, sessao); filtro = { busca: "", plano: "", pagina: 1 }; }
      campo.value = ""; esconder(campo); await abrir();
    } catch (x) { falhou(x); campo.select(); } finally { b.disabled = false; }
  });
  $("sair").addEventListener("click", () => { pedir("sair").catch(() => {}); fechar(); });
  $("atualizar").addEventListener("click", () => abrir($("mes").value));
  $("mes").addEventListener("change", () => abrir($("mes").value));
  const esconder = (campo, ver = false) => { campo.type = ver ? "text" : "password"; const b = campo.parentElement.querySelector(".mostrar"); b.textContent = ver ? "Esconder" : "Mostrar"; b.setAttribute("aria-pressed", ver); };
  document.addEventListener("click", (e) => { const b = e.target.closest(".mostrar"); if (b) { const c = b.parentElement.querySelector("input"); esconder(c, c.type === "password"); c.focus(); } });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) venceu(); });

  tema.pintar(); $("tema").addEventListener("click", () => { tema.escolha = tema.escuro() ? "claro" : "escuro"; guardar("localStorage", tema.CHAVE, tema.escolha); tema.pintar(); });
  addEventListener("storage", (e) => { if (e.key === tema.CHAVE) tema.ler(); }); // mudou em outra aba
  addEventListener("hashchange", () => location.reload());

  (async () => {
    if (demonstracao) { demo = await import("./demo.js"); $("demo").hidden = false; }
    sessao = ler("sessionStorage", SESSAO);
    if (sessao) await abrir(); else { $("entrar").hidden = false; $("codigo").focus(); }
  })();
});
