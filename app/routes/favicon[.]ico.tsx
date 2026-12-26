import { redirect } from "react-router";

export function loader() {
  return redirect("/assets/brand/solara-app-icon.svg", 302);
}
