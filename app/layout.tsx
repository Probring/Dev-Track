import "@fontsource-variable/inter";
import "./style.css";
import "./workspace.css";
export const metadata = {
  title: "DevTrack · GitHub analytics",
  description:
    "Explore public GitHub profiles, repository activity and language usage.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
