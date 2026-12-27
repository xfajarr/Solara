import { Outlet, useLocation } from "react-router";
import type { LinksFunction, MetaFunction } from "react-router";
import { NetworkSwitch } from "~/components/Switches";
import { Header } from "~/components/Header";
import type { View } from "~/components/Header";
import { WalletSheets } from "~/components/WalletSheets";
import { appConfig } from "~/lib/settings.server";
import { SessionProvider } from "~/session";
import appStyles from "~/styles/app.css?url";
import type { Route } from "./+types/app";

export const meta: MetaFunction = () => [
  { title: "Solara · Say what you want, see what you get" },
  { name: "description", content: "Real-world assets on Stellar in plain words: bonds, funds, stock tokens, gold and currencies. Say what you want, see what you would get, and buy from your own wallet." },
  { name: "theme-color", content: "#ffe0a3" }
];

export const links: LinksFunction = () => [
  { rel: "stylesheet", href: appStyles },
  { rel: "icon", type: "image/svg+xml", href: "/assets/brand/solara-app-icon.svg" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  { rel: "preconnect", href: "https://horizon.stellar.org", crossOrigin: "anonymous" }
];

export function loader({ request }: Route.LoaderArgs) {
  return appConfig(request);
}

export const shouldRevalidate = () => false;

function viewOf(pathname: string): View {
  const segment = pathname.split("/")[2];
  return segment === "earn" || segment === "holdings" ? segment : "buy";
}

export default function AppLayout({ loaderData }: Route.ComponentProps) {
  const view = viewOf(useLocation().pathname);
  return (
    <SessionProvider config={loaderData}>
      <Header view={view} />
      <main>
        <Outlet />
      </main>
      <WalletSheets />
      <NetworkSwitch className="net--foot" />
      <footer className="fine">You buy from your own wallet. Solara never holds your money or keys. Prices are live estimates and can change. Not investment advice. Icons: Solar by 480 Design, CC BY 4.0.</footer>
    </SessionProvider>
  );
}
