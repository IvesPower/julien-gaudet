import type { Metadata } from "next";
import messages from "@/messages/fr.json";

// Fallback for requests that never reach a locale (a dotted URL such as
// /wp-login.php, outside the proxy matcher). There is no language to read
// from such a request, so it uses French, the default locale.
const { title, placeholder } = messages.NotFoundPage;

export const metadata: Metadata = { title };

export default function GlobalNotFound() {
  return (
    <html lang="fr">
      <body>
        <main>
          <h1>{title}</h1>
          <p>{placeholder}</p>
        </main>
      </body>
    </html>
  );
}
