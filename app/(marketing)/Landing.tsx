"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Icon, DashboardPreview, type IconName } from "@/components/marketing/LandingPreview";
import { LandingPricing } from "@/components/marketing/LandingPricing";
import { LandingCookieNotice } from "@/components/marketing/LandingCookieNotice";
import {
  LandingSolutions,
  LandingFlow,
  LandingCalculator,
  LandingComparison,
} from "@/components/marketing/LandingSections";
import "./landing.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-landing",
  display: "swap",
});

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link className="brand" href="#top" aria-label="ARCA — Inicio">
      <img
        aria-hidden="true"
        className="brand-mark"
        src="/marketing/landing/arca-mark.png"
        alt=""
      />
      <span className="brand-copy">
        <strong>ARCA</strong>
        {!compact && <small>Control. Flujo. Crecimiento.</small>}
      </span>
    </Link>
  );
}

const modules = [
  {
    icon: "receipt",
    title: "Punto de Venta (POS)",
    text: "Códigos de barras, pagos mixtos, ventas de contado y crédito.",
    preview: (
      <div className="pos-preview">
        <div>
          <span>Martillo profesional</span>
          <b>C$ 485.00</b>
        </div>
        <div>
          <span>Taladro percutor ½”</span>
          <b>C$ 3,250.00</b>
        </div>
        <footer>
          <span>Total</span>
          <strong>C$ 3,735.00</strong>
        </footer>
      </div>
    ),
  },
  {
    icon: "box",
    title: "Inventario Vivo",
    text: "SKU automático, lotes, vencimientos y stock mínimo por sucursal.",
    preview: (
      <div className="stock-preview">
        <span>
          <i className="green-dot" /> Disponible <b>1,284</b>
        </span>
        <span>
          <i className="amber-dot" /> Stock bajo <b>14</b>
        </span>
        <span>
          <i className="violet-dot" /> En tránsito <b>86</b>
        </span>
      </div>
    ),
  },
  {
    icon: "cash",
    title: "Control de Caja",
    text: "Apertura, arqueo, retiros, efectivo esperado y auditoría por cajero.",
    preview: (
      <div className="cash-preview">
        <div>
          <small>Efectivo esperado</small>
          <strong>C$ 28,450</strong>
        </div>
        <span>
          <i style={{ width: "92%" }} />
        </span>
        <small>Turno de Ana · Caja 02</small>
      </div>
    ),
  },
  {
    icon: "people",
    title: "Cuentas por Cobrar y Pagar",
    text: "Saldos, abonos parciales, días de gracia y estados de cuenta.",
    preview: (
      <div className="debt-preview">
        <span>
          Vence hoy <b>C$ 8,200</b>
        </span>
        <span>
          Próx. 7 días <b>C$ 24,600</b>
        </span>
        <span>
          Al día <b>82%</b>
        </span>
      </div>
    ),
  },
  {
    icon: "document",
    title: "Cotizaciones y Documentos",
    text: "PDF con tu marca en carta, media carta o ticket térmico de 80 mm.",
    preview: (
      <div className="docs-preview">
        <div className="paper">
          <b>ARCA</b>
          <i />
          <i />
          <i />
          <strong>C$ 4,860</strong>
        </div>
        <span>
          PDF listo<small>Logo + colores aplicados</small>
        </span>
      </div>
    ),
  },
  {
    icon: "calculator",
    title: "Contabilidad y RR. HH.",
    text: "Partida doble automática, libro diario, asistencia y nómina básica.",
    preview: (
      <div className="ledger-preview">
        <span>
          <b>1101</b> Caja general <strong>C$ 12,800</strong>
        </span>
        <span>
          <b>4101</b> Ventas <strong>C$ 12,800</strong>
        </span>
        <small>
          <Icon name="check" size={13} /> Asiento cuadrado automáticamente
        </small>
      </div>
    ),
  },
] as const;

