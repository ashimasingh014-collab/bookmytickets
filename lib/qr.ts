
import QRCode from "qrcode";

export async function generateTicketQR(ticketToken: string) {
  const qrCodeData = await QRCode.toDataURL(ticketToken, {
    errorCorrectionLevel: "H",
    width: 300,
    margin: 2,
  });

  return qrCodeData;
}
