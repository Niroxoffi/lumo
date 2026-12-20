import UpdateNotice from "./update";
import AudioControls from "./audio";
import localFont from "next/font/local";
import "./theme.css";
const nunito = localFont({
  src: "../node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2",
  weight: "200 1000",
  variable: "--nunito",
  display: "swap",
});
import "./style.css";
export const viewport = { viewportFit: "cover" };
export const metadata = { title: "lumo • Jouer entre amis" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className={nunito.variable}>
        <AudioControls />
        <UpdateNotice current={process.env.VERCEL_GIT_COMMIT_SHA || "local"} />
        {children}
      </body>
    </html>
  );
}
