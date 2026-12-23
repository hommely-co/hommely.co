// The one product catalog for Hommely, Homfetti and Knook Hub.
// Every page, checkout, download and sales report reads products from here, so each SKU exists once.
// Prices are in Canadian cents. `file` is the key in the private "shop-files" Blobs store (never in this public repo).
export const CURRENCY = "cad";
export const SITES = { hommely: "https://hommely.co", homfetti: "https://hommely.co", knookhub: "https://hommelyhub.com" };

export const PRODUCTS = [
  { sku: "KNK-RENO-001", brand: "knookhub", price: 1699, file: "Hommely-Reno-Ready.zip",
    name: { en: "Reno Ready: Small Bathroom Planner", es: "Reno Ready: planificador para baños pequeños" },
    path: { en: "/shop/reno-ready", es: "/es/shop/reno-ready" } },
  { sku: "KNK-PASS-001", brand: "knookhub", price: 1299, file: "Hommely-Home-Passport.zip",
    name: { en: "Home Passport: Warranty & Maintenance Tracker", es: "Home Passport: control de garantías y mantenimiento" },
    path: { en: "/shop/home-passport", es: "/es/shop/home-passport" } },
  { sku: "HMF-DINNER-001", brand: "homfetti", price: 799, file: "Hommely-Cena-en-Casa-con-Spark.zip",
    name: { en: "Dinner Party with Spark", es: "Cena en casa con Spark" },
    path: { en: "/homfetti/shop/dinner-party-with-spark", es: "/homfetti/es/shop/dinner-party-with-spark" } },
  { sku: "HMF-STORY-001", brand: "homfetti", price: 1099, file: "Hommely-Family-Storybook.zip",
    name: { en: "Family Storybook Kit", es: "Kit de cuentos en familia" },
    path: { en: "/homfetti/shop/family-storybook", es: "/homfetti/es/shop/family-storybook" } },
  { sku: "HOM-MOVEIN-001", brand: "hommely", price: 999, file: "Hommely-Estrena-tu-casa.zip",
    name: { en: "Move-In & Housewarming Kit", es: "Estrena tu casa" },
    path: { en: "/digital/move-in-kit", es: "/es/digital/move-in-kit" } },
];

export const bySku = (sku) => PRODUCTS.find((p) => p.sku === sku) || null;
export const productUrl = (p, lang = "en") => SITES[p.brand] + (p.path[lang] || p.path.en);
