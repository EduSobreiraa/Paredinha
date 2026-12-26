import "./global.css";

export const metadata = { title: "Paredinha Store" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
