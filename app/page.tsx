import featured from "../lib/featured.json";
import Client from "./Client";
export default function Page() {
  return (
    <Client
      featured={featured.map((p) => ({ ...p, repos: [], activity: null }))}
    />
  );
}