const customerStories = [
  {
    quote:
      "Antes perdíamos mucho tiempo revisando inventario manualmente. Ahora la información está organizada y disponible en segundos.",
    name: "Carlos Mendoza",
    role: "Propietario",
  },
  {
    quote:
      "Puedo supervisar el negocio incluso cuando no estoy presente. Tengo información actualizada en cualquier momento.",
    name: "José Ramírez",
    role: "Gerente General",
  },
  {
    quote:
      "Las alertas y el control del inventario nos ayudaron a reducir errores que antes eran muy frecuentes.",
    name: "Daniela Ruiz",
    role: "Encargada de Inventario",
  },
] as const;

const faqs = [
  [
    "¿Necesito conocimientos de contabilidad para usar ARCA?",
    "No. ARCA genera los asientos contables automáticamente con cada venta, compra o gasto. Tú vendes y el sistema cuadra. Tu contador puede revisar el libro diario cuando lo necesite.",
  ],
  [
    "¿Funciona sin internet?",
    "Sí. El POS guarda las ventas en el dispositivo y las sincroniza cuando vuelve la conexión. El inventario y los precios necesarios para vender se mantienen disponibles.",
  ],
  [
    "¿Puedo migrar mis datos desde Excel u otro sistema?",
    "Sí. ARCA permite importar productos, clientes y proveedores desde CSV o Excel. Enterprise incluye acompañamiento individual para preparar la migración.",
  ],
  [
    "¿Para qué países está hecho ARCA?",
    "ARCA está diseñado para Honduras, Nicaragua, Guatemala, Costa Rica, El Salvador, Estados Unidos y México, con moneda, impuestos e identificación fiscal configurables.",
  ],
  [
    "¿Qué pasa si supero los límites de mi plan?",
    "Te avisamos antes de llegar al límite. Puedes mejorar de plan en cualquier momento sin perder datos y añadir usuarios o sucursales según la operación.",
  ],
  [
    "¿Cómo cobran y qué métodos de pago aceptan?",
    "Puedes pagar mes a mes o de forma anual. ARCA acepta tarjeta de crédito, débito y transferencia bancaria. Puedes cancelar cuando lo necesites.",
  ],
  [
    "¿Mis datos están seguros?",
    "Sí. ARCA utiliza cifrado en tránsito y reposo, copias de seguridad, aislamiento por empresa y permisos por rol. Además, puedes exportar tus datos.",
  ],
  [
    "¿Puedo usarlo en mi celular o tablet?",
    "Sí. ARCA funciona en navegadores modernos y se adapta a computadoras, tablets y celulares. El POS está optimizado para pantallas táctiles y equipos de escritorio.",
  ],
];

