// Card companies in Canada: the cardholder phone line and help page each one publishes on its own site (checked 2027-01-02).
// Used to fill in a card's details so nobody has to look them up. The number on the back of the card always wins.
export const CHECKED = "2027-01-02";
export const ISSUERS = [
  { name: "American Express", also: ["amex", "american express", "amex bank of canada"], phone: "1-800-869-3016", url: "https://www.americanexpress.com/en-ca/support/customer-service/contact-us/" },
  { name: "RBC", also: ["rbc", "royal bank", "rbc royal bank", "royal bank of canada"], phone: "1-800-769-2512", url: "https://www.rbcroyalbank.com/customer-service/" },
  { name: "TD", also: ["td", "td bank", "td canada trust", "toronto dominion"], phone: "1-800-983-8472", url: "https://www.td.com/ca/en/personal-banking/contact-us" },
  { name: "Scotiabank", also: ["scotiabank", "scotia", "scotia bank"], phone: "1-800-387-6466", url: "https://www.scotiabank.com/ca/en/personal/contact-us/by-phone.html" },
  { name: "BMO", also: ["bmo", "bank of montreal"], phone: "1-800-263-2263", url: "https://www.bmo.com/en-ca/main/personal/contact-us/" },
  { name: "CIBC", also: ["cibc"], phone: "1-800-465-4653", url: "https://www.cibc.com/en/contact-us.html" },
];
const n = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, " ").trim();
// Costco's CIBC card has its own line, so it isn't filled in from CIBC's general one.
export function issuerFor({ issuer = "", name = "", network = "" } = {}) {
  const has = (text, a) => ` ${n(text)} `.includes(` ${a} `), find = (text) => n(text) && ISSUERS.find((i) => i.also.some((a) => has(text, a)));
  if (/costco/.test(n(issuer + " " + name))) return null;
  const bank = find(issuer) || (!n(issuer) && ISSUERS.slice(1).find((i) => i.also.some((a) => has(name, a))));
  if (bank) return bank;
  return !n(issuer) && (network === "Amex" || find(name)?.name === "American Express") ? ISSUERS[0] : null;
}
const CA = /^(Canada\/|America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton|Whitehorse|Yellowknife|Iqaluit|Thunder_Bay|Nipigon|Glace_Bay|Goose_Bay|Swift_Current|Dawson|Dawson_Creek|Fort_Nelson|Creston|Inuvik|Rankin_Inlet|Resolute|Rainy_River|Cambridge_Bay|Pangnirtung|Atikokan|Blanc-Sablon)$)/;
export const inCanada = (tz) => CA.test(tz || "");
