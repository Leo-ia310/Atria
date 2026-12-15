import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import postcss from "postcss";
import { LandingNav } from "../../components/marketing/LandingNav";
import { LandingPricing } from "../../components/marketing/LandingPricing";
import {
  LandingCalculator,
  LandingSolutions,
  LandingFlow,
  LandingComparison,
} from "../../components/marketing/LandingSections";
import { PLANES, precioMensualizadoPlan } from "../../lib/pricing";

const landing = readFileSync("app/(marketing)/Landing.tsx", "utf8");
const css = readFileSync("app/(marketing)/landing.css", "utf8");
const sections = readFileSync("components/marketing/LandingSections.tsx", "utf8");

describe("nueva landing de marketing", () => {
  it("renderiza controles accesibles y los paneles conectados", () => {
    for (const Component of [LandingSolutions, LandingFlow, LandingComparison]) {
      const html = renderToStaticMarkup(createElement(Component));
      assert.match(html, /role="tablist"/);
      assert.match(html, /role="tabpanel"/);
      assert.match(html, /aria-selected="true"/);
      for (const [, id] of html.matchAll(/aria-controls="([^"]+)"/g)) {
        assert.ok(html.includes(`id="${id}"`), `Falta el panel ${id}`);
      }
    }
    assert.match(sections, /"ArrowLeft", "ArrowRight", "Home", "End"/);
  });

  it("renderiza la calculadora con rangos etiquetados y resumen anunciado", () => {
    const html = renderToStaticMarkup(createElement(LandingCalculator));
    assert.equal((html.match(/type="range"/g) ?? []).length, 2);
    assert.match(html, /Cantidad de usuarios/);
    assert.match(html, /Herramientas separadas/);
    assert.match(html, /aria-live="polite"/);
    assert.match(html, /aria-label="Resumen de ahorro"/);
    assert.match(html, /20\.00/);
  });

  it("usa los planes actuales y conserva la selección al registrarse", () => {
    const html = renderToStaticMarkup(createElement(LandingPricing));
    for (const plan of Object.values(PLANES)) {
      assert.ok(html.includes(`/registro?plan=${plan.id}&amp;ciclo=mensual`));
    }
    assert.match(html, /7 usuarios incluidos/);
    assert.match(html, /5 incluidas/);
    assert.equal(precioMensualizadoPlan(PLANES.pro, "anual"), 17);
    assert.equal(precioMensualizadoPlan(PLANES.enterprise, "anual"), 66.67);
    assert.equal(PLANES.enterprise.precioAnual, 800);
    assert.match(html, /Equivalente anual: \$240\.00 USD/);
    assert.match(html, /Equivalente anual: \$1068\.00 USD/);
    assert.match(html, /IA: 5 preguntas cortas al dia/);
    assert.match(html, /Onboarding 1-a-1 y SLA 99\.9%/);
    assert.match(html, /Trimestral/);
  });

  it("aísla los estilos y conserva responsive y movimiento reducido", () => {
    postcss.parse(css).walkRules((rule) => {
      if (rule.parent?.type === "atrule" && /keyframes$/.test(rule.parent.name)) return;
      for (const selector of rule.selectors)
        assert.ok(selector.includes(".arca-landing"), selector);
    });
    assert.match(css, /@media \(max-width: 600px\)/);
    assert.match(css, /prefers-reduced-motion: reduce/);
    assert.match(landing, /prefers-reduced-motion: reduce/);
    assert.match(landing, /<LandingCookieNotice/);
    assert.doesNotMatch(landing + sections, /https:\/\/arca\.onl/);
  });
});

it("conecta el menú móvil con su navegación y conserva el acceso al login", () => {
  const html = renderToStaticMarkup(createElement(LandingNav, { hidden: false, logo: "ARCA" }));
  assert.match(html, /aria-label="Abrir menú"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /aria-controls="landing-navigation"/);
  assert.match(html, /id="landing-navigation"/);
  for (const href of [
    "#soluciones",
    "#caracteristicas",
    "#modulos",
    "#calculadora",
    "#precios",
    "/reseller",
    "#preguntas",
    "/login",
  ]) {
    assert.ok(html.includes('href="' + href + '"'), href);
  }
});
