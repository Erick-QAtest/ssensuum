'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowIcon, CarIcon, ClockIcon, CloseIcon, FacebookIcon, InstagramIcon, MenuIcon, PauseIcon, PeopleIcon, PinIcon, PlayIcon, TikTokIcon, WhatsAppIcon, ChatIcon, XIcon } from '../../components/icons';
import { BUSINESS, SOCIAL_LINKS } from '../../lib/business';
import { getServices, getTherapists, track } from '../../lib/api';
import { money } from '../../lib/format';
import type { Service, Therapist } from '../../lib/types';
import { contactUrl, CONTACT_CHANNEL, CONTACT_MESSAGES, CONTACT_VIA } from '../../lib/contact';
import { MASSAGE } from './categories';
import { FeedbackModal } from '../feedback/FeedbackModal';
import { CartaSection } from './CartaSection';
import { CLUB_RULES, FAQ, SPECIAL_ID, TESTIMONIALS } from './content';
import { TeamSection } from './TeamSection';
import { landingOrder } from './teamOrder';

const NAV = [
  { href: '#equipo', label: 'Terapeutas' },
  { href: '#masajes', label: 'Carta' },
  { href: '#para-dos', label: 'Para dos' },
  { href: '#membresia', label: 'Membresía' },
  { href: '#ubicacion', label: 'Cómo llegar' },
];
const BOOK_HREF = `/reservar?service=${SPECIAL_ID}`;
const DUO_IDS = ['couples-massage', 'four-hands'];
const SOCIAL_ICONS = { Instagram: InstagramIcon, TikTok: TikTokIcon, Facebook: FacebookIcon, X: XIcon };
const MAPS_URL = 'https://maps.app.goo.gl/2CLVeFkfyoiGDQqv6';

function ContactLink({ message, label, className, children }: { message: string; label: string; className: string; children: React.ReactNode }) {
  return (
    <a className={className} href={contactUrl(message)} target="_blank" rel="noreferrer" onClick={() => track('whatsapp_click', label)}>
      {children}
    </a>
  );
}

