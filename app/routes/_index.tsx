import landing from "../landing.html?raw";
import { ASSETS, SHELVES } from "~/lib/stellar/catalog";

const shelfTitles = Object.fromEntries(SHELVES.map((shelf) => [shelf.id, shelf.title]));
const catalog = JSON.stringify(ASSETS.map((asset) => ({
  id: asset.id,
  code: asset.code,
  want: asset.want,
  name: asset.name,
  shelf: asset.shelf,
  shelfTitle: shelfTitles[asset.shelf],
  access: asset.access,
  issuerName: asset.domain.replace(/^www\./, ""),
  icon: asset.icon,
  art: asset.art,
  logo: asset.logo,
  dark: asset.logoOnDark
}))).replace(/</g, "\\u003c");
const page = landing.replace("__FINDER_CATALOG__", () => catalog);

export function loader() {
  return new Response(page, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300"
    }
  });
}
