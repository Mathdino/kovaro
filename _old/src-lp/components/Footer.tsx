import { CONFIG } from '../config';
import { Cta } from './Lead';

export function Footer() {
  return (
    <footer className="kv-footer">
      <div className="kv-wrap kv-footer__grid">
        <div>
          <img src="imagens/logo-kovaro.webp" alt="KOVARO" width={1426} height={256} loading="lazy" />
          <p>Sistema de gestão de imóveis por temporada: reservas do Airbnb e do Booking.com, disponibilidade e equipe em um só lugar.</p>
        </div>
        <div>
          <h2>Contato</h2>
          <ul>
            <li><Cta origem="Rodapé" tone="kv-btn--link">WhatsApp {CONFIG.whatsappExibido}</Cta></li>
            <li><a href={'mailto:' + CONFIG.email} data-click-track={`E-mail - ${CONFIG.lpNome} - Rodapé`}>{CONFIG.email}</a></li>
          </ul>
        </div>
        <div>
          <h2>Plataforma</h2>
          <p>Gestão de imóveis por temporada<br />Airbnb · Booking.com · iCal<br />Integração Beds24 API V2</p>
        </div>
      </div>
      <div className="kv-footer__bar">
        <div className="kv-wrap kv-footer__bot">
          <span>© {new Date().getFullYear()} KOVARO. Airbnb e Booking.com são marcas de seus respectivos donos.</span>
          <a className="kv-footer__credit" href="https://www.midiaetrafego.com.br/" target="_blank" rel="noopener" data-click-track={`${CONFIG.lpNome} - Rodapé - Mídia & Tráfego`}>
            <span>Desenvolvido por</span><img src="imagens/lp/midiaetrafego.webp" alt="Mídia & Tráfego" width={520} height={106} loading="lazy" />
          </a>
        </div>
      </div>
    </footer>
  );
}
