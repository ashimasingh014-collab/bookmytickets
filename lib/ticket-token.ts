import { randomBytes } from "crypto";

export function generateTicketToken() {
  return randomBytes(32).toString("hex");
}