// Turns off the tips and offers with the key in the address, without signing in. The e-mail apps lead here when they open the address of their "unsubscribe" button. Nothing is kept in the browser.
const TEXTS = {
  pt: { lang: "pt-BR", title: "Parar as dicas e ofertas", text: "Não vamos mais mandar dicas e ofertas do Folhear por e-mail. Os códigos e os avisos da sua conta continuam.", button: "Não quero mais receber", done: "Pronto. Se mudar de ideia, é só marcar de novo no app, em Ajustes > Sua conta.", broken: "Este endereço está incompleto. Toque de novo no botão do seu e-mail.", failed: "Não deu certo. Tente de novo em alguns minutos." },
  en: { lang: "en", title: "Stop tips and offers", text: "We won't send you tips and offers from Folhear by e-mail anymore. Codes and notices about your account continue.", button: "Stop these e-mails", done: "Done. If you change your mind, tick it again in the app, in Settings > Your account.", broken: "This address is incomplete. Tap the button in your e-mail again.", failed: "It didn't work. Try again in a few minutes." },
  es: { lang: "es", title: "Dejar de recibir consejos y ofertas", text: "No te enviaremos más consejos ni ofertas de Folhear por correo. Los códigos y los avisos de tu cuenta continúan.", button: "No quiero recibir más", done: "Listo. Si cambias de idea, márcalo de nuevo en la app, en Ajustes > Tu cuenta.", broken: "Esta dirección está incompleta. Toca de nuevo el botón de tu correo.", failed: "No funcionó. Inténtalo de nuevo en unos minutos." },
};
const $ = (i) => document.getElementById(i), key = location.hash.slice(1), t = TEXTS[navigator.language.slice(0, 2)] ?? TEXTS.pt, button = $("stop").querySelector("button");
const say = (text, wrong) => { $("recado").textContent = text; $("recado").className = wrong ? "erro" : ""; };
document.documentElement.lang = t.lang; document.title = `${t.title} · Folhear`; $("title").textContent = t.title; $("text").textContent = t.text; button.textContent = t.button;
if (!/^[0-9a-f-]{36}$/.test(key)) { $("stop").hidden = true; say(t.broken, true); }
// The address of another e-mail opened in this same tab changes only what comes after the "#", and the key is read when the page loads.
addEventListener("hashchange", () => location.reload());
$("stop").addEventListener("submit", async (e) => {
  e.preventDefault(); button.disabled = true; say("");
  const ok = await fetch(`${window.FOLHEAR.url}/functions/v1/emails-stop`, { method: "POST", headers: { apikey: window.FOLHEAR.chave, "content-type": "application/json" }, body: JSON.stringify({ key }) }).then((r) => r.ok, () => false);
  button.disabled = false; if (ok) { $("stop").hidden = true; say(t.done); } else say(t.failed, true);
});
