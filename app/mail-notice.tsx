import { MailCheck, ArrowUpRight } from "lucide-react";

export default function MailNotice({ email, recovery = false }: {
  email: string;
  recovery?: boolean;
}) {
  const gmail = /@(gmail|googlemail)\.com$/i.test(email);
  return (
    <div className="mail-notice">
      <div className="mail-badge" aria-hidden="true"><MailCheck /></div>
      <div className="mail-caption">{recovery ? "Mot de passe" : "Vérification du compte"}</div>
      <h1>Consulte tes e-mails</h1>
      <p aria-live="polite">
        {recovery ? "Si un compte existe, un lien sera envoyé à" : "Cherche le lien de confirmation dans la boîte de"}
        <strong>{email}</strong>
      </p>
      <p>{recovery ? "Ouvre le lien dans ce même navigateur pour choisir ton nouveau mot de passe." : "Ouvre le lien pour activer ton compte, puis reviens te connecter."}</p>
      {gmail && <a className="open-inbox" href="https://mail.google.com/mail/u/0/#inbox" target="_blank" rel="noopener noreferrer">
        Ouvrir Gmail <ArrowUpRight aria-hidden="true" />
      </a>}
      <small>Rien reçu ? Vérifie les spams et les promotions.</small>
    </div>
  );
}
