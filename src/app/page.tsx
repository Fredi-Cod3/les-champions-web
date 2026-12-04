import BookingSection from "@/components/public/BookingSection";
import Contact from "@/components/public/Contact";
import Footer from "@/components/public/Footer";
import Header from "@/components/public/Header";
import Hero from "@/components/public/Hero";
import Reglements from "@/components/public/Reglements";
import Tarifs from "@/components/public/Tarifs";
import Ticker from "@/components/public/Ticker";
import { getRegulations, getSettings } from "@/lib/data";
import { toPublicConfig, todayInLome } from "@/lib/slots";

// Les données changent (tarifs, règlement) : on les relit à chaque visite.
export const dynamic = "force-dynamic";

export default async function Home() {
  const [settings, regulations] = await Promise.all([getSettings(), getRegulations()]);
  const config = toPublicConfig(settings);

  return (
    <div className="site">
      <Header />
      <main>
        <Hero config={config} />
        <Ticker config={config} />
        <Tarifs config={config} />
        <BookingSection today={todayInLome()} config={config} />
        <Reglements regulations={regulations} />
        <Contact settings={settings} />
      </main>
      <Footer />
    </div>
  );
}
