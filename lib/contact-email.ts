import type { AppLocale } from "@/i18n/routing";
import { OG_COLORS as COLORS } from "./og-tokens";

/** What the contact email shows. Every field is escaped here, never before. */
export type ContactEmailContent = {
  topic: string;
  name: string;
  email: string;
  message: string;
  locale: AppLocale;
};

/** Tells Julien to answer in English; nothing is said about the French site. */
export const ENGLISH_SITE_MENTION =
  "Message envoyé depuis la version anglaise du site";

// Mailboxes load no web font: Inter shows only where it is installed.
const BODY_FONT = "font-family:Inter,Helvetica,Arial,sans-serif";
const HEADING_FONT =
  "font-family:'Inter Tight',Inter,Helvetica,Arial,sans-serif;font-weight:500;letter-spacing:-0.035em";
// A long name, address or link wraps instead of widening the email.
const WRAP = "word-break:break-word;overflow-wrap:anywhere";

const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char] ?? char);
}

/** Encodes around the "@", so an address cannot add fields such as "?bcc=". */
function mailtoHref(email: string): string {
  return `mailto:${email.split("@").map(encodeURIComponent).join("@")}`;
}

/**
 * The HTML body of the contact email, in French: tables and inline styles, the only
 * layout every mailbox reads. The avatar is decorative: mailboxes that block
 * images lose nothing else.
 */
export function contactEmailHtml(
  content: ContactEmailContent,
  siteUrl: URL,
): string {
  const topic = escapeHtml(content.topic);
  const name = escapeHtml(content.name);
  const email = escapeHtml(content.email);
  const message = escapeHtml(content.message).replace(/\r\n|\r|\n/g, "<br>");
  const mention = content.locale === "en" ? `<br>${ENGLISH_SITE_MENTION}` : "";
  const avatar = new URL("/email/wave.png", siteUrl).href;

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light">
<title>${name} t’a écrit</title>
<style>
@media (max-width: 480px) {
  .heading { font-size: 27px !important; line-height: 31px !important; }
  .band { padding-left: 24px !important; }
  .content { padding: 26px 24px 30px !important; }
}
</style>
</head>
<body style="margin:0;padding:0;background:${COLORS.bg}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLORS.bg}"><tr><td align="center" style="padding:36px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
<tr><td class="band" bgcolor="${COLORS.accent}" style="border-radius:20px 20px 0 0;padding:0 0 0 36px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td align="left" valign="middle" style="padding:32px 0">
<p style="${BODY_FONT};font-size:15px;line-height:22px;color:${COLORS.surface};margin:0 0 8px">${topic}</p>
<h1 class="heading" style="${HEADING_FONT};${WRAP};font-size:36px;line-height:40px;color:${COLORS.white};margin:0">${name} t’a écrit</h1>
</td>
<td width="98" align="center" valign="bottom" style="padding:20px 24px 0 16px"><img src="${avatar}" width="98" height="170" alt="" style="display:block;border:0"></td>
</tr></table>
</td></tr>
<tr><td class="content" align="left" bgcolor="${COLORS.white}" style="border-radius:0 0 20px 20px;padding:32px 36px 36px">
<p style="${BODY_FONT};${WRAP};font-size:15px;line-height:24px;color:${COLORS.textMuted};margin:0"><a href="${mailtoHref(content.email)}" style="color:${COLORS.accent};text-decoration:none">${email}</a>${mention}</p>
<div style="border-top:1px solid ${COLORS.line};font-size:0;line-height:0;margin:24px 0">&nbsp;</div>
<p style="${BODY_FONT};${WRAP};font-size:17px;line-height:28px;color:${COLORS.text};margin:0">${message}</p>
</td></tr>
</table>
<p style="${BODY_FONT};font-size:13px;line-height:20px;color:${COLORS.textMuted};margin:20px 0 0">Envoyé depuis le formulaire de contact de <a href="${siteUrl.href}" style="color:${COLORS.accent};text-decoration:none">${siteUrl.host}</a></p>
</td></tr></table>
</body>
</html>`;
}
