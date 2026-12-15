import HomeContent from "components/home/home-content";
import Footer from "components/layout/footer";

export const metadata = {
  title: "SyncroWay — Produtos, lojas e serviços locais",
  description:
    "Descubra produtos, lojas e serviços locais no SyncroWay. Explore o marketplace e encontre tudo o que precisa em um só lugar.",
  openGraph: {
    type: "website",
    title: "SyncroWay — Produtos, lojas e serviços locais",
    description: "Encontre produtos e lojas da sua região em um só lugar.",
  },
};

export default function HomePage() {
  return (
    <>
      <HomeContent />
      <Footer />
    </>
  );
}
