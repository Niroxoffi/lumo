import "@fontsource-variable/nunito";
import "./style.css";
export const metadata = { title: "lumo • Jouer entre amis" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
