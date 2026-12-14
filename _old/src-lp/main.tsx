import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { carregarGtm, ouvirCliques } from './lib/leads';
import { ScrollTrigger } from './lib/gsap';
import './index.css';

carregarGtm();
ouvirCliques();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
window.addEventListener('load', () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());
