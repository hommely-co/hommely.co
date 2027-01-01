// Sends due Home Passport reminders every 15 minutes, and once a day checks mailboxes that turned on receipt importing.
import { runReminders, runMailImport } from "../lib/passport-scheduler.mjs";
import { vaultReady } from "../lib/passport-store.mjs";
export const config = { schedule: "*/15 * * * *" };
export default async () => {
  if (!vaultReady()) return new Response("vault not configured", { status: 200 });
  const r = await runReminders();
  let m = null;
  const d = new Date();
  if (d.getUTCHours() === 10 && d.getUTCMinutes() < 15) m = await runMailImport();
  console.log("passport reminders", JSON.stringify(r), m ? JSON.stringify(m) : "");
  return new Response("ok");
};
