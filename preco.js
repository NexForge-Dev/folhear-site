// Shows the planned price of Pro in the visitor's currency. The country comes from the device's own time zone:
// nothing is sent, no address is looked up. Without this file the page shows the price in reais.
// Prices: R$ 47.97 converted at the Banco Central closing rate of 30/12/2026. The Play Store decides the real one.
(() => {
  const PRICES = { USD: ["US$", "8,45"], EUR: ["€", "7,96"], GBP: ["£", "6,64"], CAD: ["CA$", "12,16"] };
  const list = (area, names) => names.split(" ").map((n) => `${area}/${n}`);
  const ZONES = {
    BRL: [...list("America", "Sao_Paulo Bahia Fortaleza Recife Belem Maceio Manaus Cuiaba Campo_Grande Porto_Velho Boa_Vista Rio_Branco Porto_Acre Araguaina Santarem Noronha Eirunepe"), ...list("Brazil", "East West Acre DeNoronha")],
    EUR: [...list("Europe", "Lisbon Madrid Paris Berlin Busingen Rome Vatican San_Marino Monaco Andorra Amsterdam Brussels Luxembourg Vienna Dublin Athens Helsinki Mariehamn Tallinn Riga Vilnius Bratislava Ljubljana Zagreb Sofia Malta Podgorica Nicosia"),
      ...list("Atlantic", "Madeira Azores Canary"), ...list("Africa", "Ceuta"), ...list("Asia", "Nicosia Famagusta"), ...list("America", "Cayenne Guadeloupe Martinique Marigot St_Barthelemy Miquelon"), ...list("Indian", "Reunion Mayotte")],
    GBP: list("Europe", "London Belfast Jersey Guernsey Isle_of_Man"),
    CAD: list("America", "Toronto Montreal Vancouver Edmonton Winnipeg Halifax St_Johns Regina Moncton Glace_Bay Goose_Bay Whitehorse Yellowknife Iqaluit Thunder_Bay Nipigon Swift_Current Dawson Dawson_Creek Fort_Nelson Creston Inuvik Cambridge_Bay Rankin_Inlet Resolute Rainy_River Pangnirtung Atikokan Blanc-Sablon"),
  };
  let zone = "";
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { }
  // An unknown clock keeps the price in reais; any other country sees dollars.
  if (!zone.includes("/") || zone.startsWith("Etc/")) return;
  const currency = Object.keys(ZONES).find((c) => ZONES[c].includes(zone)) ?? "USD";
  if (currency === "BRL") return;
  const [sign, value] = PRICES[currency];
  document.getElementById("preco-valor").textContent = `${sign}\u00a0${value}`;
  document.getElementById("preco-nota").textContent = "Preço previsto, convertido de R$\u00a047,97. À venda em breve na Play Store, que mostra o valor certo na moeda do seu país.";
})();
