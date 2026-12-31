// Prova quem é a pessoa pelo código do e-mail e apaga a conta. Nada fica guardado no navegador.
const $ = (i) => document.getElementById(i), { url, chave } = window.FOLHEAR;
const dizer = (t, erro) => { $("recado").textContent = t; $("recado").className = erro ? "erro" : ""; };
async function pedir(caminho, corpo, sessao) {
  let r;
  try { r = await fetch(url + caminho, { method: "POST", headers: { apikey: chave, "content-type": "application/json", ...(sessao ? { authorization: `Bearer ${sessao}` } : {}) }, body: JSON.stringify(corpo) }); }
  catch { throw new Error("Sem conexão com o servidor. Tente de novo."); }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const c = j.error_code ?? j.codigo ?? j.erro;
  if (r.status === 429) throw new Error("Muitas tentativas. Espere um minuto e tente de novo.");
  if (c === "otp_expired") throw new Error("Código errado ou vencido. Confira ou peça outro.");
  throw Object.assign(new Error(j.mensagem ?? "Não deu certo. Tente de novo em alguns minutos."), { code: c });
}
const enviar = (f, acao) => $(f).addEventListener("submit", async (e) => {
  e.preventDefault(); const b = $(f).querySelector("button"); b.disabled = true; dizer("");
  try { await acao(); } catch (x) { dizer(x.message, true); } finally { b.disabled = false; }
});
let sessao = null;
const email = () => $("email").value.trim().toLowerCase();
enviar("pedir", async () => {
  // This code has an e-mail of its own, different from the one that changes the password. No account is created here, and nobody is told that an address has none.
  try { await pedir("/auth/v1/otp", { email: email(), create_user: false }); } catch (x) { if (x.code !== "otp_disabled") throw x; }
  sessao = null; $("pedir").hidden = true; $("apagar").hidden = false; $("codigo").value = ""; $("codigo").focus();
});
enviar("apagar", async () => {
  // O código vale uma vez: se só o último passo falhar, a segunda tentativa usa a mesma entrada.
  sessao ??= (await pedir("/auth/v1/verify", { type: "email", email: email(), token: $("codigo").value.replace(/\D/g, "") })).access_token;
  await pedir("/functions/v1/conta-apagar", { confirmo: true }, sessao).catch((x) => { if (x.code === "entrar_de_novo") sessao = null; throw x; });
  sessao = null; $("apagar").hidden = true; dizer("Conta apagada. Os livros continuam no seu celular.");
});
$("voltar").addEventListener("click", () => { $("apagar").hidden = true; $("pedir").hidden = false; dizer(""); });