export function Landing() {
  const [introPhase, setIntroPhase] = useState<"visible" | "leaving" | "done">("visible");
  const [navHidden, setNavHidden] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntroPhase("done");
      return;
    }

    const leaveTimer = window.setTimeout(() => setIntroPhase("leaving"), 1350);
    const doneTimer = window.setTimeout(() => setIntroPhase("done"), 2150);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  useEffect(() => {
    let previousY = window.scrollY;

    const handleScroll = () => {
      const currentY = window.scrollY;
      setNavHidden(currentY > previousY && currentY > 110);
      previousY = currentY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>(
        [
          ".section-intro",
          ".arca-explainer",
          ".glass-card",
          ".flow-block",
          ".modules-heading",
          ".module-overview",
          ".module-card",
          ".calculator-shell",
          ".comparison-copy",
          ".comparison-experience",
          ".story-card",
          ".pricing-heading",
          ".price-card",
          ".faq-copy",
          ".faq-list",
        ]
          .map((selector) => `.arca-landing ${selector}`)
          .join(","),
      ),
    );

    elements.forEach((element, index) => {
      element.classList.add("reveal-item");
      element.style.setProperty("--reveal-delay", `${(index % 4) * 65}ms`);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -55px", threshold: 0.1 },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <main className={`arca-landing app-shell ${jakarta.variable} intro-${introPhase}`} id="top">
      {introPhase !== "done" && (
        <div className={`intro-screen ${introPhase}`} aria-hidden="true">
          <div className="intro-wave">
            <i />
            <i />
            <i />
          </div>
          <div className="intro-brand">
            <img src="/marketing/landing/arca-mark-gradient.png" alt="" />
          </div>
        </div>
      )}
      <header className={`navbar ${navHidden ? "nav-hidden" : ""}`}>
        <div className="nav-inner">
          <Logo />
          <nav aria-label="Navegación principal">
            <Link href="#soluciones">Soluciones</Link>
            <Link href="#caracteristicas">Características</Link>
            <Link href="#modulos">Módulos</Link>
            <Link href="#calculadora">Calculadora</Link>
            <Link href="#precios">Precios</Link>
            <Link href="/reseller">Reseller</Link>
            <Link href="#preguntas">FAQ</Link>
          </nav>
          <div className="nav-actions">
            <Link className="login-link" href="/login">
              Iniciar sesión
            </Link>
            <Link className="button button-lavender button-small" href="#precios">
              Empieza gratis
            </Link>
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="ambient-grid" />
        <div className="ambient-shape ambient-shape-one" />
        <div className="ambient-shape ambient-shape-two" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>
              Deja atrás el Excel. <em>Controla todo desde ARCA.</em>
            </h1>
            <div className="hero-actions">
              <Link className="button button-lavender" href="#precios">
                Empezar gratis <Icon name="arrow" size={17} />
              </Link>
              <Link className="button button-ghost" href="#flujo">
                Ver ARCA en acción
              </Link>
            </div>
          </div>
          <DashboardPreview />
        </div>
      </section>

      <LandingSolutions />

      <section className="section modules-section" id="modulos">
        <div className="container">
          <LandingFlow />

          <div className="modules-heading">
            <div>
              <span className="kicker">Módulos conectados</span>
              <h2>
                Registra una vez.
                <br /> ARCA hace el resto.
              </h2>
            </div>
            <p>La información fluye entre caja, inventario, ventas y administración.</p>
          </div>
          <div className="bento-grid">
            {modules.map((module, index) => (
              <article className={`module-card module-${index + 1}`} key={module.title}>
                <div className="module-copy">
                  <span className="module-icon">
                    <Icon name={module.icon as IconName} />
                  </span>
                  <h3>{module.title}</h3>
                  <p>{module.text}</p>
                </div>
                <div className="module-preview">{module.preview}</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <LandingCalculator />

      <LandingComparison />

      <LandingPricing />

      <section className="section stories-section" id="resenas">
        <div className="container">
          <div className="stories-heading">
            <div>
              <span className="kicker">Negocios reales</span>
              <h2>Equipos que ahora operan con claridad.</h2>
            </div>
            <p>Experiencias compartidas por comercios que dejaron atrás procesos manuales.</p>
          </div>
          <div className="stories-grid">
            {customerStories.map((story) => (
              <article className="story-card" key={story.name}>
                <div className="story-mark">“</div>
                <blockquote>{story.quote}</blockquote>
                <footer>
                  <span>{story.name.charAt(0)}</span>
                  <p>
                    <b>{story.name}</b>
                    <small>{story.role}</small>
                  </p>
                </footer>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section faq-section" id="preguntas">
        <div className="container faq-layout">
          <div className="faq-copy">
            <span className="kicker">Preguntas frecuentes</span>
            <h2>Respuestas claras antes de empezar.</h2>
            <p>Lo esencial sobre operación, migración, seguridad y planes.</p>
            <Link href="/registro">
              Hablar con una persona <Icon name="arrow" size={16} />
            </Link>
          </div>
          <div className="faq-list">
            {faqs.map(([question, answer], index) => (
              <details key={question} open={index === 0}>
                <summary>
                  {question}
                  <span>
                    <Icon name="chevron" size={18} />
                  </span>
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer-cta">
          <div>
            <span className="kicker">Siguiente paso</span>
            <h2>Opera con claridad desde el primer día.</h2>
            <p>Ventas, inventario y finanzas en un solo lugar.</p>
            <ul>
              <li>
                <Icon name="check" size={14} /> Sin tarjeta
              </li>
              <li>
                <Icon name="check" size={14} /> Sin contratos
              </li>
              <li>
                <Icon name="check" size={14} /> Soporte en español e inglés
              </li>
            </ul>
          </div>
          <div className="footer-cta-actions">
            <Link className="button button-dark" href="/registro">
              Empezar gratis <Icon name="arrow" size={17} />
            </Link>
            <Link className="button button-outline" href="#precios">
              Ver planes
            </Link>
          </div>
        </div>
        <div className="footer-directory">
          <div className="container footer-main">
            <div className="footer-brand">
              <Logo compact />
              <p>Un sistema para operar, controlar y hacer crecer tu negocio con claridad.</p>
              <span>Control. Flujo. Crecimiento.</span>
              <div className="social-links" aria-label="Redes sociales">
                <Link
                  href="https://www.facebook.com/share/1XtDCnM5M9/"
                  aria-label="Facebook"
                  target="_blank"
                  rel="noreferrer"
                >
                  f
                </Link>
                <Link
                  href="https://www.instagram.com/arca_contac"
                  aria-label="Instagram"
                  target="_blank"
                  rel="noreferrer"
                >
                  ◎
                </Link>
                <Link
                  href="https://www.tiktok.com/@arca_contac"
                  aria-label="TikTok"
                  target="_blank"
                  rel="noreferrer"
                >
                  ♪
                </Link>
                <small>Síguenos</small>
              </div>
            </div>
            <div className="footer-links">
              <nav aria-label="Producto">
                <b>Producto</b>
                <Link href="#soluciones">Soluciones</Link>
                <Link href="/alternativas/treinta">ARCA vs. Treinta</Link>
                <Link href="#caracteristicas">Qué es ARCA</Link>
                <Link href="#modulos">Módulos</Link>
                <Link href="#calculadora">Calculadora</Link>
                <Link href="#viaje">Tu viaje</Link>
                <Link href="#precios">Precios</Link>
                <Link href="#resenas">Reseñas</Link>
                <Link href="#preguntas">Preguntas frecuentes</Link>
              </nav>
              <nav aria-label="Cuenta">
                <b>Cuenta</b>
                <Link href="/registro">Crear cuenta</Link>
                <Link href="/login">Iniciar sesión</Link>
                <Link href="/recuperar">Recuperar acceso</Link>
              </nav>
              <nav aria-label="Confianza">
                <b>Confianza</b>
                <span>
                  <i /> Roles y permisos
                </span>
                <span>
                  <i /> Copias de seguridad
                </span>
                <span>
                  <i /> Soporte en español e inglés
                </span>
              </nav>
            </div>
          </div>
          <div className="container footer-legal">
            <nav aria-label="Legal">
              <Link href="/legal/terminos">Términos y Condiciones</Link>
              <Link href="/legal/privacidad">Privacidad</Link>
              <Link href="/legal/cookies">Cookies</Link>
              <Link href="/legal/tratamiento-datos">Tratamiento de Datos</Link>
              <Link href="/legal/uso-aceptable">Uso Aceptable</Link>
              <Link href="/legal/inteligencia-artificial">Inteligencia Artificial</Link>
              <Link href="/legal">Centro legal</Link>
            </nav>
            <div>
              <p>© {new Date().getFullYear()} ARCA. Todos los derechos reservados.</p>
              <span>
                Honduras · Nicaragua · Guatemala · Costa Rica · El Salvador · Estados Unidos ·
                México
              </span>
            </div>
          </div>
        </div>
      </footer>
      <LandingCookieNotice />
    </main>
  );
}
