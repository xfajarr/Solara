import { stellarYields } from "~/lib/yields.server";

export async function loader() {
  try {
    return Response.json(await stellarYields(), { headers: { "Cache-Control": "public, max-age=300" } });
  } catch (error) {
    return Response.json({ error: "Rates are not available right now." }, { status: 502 });
  }
}
