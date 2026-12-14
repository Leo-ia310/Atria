import React, { type ReactNode } from "react";

export type IconName =
  | "arrow"
  | "bar"
  | "box"
  | "calculator"
  | "cash"
  | "check"
  | "chevron"
  | "cloud"
  | "document"
  | "monitor"
  | "people"
  | "receipt"
  | "shield"
  | "store"
  | "wifi";

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </>
    ),
    bar: (
      <>
        <path d="M4 19V9" />
        <path d="M10 19V5" />
        <path d="M16 19v-7" />
        <path d="M22 19H2" />
      </>
    ),
    box: (
      <>
        <path d="m4 7 8-4 8 4-8 4-8-4Z" />
        <path d="m4 7 8 4 8-4v10l-8 4-8-4V7Z" />
        <path d="M12 11v10" />
      </>
    ),
    calculator: (
      <>
        <rect x="4" y="2.5" width="16" height="19" rx="2" />
        <path d="M7.5 6.5h9M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h.01M12 18.5h.01M16 18.5h.01" />
      </>
    ),
    cash: (
      <>
        <rect x="2.5" y="5" width="19" height="14" rx="2" />
        <path d="M7 9h.01M17 15h.01" />
        <circle cx="12" cy="12" r="2.5" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m8 10 4 4 4-4" />,
    cloud: <path d="M7 18h10a4 4 0 0 0 .7-7.94A6 6 0 0 0 6.24 8.5 4.75 4.75 0 0 0 7 18Z" />,
    document: (
      <>
        <path d="M6 2.5h8l4 4V21H6V2.5Z" />
        <path d="M14 2.5V7h4M9 12h6M9 16h6" />
      </>
    ),
    monitor: (
      <>
        <rect x="2.5" y="3.5" width="19" height="14" rx="2" />
        <path d="M8 21h8M12 17.5V21" />
      </>
    ),
    people: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.8M16.5 14a4.5 4.5 0 0 1 4 4.5" />
      </>
    ),
    receipt: (
      <>
        <path d="M6 3v18l3-2 3 2 3-2 3 2V3l-3 2-3-2-3 2-3-2Z" />
        <path d="M9 9h6M9 13h6" />
      </>
    ),
    shield: (
      <>
        <path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z" />
        <path d="m9 12 2 2 4-5" />
      </>
    ),
    store: (
      <>
        <path d="M3 10h18l-2-6H5l-2 6Z" />
        <path d="M5 10v10h14V10M9 20v-6h6v6" />
        <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      </>
    ),
    wifi: (
      <>
        <path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" />
        <path d="M12 20h.01" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
      width={size}
    >
      {paths[name]}
    </svg>
  );
}

export function DashboardPreview() {
  return (
    <div className="dashboard-wrap" aria-label="Vista previa del dashboard de ARCA">
      <div className="dashboard-glow" />
      <div className="dashboard">
        <div className="dash-rail">
          <div className="rail-brand">
            <img src="/marketing/landing/arca-mark.png" alt="" />
            <p>
              ARCA<small>CASA LÓPEZ</small>
            </p>
          </div>
          {[
            ["bar", "Dashboard"],
            ["receipt", "Punto de venta"],
            ["cash", "Caja"],
            ["box", "Inventario"],
            ["people", "Clientes"],
          ].map(([icon, label], index) => (
            <span className={index === 0 ? "active" : ""} key={label}>
              <Icon name={icon as IconName} size={15} />
              {label}
            </span>
          ))}
          <small className="rail-plan">PLAN PRO · ACTIVO</small>
        </div>
        <div className="dash-main">
          <div className="dash-top">
            <div>
              <small>Panel general</small>
              <strong>Buenos días, Casa López</strong>
            </div>
            <div className="dash-actions">
              <span className="sync-dot" />
              <span>Sincronizado</span>
              <b>CL</b>
            </div>
          </div>
          <div className="metric-grid">
            <article>
              <span>Ventas de hoy</span>
              <strong>C$ 48,920</strong>
              <small className="up">↑ 12.8% vs. ayer</small>
            </article>
            <article>
              <span>Por cobrar</span>
              <strong>C$ 126,400</strong>
              <small>18 facturas abiertas</small>
            </article>
            <article>
              <span>Stock bajo</span>
              <strong>14 productos</strong>
              <small className="warning">Requieren atención</small>
            </article>
          </div>
          <div className="dash-panels">
            <article className="chart-card">
              <div className="panel-title">
                <div>
                  <strong>Ventas semanales</strong>
                  <small>Contado + crédito</small>
                </div>
                <span>Últimos 7 días</span>
              </div>
              <div className="chart">
                {[42, 63, 50, 79, 68, 88, 72].map((height, index) => (
                  <div className="bar-slot" key={height + index}>
                    <i style={{ height: `${height}%` }} />
                    <small>{["L", "M", "M", "J", "V", "S", "D"][index]}</small>
                  </div>
                ))}
              </div>
            </article>
            <article className="alerts-card">
              <div className="panel-title">
                <div>
                  <strong>Actividad</strong>
                  <small>Ahora mismo</small>
                </div>
              </div>
              <div className="activity">
                <span className="activity-icon green">
                  <Icon name="receipt" size={14} />
                </span>
                <p>
                  <b>Venta #00428</b>
                  <small>C$ 3,840 · Caja 02</small>
                </p>
              </div>
              <div className="activity">
                <span className="activity-icon amber">
                  <Icon name="box" size={14} />
                </span>
                <p>
                  <b>Stock mínimo</b>
                  <small>Cemento gris · 8 uds.</small>
                </p>
              </div>
              <div className="activity">
                <span className="activity-icon violet">
                  <Icon name="cash" size={14} />
                </span>
                <p>
                  <b>Abono recibido</b>
                  <small>C$ 2,500 · Cliente 018</small>
                </p>
              </div>
            </article>
          </div>
        </div>
      </div>
      <div className="offline-card">
        <span className="offline-icon">
          <Icon name="monitor" size={19} />
        </span>
        <div>
          <small>ARCA Desktop</small>
          <strong>
            <i /> Modo Offline Activo
          </strong>
          <span>Última sincronización: hace 2 min.</span>
        </div>
        <span className="offline-check">
          <Icon name="check" size={16} />
        </span>
      </div>
    </div>
  );
}
