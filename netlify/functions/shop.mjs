// Order status, private downloads, Stripe webhook, sales report and private file upload.
// Settings (Netlify environment variables, never in this repo):
//   STRIPE_SECRET_KEY      sk_live_ in Production, sk_test_ in Deploy Previews
//   STRIPE_WEBHOOK_SECRET  signing secret of the Stripe webhook that calls /api/shop/webhook
//   SHOP_TAX               "stripe" (Stripe Tax adds the right tax) or "none" (not registered to collect tax)
//   SHOP_ADMIN_KEY         long random secret for the report and file upload
import { getStore } from "@netlify/blobs";
import { getOrder, publicOrder, verifyWebhook, handleEvent, requireAdmin, salesReport, paymentMode, ShopError } from "../lib/shop-core.mjs";
import { PRODUCTS, bySku } from "../lib/shop-catalog.mjs";

export const config = { path: ["/api/shop/order", "/api/shop/download", "/api/shop/webhook", "/api/shop/report", "/api/shop/file"] };

const HEAD = { "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer" };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...HEAD, "content-type": "application/json; charset=utf-8" } });

export default async (req, context) => {
  const url = new URL(req.url), op = url.pathname.split("/").pop(), env = process.env;
  const isProduction = context.deploy?.context === "production";
  const files = () => getStore({ name: "shop-files", consistency: "strong" });
  const orders = () => getStore({ name: "shop-" + paymentMode(env, isProduction), consistency: "strong" });
  try {
    if (op === "order" && req.method === "GET") {
      return json(200, publicOrder(await getOrder({ env, store: orders(), token: url.searchParams.get("t"), isProduction })));
    }
    if (op === "download" && req.method === "GET") {
      const order = await getOrder({ env, store: orders(), token: url.searchParams.get("t"), isProduction });
      if (order.status !== "paid") throw new ShopError(403, "This order is not paid.");
      const { file } = bySku(order.sku);
      const body = await files().get(file, { type: "stream" });
      if (!body) throw new ShopError(503, "The file is not ready. Please contact us and we will send it.");
      return new Response(body, { headers: { ...HEAD, "content-type": "application/zip", "content-disposition": `attachment; filename="${file}"` } });
    }
    if (op === "webhook" && req.method === "POST") {
      const event = verifyWebhook(await req.text(), req.headers.get("stripe-signature"), env.STRIPE_WEBHOOK_SECRET);
      return json(200, { result: await handleEvent({ store: orders(), event }) });
    }
    if (op === "report" && req.method === "GET") {
      requireAdmin(env, req.headers.get("authorization"));
      return json(200, await salesReport({ store: orders() }));
    }
    if (op === "file" && req.method === "PUT") {
      requireAdmin(env, req.headers.get("authorization"));
      const name = url.searchParams.get("name");
      if (!PRODUCTS.some((p) => p.file === name)) throw new ShopError(400, "Not a catalog file.");
      const data = await req.arrayBuffer();
      const head = new Uint8Array(data.slice(0, 2));
      if (head[0] !== 0x50 || head[1] !== 0x4b) throw new ShopError(400, "Not a ZIP file.");
      await files().set(name, data);
      return json(200, { stored: name, bytes: data.byteLength });
    }
    return json(405, { error: "Not supported." });
  } catch (e) {
    if (e instanceof ShopError) return json(e.status, { error: e.message });
    console.error("shop", op, e.message);
    return json(500, { error: "Something went wrong. Please try again." });
  }
};