export function Catalog() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [heroCtaVisible, setHeroCtaVisible] = useState(true);
  const heroCtaRef = useRef<HTMLAnchorElement>(null);
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  // null: el video no corre (movimiento reducido o ahorro de datos) y queda el poster.
  const [heroPaused, setHeroPaused] = useState<boolean | null>(null);

  useEffect(() => {
    Promise.all([getServices(), getTherapists()])
      .then(([serviceRows, therapistRows]) => {
        setServices(serviceRows);
        setTherapists(landingOrder(therapistRows));
      })
      .catch(() => setError('No pudimos cargar la carta. Intenta de nuevo en un momento.'));
    track('page_view', 'home');
  }, []);

  // Mientras el botón del hero está en pantalla, la barra fija sobra y taparía contenido.
  useEffect(() => {
    const cta = heroCtaRef.current;
    if (!cta || !('IntersectionObserver' in window)) {
      setHeroCtaVisible(false);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setHeroCtaVisible(entry.isIntersecting));
    observer.observe(cta);
    return () => observer.disconnect();
  }, []);

  // El video del hero arranca solo si no se pidió movimiento reducido ni ahorro de datos.
  useEffect(() => {
    const video = heroVideoRef.current;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!video || window.matchMedia('(prefers-reduced-motion: reduce)').matches || saveData) return;
    video.play().then(() => setHeroPaused(false), () => setHeroPaused(true));
  }, []);

  const toggleHeroVideo = () => {
    const video = heroVideoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setHeroPaused(false), () => setHeroPaused(true));
    } else {
      video.pause();
      setHeroPaused(true);
    }
  };

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menuOpen]);

  const special = services.find((service) => service.id === SPECIAL_ID);
  const massages = useMemo(() => services.filter((service) => service.category === MASSAGE && service.id !== SPECIAL_ID), [services]);
  // Experiencias con dos terapeutas: se promocionan aparte de la carta.
  const duo = useMemo(() => DUO_IDS.map((id) => services.find((service) => service.id === id)).filter((service): service is Service => Boolean(service)), [services]);

  return (
    <main className="club">
      {/* 1. Header */}
      <header className="clubHeader">
        <div className="wrap">
          <div className="clubHeaderRow">
            <a href="#inicio" className="clubLogo" aria-label="SSENSUUM, inicio">
              <img src="/ssensuum/brand-logo.webp" width={450} height={150} alt="SSENSUUM Private Massage Club" />
            </a>
            <nav className="clubNav" aria-label="Secciones">
              {NAV.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}
            </nav>
            <div className="clubHeaderActions">
              <a className="btn" href={BOOK_HREF} onClick={() => track('reserve_click', 'header')}>Reservar</a>
              <button
                type="button"
                className="clubMenuButton"
                aria-expanded={menuOpen}
                aria-controls="menu-movil"
                aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
                onClick={() => setMenuOpen((open) => !open)}
              >
                {menuOpen ? <CloseIcon /> : <MenuIcon />}
              </button>
            </div>
          </div>
        </div>
        {menuOpen ? (
          <nav className="clubMenu" id="menu-movil" aria-label="Secciones">
            {NAV.map((item) => <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>{item.label}</a>)}
          </nav>
        ) : null}
      </header>

      {/* 2. Hero */}
      <section className="hero" id="inicio">
        <div className="wrap heroGrid">
          <div className="heroCopy">
            <h1>Tú eliges quién te&nbsp;atiende.</h1>
            <p className="heroLead">Club privado de masaje para hombres en la Col. Americana, Guadalajara. Elige a tu terapeuta y reserva tu hora.</p>
          </div>
          <figure className="heroMedia">
            <video
              ref={heroVideoRef}
              width={960}
              height={1280}
              poster="/ssensuum/hero-cortina-poster.jpg"
              muted
              loop
              playsInline
              preload="none"
              aria-label="Cabina privada de SSENSUUM a media luz, vista tras una cortina"
            >
              <source src="/ssensuum/hero-cortina.webm" type="video/webm" />
              <source src="/ssensuum/hero-cortina.mp4" type="video/mp4" />
            </video>
            {heroPaused !== null ? (
              <button className="heroMediaToggle" type="button" onClick={toggleHeroVideo} aria-label={heroPaused ? 'Reproducir video' : 'Pausar video'}>
                {heroPaused ? <PlayIcon /> : <PauseIcon />}
              </button>
            ) : null}
          </figure>
          <div className="heroActions">
            {BUSINESS.experienceVideoUrl ? (
              <a className="heroVideo" href={BUSINESS.experienceVideoUrl} target="_blank" rel="noreferrer">
                <PlayIcon />
                <span>Conoce la experiencia SSENSUUM</span>
                <small>Video</small>
              </a>
            ) : null}
            <a className="heroCta" ref={heroCtaRef} href="#equipo" onClick={() => track('reserve_click', 'hero')}>
              Elegir terapeuta <ArrowIcon />
            </a>
            <p className="heroMeta">
              <PeopleIcon />
              {therapists.length ? `${therapists.length} terapeutas · ` : ''}Atención personalizada
            </p>
          </div>
        </div>
      </section>

      {error ? <div className="wrap"><div className="errorBox" role="alert">{error}</div></div> : null}

      {/* 3. Terapeutas */}
      <TeamSection therapists={therapists} />

      {/* 4. Cómo funciona */}
      <section className="section" aria-labelledby="como-title">
        <div className="wrap">
          <div className="sectionHead">
            <h2 id="como-title">Tres pasos y es tu hora.</h2>
          </div>
          <ol className="steps">
            <li><strong>Eliges terapeuta y técnica.</strong> Por su foto y su trato, o con el quiz de un minuto.</li>
            <li><strong>Apartas con {money(special?.deposit ?? 300)}.</strong> Se descuentan de tu total. Reserva con 3 horas de anticipación.</li>
            <li><strong>Llegas y empieza tu hora.</strong> Te estacionas en los cajones 1, 2 o 3, frente al club.</li>
          </ol>
          <p className="stepsNote">Si la presión o el ambiente no son lo que esperabas, lo ajustamos en los primeros 10 minutos.</p>
        </div>
      </section>

      {/* 5. Reglas del club */}
      <section className="section" aria-labelledby="reglas-title">
        <div className="wrap">
          <div className="sectionHead">
            <h2 id="reglas-title">Lo que cuida tu experiencia.</h2>
          </div>
          <ul className="rules">
            {CLUB_RULES.map((rule) => (
              <li key={rule.lead}><strong>{rule.lead}</strong>{rule.text ? ` ${rule.text}` : ''}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* 6. Tu primera visita */}
      {special ? (
        <section className="section" aria-labelledby="primera-title">
          <div className="wrap">
            <div className="sectionHead">
                <h2 id="primera-title">Empieza por el favorito.</h2>
            </div>
            <article className="firstVisit" data-testid="service-card">
              <h3>{special.name}</h3>
              <p>El más elegido para una primera visita. {special.description}</p>
              <p className="priceLine">
                <span className="price">{money(special.publicPrice)}</span>
                <span>1 h · anticipo {money(special.deposit)}</span>
              </p>
              <button type="button" className="btn" onClick={() => { track('reserve_click', SPECIAL_ID); router.push(BOOK_HREF); }}>Reservar</button>
            </article>
          </div>
        </section>
      ) : null}

      {/* 6b. Para dos: parejas y 4 manos */}
      {duo.length ? (
        <section className="section" id="para-dos" aria-labelledby="duo-title">
          <div className="wrap">
            <div className="sectionHead">
              <h2 id="duo-title">Dos terapeutas, una hora.</h2>
              <p className="sectionLead">Ven con alguien o déjate atender por dos.</p>
            </div>
            <div className="duoGrid">
              {duo.map((service) => (
                <article className="firstVisit duoCard" key={service.id} data-testid="duo-card">
                  <span className="duoTag">{service.people > 1 ? 'Para 2 personas · 2 terapeutas' : 'Para ti · 2 terapeutas'}</span>
                  <h3>{service.name}</h3>
                  <p>{service.description}</p>
                  <p className="priceLine">
                    <span className="price">{money(service.publicPrice)}</span>
                    <span>{service.durationMinutes === 60 ? '1 h' : `${service.durationMinutes} min`} · anticipo {money(service.deposit)}</span>
                  </p>
                  <a className="btn" href={`/reservar?service=${service.id}`} onClick={() => track('reserve_click', `duo:${service.id}`)}>Reservar</a>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 7. Carta completa */}
      <CartaSection services={massages} />

      {/* 8. Testimonios (solo con contenido real) */}
      {TESTIMONIALS.length ? (
        <section className="section" aria-labelledby="testimonios-title">
          <div className="wrap">
            <div className="sectionHead">
                <h2 id="testimonios-title">Lo que dicen del club.</h2>
            </div>
            <ul className="quotes">
              {TESTIMONIALS.map((item) => (
                <li key={item.author}>
                  <figure><blockquote>{item.quote}</blockquote><figcaption>{item.author}</figcaption></figure>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* 9. Membresía */}
      <section className="section membership" id="membresia" aria-labelledby="membresia-title">
        <div className="wrap">
          <h2 id="membresia-title">Membresía Private Club</h2>
          <p className="membershipPrice">$3,000</p>
          <p>al año, para una persona</p>
          {special ? (
            <p className="membershipHighlight">
              Masajes a {money(special.memberPrice)} en lugar de {money(special.publicPrice)}. Con el masaje de tu cumpleaños, se paga sola en unas 6 visitas.
            </p>
          ) : null}
          <ul>
            <li>Un masaje de regalo en la semana de tu cumpleaños, sin costo y sin anticipo.</li>
            <li>Doce meses desde tu fecha de inicio.</li>
          </ul>
          <ContactLink className="btn btnLight" message={CONTACT_MESSAGES.membership} label="membresia">Quiero ser miembro</ContactLink>
        </div>
      </section>

      {/* 10. Cómo llegar */}
      <section className="section" id="ubicacion" aria-labelledby="llegar-title">
        <div className="wrap location">
          <div>
            <div className="sectionHead">
              <h2 id="llegar-title">Cómo llegar</h2>
            </div>
            <ul className="facts">
              <li><PinIcon /><span><strong>Mexicaltzingo 2122-B</strong>Col. Americana, Guadalajara</span></li>
              <li><ClockIcon /><span><strong>Todos los días</strong>9:00 a.m. a 8:30 p.m.</span></li>
              <li><CarIcon /><span><strong>Cajones 1, 2 y 3, frente al club</strong>Están señalados en azul. Si los tres están ocupados, avísanos al llegar.</span></li>
            </ul>
            <a className="btn" href={MAPS_URL} target="_blank" rel="noreferrer">Ver mapa</a>
          </div>
          <img src="/ssensuum/location.jpg" alt="Fachada de SSENSUUM y cajones de estacionamiento" loading="lazy" />
        </div>
      </section>

      {/* 11. Preguntas frecuentes (solo con respuestas confirmadas) */}
      {FAQ.length ? (
        <section className="section" aria-labelledby="faq-title">
          <div className="wrap">
            <div className="sectionHead">
                <h2 id="faq-title">Antes de tu visita</h2>
            </div>
            <div className="faq">
              {FAQ.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 12. Footer */}
      <footer className="clubFooter">
        <div className="wrap">
          <img src="/ssensuum/brand-logo.webp" width={450} height={150} alt="SSENSUUM Private Massage Club" />
          <ul className="footerLinks">
            {NAV.map((item) => <li key={item.href}><a href={item.href}>{item.label}</a></li>)}
            <li><a href="/terminos">Términos de reserva</a></li>
            <li><a href="/aviso-de-privacidad">Aviso de privacidad</a></li>
          </ul>
          <ul className="socialLinks" aria-label="SSENSUUM en redes sociales">
            {SOCIAL_LINKS.map(({ network, handle, url }) => {
              const Icon = SOCIAL_ICONS[network];
              return (
                <li key={network}>
                  <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${network}: ${handle}`} title={`${network} · ${handle}`}>
                    <Icon />
                  </a>
                </li>
              );
            })}
          </ul>
          <small>© {new Date().getFullYear()} SSENSUUM · Guadalajara</small>
        </div>
      </footer>

      {/* Barra fija en móvil */}
      <div className={`bottomBar ${heroCtaVisible ? 'bottomBarHidden' : ''}`}>
        <a className="btn" href={BOOK_HREF} onClick={() => track('reserve_click', 'barra')}>Reservar</a>
        <ContactLink className="btn bottomBarWhatsapp" message={CONTACT_MESSAGES.question} label="barra">
          {CONTACT_CHANNEL === 'whatsapp' ? <WhatsAppIcon /> : <ChatIcon />}
          <span className="srOnly">Escríbenos {CONTACT_VIA}</span>
        </ContactLink>
      </div>

      <FeedbackModal />
    </main>
  );
}
