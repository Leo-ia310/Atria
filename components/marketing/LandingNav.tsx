"use client";

import React, { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const LINKS = [
  ["Soluciones", "#soluciones"],
  ["Características", "#caracteristicas"],
  ["Módulos", "#modulos"],
  ["Calculadora", "#calculadora"],
  ["Precios", "#precios"],
  ["Reseller", "/reseller"],
  ["FAQ", "#preguntas"],
] as const;

export function LandingNav({ hidden, logo }: { hidden: boolean; logo: ReactNode }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header
      className={`navbar ${hidden && !open ? "nav-hidden" : ""} ${open ? "menu-open" : ""}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div className="nav-inner">
        {logo}
        <nav id="landing-navigation" aria-label="Navegación principal">
          {LINKS.map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
          <Link className="mobile-login-link" href="/login" onClick={() => setOpen(false)}>
            Iniciar sesión
          </Link>
        </nav>
        <div className="nav-actions">
          <Link className="login-link" href="/login">
            Iniciar sesión
          </Link>
          <Link
            className="button button-lavender button-small"
            href="#precios"
            onClick={() => setOpen(false)}
          >
            Empieza gratis
          </Link>
          <button
            ref={toggle}
            className="nav-menu-toggle"
            type="button"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            aria-controls="landing-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}
