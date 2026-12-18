import { Resend } from "resend";

export async function sendPostNotificationEmail(params: {
  title: string;
  category: string;
  authorName: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const to = process.env.RESEND_NOTIFY_TO;

  if (!apiKey || !from || !to) {
    return { sent: false, reason: "Resend belum dikonfigurasi" };
  }

  const resend = new Resend(apiKey);
  await resend.emails.send({
    from,
    to,
    subject: `[HMS] Berita Baru: ${params.title}`,
    text: `Kategori: ${params.category}\nPenulis: ${params.authorName}\nJudul: ${params.title}`,
  });

  return { sent: true };
}
