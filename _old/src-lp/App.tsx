import { Board } from './components/Board';
import { Footer } from './components/Footer';
import { Header, Hero } from './components/Hero';
import { BotoesFixos, LeadProvider } from './components/Lead';
import { ComoFunciona, Contratacao, CtaFinal, Faq, Modos, Painel, Problema, Recursos, Seguranca, Simulador } from './components/Sections';

export default function App() {
  return (
    <LeadProvider>
      <Header />
      <main id="topo">
        <Hero />
        <Board />
        <Problema />
        <ComoFunciona />
        <Simulador />
        <Painel />
        <Recursos />
        <Modos />
        <Seguranca />
        <Contratacao />
        <Faq />
        <CtaFinal />
      </main>
      <Footer />
      <BotoesFixos />
    </LeadProvider>
  );
}
