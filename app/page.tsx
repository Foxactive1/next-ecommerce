import { Carousel } from "components/carousel";
import { ThreeItemGrid } from "components/grid/three-items";
import Footer from "components/layout/footer";

export const metadata = {
  description:
    "Descubra produtos, lojas e serviços locais no SyncroWay. Explore o marketplace e encontre tudo o que precisa em um só lugar.",
  openGraph: {
    type: "website",
    title: "SyncroWay — Produtos, lojas e serviços locais",
  },
};

export default function HomePage() {
  return (
    <>
      <ThreeItemGrid />
      <Carousel />
      <Footer />
    </>
  );
}
