"use client";

import React, { useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { Icon, type IconName } from "./LandingPreview";
import { calculateArcaPrice } from "@/lib/marketing/pricingCalculations";

const solutionModules = [
  {
    icon: "receipt",
    title: "Punto de venta",
    short: "Vende rápido, aplica descuentos, cobra mixto y sigue operando si falla internet.",
    panelTitle: "Cada venta conecta caja, inventario y contabilidad.",
    description:
      "El POS reúne productos, clientes, descuentos y métodos de pago en un flujo rápido. La venta queda asociada al cajero, turno y sucursal, mientras ARCA actualiza el resto de la operación sin volver a digitar.",
    kpis: [
      ["Venta registrada", "C$3,094.54"],
      ["Stock", "− 2 uds."],
      ["Caja", "Actualizada"],
    ],
    flow: ["Venta", "Caja", "Stock", "Factura", "Libros"],
    benefits: [
      [
        "Vende sin fricción",
        "Lee códigos, aplica descuentos y combina efectivo, tarjeta o crédito.",
      ],
      [
        "Sigue operando",
        "El POS de escritorio continúa vendiendo sin internet y sincroniza después.",
      ],
      [
        "Registra una vez",
        "La misma venta descuenta stock, mueve caja y prepara el asiento contable.",
      ],
    ],
  },
  {
    icon: "box",
    title: "Inventario vivo",
    short: "Controla existencias, lotes, vencimientos, almacenes y movimientos entre sedes.",
    panelTitle: "Conoce qué tienes, dónde está y cuándo reponer.",
    description:
      "ARCA controla cada producto por SKU, sucursal, almacén y lote. Las entradas, ventas y traslados cambian la existencia en tiempo real para evitar faltantes, compras a ciegas y diferencias entre el sistema y la bodega.",
    kpis: [
      ["Disponible", "1,284 uds."],
      ["Stock bajo", "14 productos"],
      ["En tránsito", "86 uds."],
    ],
    flow: ["Entrada", "Almacén", "Lotes", "Alertas", "Traslado"],
    benefits: [
      ["Existencia confiable", "Consulta disponibilidad por producto, almacén y sucursal."],
      [
        "Alertas oportunas",
        "Define mínimos y detecta lotes próximos a vencer antes de perder ventas.",
      ],
      [
        "Movimientos trazables",
        "Cada ajuste o traslado conserva usuario, fecha, origen y destino.",
      ],
    ],
  },
  {
    icon: "document",
    title: "Facturación fiscal",
    short: "Emite documentos válidos, maneja secuencias y deja cada venta lista para revisión.",
    panelTitle: "Convierte cada operación en el documento correcto.",
    description:
      "Desde una venta o cotización, ARCA prepara facturas, tickets y documentos comerciales con impuestos, numeración y datos del cliente. Puedes imprimir, descargar en PDF o compartir sin rehacer la información.",
    kpis: [
      ["Documento", "Factura"],
      ["Secuencia", "V-2026-0025"],
      ["Estado", "Emitida"],
    ],
    flow: ["Venta", "Impuestos", "Secuencia", "Documento", "Registro"],
    benefits: [
      ["Formatos listos", "Imprime en carta, media carta o ticket térmico de 80 mm."],
      ["Identidad de marca", "Aplica logo, colores y datos fiscales de tu empresa."],
      [
        "Historial conectado",
        "Cada documento queda ligado a la venta, cliente, caja y estado de pago.",
      ],
    ],
  },
  {
    icon: "calculator",
    title: "Contabilidad automática",
    short: "Cada venta, compra, gasto y cobro alimenta los libros sin volver a digitar.",
    panelTitle: "La operación diaria mantiene los libros al día.",
    description:
      "ARCA traduce ventas, compras, gastos, cobros y pagos en movimientos de partida doble. El equipo opera con normalidad y la administración obtiene libros y saldos construidos desde los documentos originales.",
    kpis: [
      ["Asiento", "#482"],
      ["Balance", "Debe = Haber"],
      ["Libro diario", "Al día"],
    ],
    flow: ["Operación", "Cuenta", "Partida", "Libro", "Reporte"],
    benefits: [
      ["Partida doble", "Genera débitos y créditos de forma consistente detrás de cada operación."],
      ["Menos digitación", "Evita trasladar ventas y gastos manualmente desde otros sistemas."],
      ["Revisión clara", "Tu contador puede rastrear cada asiento hasta su documento de origen."],
    ],
  },
  {
    icon: "store",
    title: "Multi-sucursal",
    short: "Compara tiendas, consolida resultados y mueve inventario con trazabilidad.",
    panelTitle: "Controla varias sedes como una sola operación.",
    description:
      "Cada sucursal mantiene sus cajas, usuarios, almacenes y resultados, mientras la gerencia consulta una vista consolidada. Los traslados conservan el recorrido completo y los permisos definen quién puede operar cada sede.",
    kpis: [
      ["Sucursales", "4 activas"],
      ["Cajas abiertas", "7 turnos"],
      ["Consolidado", "Actualizado"],
    ],
    flow: ["Sucursal", "Caja", "Stock", "Traslado", "Consolidado"],
    benefits: [
      [
        "Control por sede",
        "Separa cajas, inventarios, usuarios y documentos sin perder visibilidad.",
      ],
      ["Traslados seguros", "Mueve productos entre almacenes con origen, destino y responsable."],
      ["Vista consolidada", "Compara ventas y existencias o analiza toda la empresa en conjunto."],
    ],
  },
  {
    icon: "bar",
    title: "Reportes para decidir",
    short: "Ventas, rentabilidad, cobros, stock bajo y cierres en una vista confiable.",
    panelTitle: "Decide con información actual, no con archivos atrasados.",
    description:
      "Los reportes se alimentan de la operación mientras sucede. Filtra por fechas, sucursal, producto o vendedor para entender ventas, márgenes, cuentas pendientes, movimientos de caja y necesidades de inventario.",
    kpis: [
      ["Ventas hoy", "C$48,920"],
      ["Margen", "32.4%"],
      ["Por cobrar", "C$126,400"],
    ],
    flow: ["Ventas", "Margen", "Cobros", "Stock", "Decisión"],
    benefits: [
      [
        "Indicadores actuales",
        "Consulta el resultado del día sin esperar cierres o consolidaciones.",
      ],
      ["Filtros útiles", "Analiza por periodo, sucursal, categoría, producto, cliente o vendedor."],
      ["Datos conectados", "Cada cifra nace de ventas, caja e inventario registrados en ARCA."],
    ],
  },
] as const;

const comparisons = [
  {
    label: "Crédito",
    icon: "people",
    before: "No sabes quién debe, cuánto debe ni cuándo vence.",
    after: "Estado de cuenta, vencimientos y abonos por cliente.",
    result: "Cobranza visible",
  },
  {
    label: "Conexión",
    icon: "wifi",
    before: "La fila se detiene cuando falla el internet.",
    after: "El POS sigue vendiendo y sincroniza al recuperar conexión.",
    result: "Caja disponible",
  },
  {
    label: "Caja",
    icon: "cash",
    before: "Aparecen faltantes sin saber quién operó.",
    after: "Arqueo por turno, usuario y método de pago.",
    result: "Cada movimiento auditado",
  },
  {
    label: "Inventario",
    icon: "box",
    before: "Descubres el faltante cuando ya perdiste la venta.",
    after: "Stock en vivo, mínimos y movimientos por sucursal.",
    result: "Existencias confiables",
  },
  {
    label: "Datos",
    icon: "bar",
    before: "Ventas, caja y stock viven en archivos distintos.",
    after: "Una venta actualiza todas las áreas relacionadas.",
    result: "Una sola fuente de datos",
  },
  {
    label: "Contabilidad",
    icon: "calculator",
    before: "Los documentos llegan tarde e incompletos.",
    after: "Partida doble automática y reportes listos.",
    result: "Libros al día",
  },
] as const;

const flowSteps = [
  {
    icon: "receipt",
    label: "Venta registrada",
    area: "Punto de venta",
    title: "El cajero cobra una sola vez",
    description:
      "ARCA guarda productos, cantidades, cliente, método de pago, sucursal, caja y usuario en la misma operación.",
    result: "Venta V-2026-000025",
    amount: "C$3,094.54",
    meta: "Completada · Contado",
  },
  {
    icon: "cash",
    label: "Caja actualizada",
    area: "Control de caja",
    title: "El turno recibe el movimiento",
    description:
      "El efectivo esperado y las ventas del cajero se actualizan de inmediato para que el arqueo tenga trazabilidad.",
    result: "Caja 1 · Sesión abierta",
    amount: "C$4,037.05",
    meta: "Monto esperado actualizado",
  },
  {
    icon: "box",
    label: "Stock descontado",
    area: "Inventario",
    title: "La existencia baja en la sucursal correcta",
    description:
      "Cada artículo vendido descuenta unidades por SKU, lote y almacén. Si llega al mínimo, ARCA genera la alerta.",
    result: "NIC-INS-PLATANO",
    amount: "− 2 uds.",
    meta: "Sucursal Principal · Stock al día",
  },
  {
    icon: "document",
    label: "Documento emitido",
    area: "Facturación",
    title: "El comprobante queda listo",
    description:
      "La venta genera factura, ticket o documento comercial con su secuencia, impuestos y formato de impresión.",
    result: "Factura #V-2026-000025",
    amount: "PDF + 80 mm",
    meta: "Emitida y vinculada a la venta",
  },
  {
    icon: "calculator",
    label: "Asiento generado",
    area: "Contabilidad",
    title: "La partida doble se crea detrás",
    description:
      "Caja, ventas, impuestos y costo de inventario alimentan los libros sin que el equipo vuelva a digitar.",
    result: "Asiento automático #482",
    amount: "Debe = Haber",
    meta: "Libro diario actualizado",
  },
  {
    icon: "bar",
    label: "Reporte listo",
    area: "Administración",
    title: "La gerencia ve el resultado",
    description:
      "Dashboard, ventas por sucursal, rentabilidad y cuentas se actualizan para decidir con información del momento.",
    result: "Operación visible 24/7",
    amount: "+ C$3,094.54",
    meta: "Todas las sucursales · En línea",
  },
] as const;

function handleTabKeys(event: KeyboardEvent<HTMLDivElement>) {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const current = tabs.indexOf(event.target as HTMLButtonElement);
  if (current < 0) return;
  event.preventDefault();
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? tabs.length - 1
        : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
  tabs[next].focus();
  tabs[next].click();
}

export function LandingSolutions() {
  const [activeSolution, setActiveSolution] = useState(0);
  const selectedSolution = solutionModules[activeSolution];
  return (
    <section className="section ecosystem" id="caracteristicas">
      <div className="container">
        <div className="solution-selector-heading">
          <div>
            <span className="kicker">Explora ARCA</span>
            <h2>Selecciona un módulo y mira cómo trabaja.</h2>
          </div>
          <p>El detalle se actualiza aquí mismo, sin perder tu lugar en la página.</p>
        </div>
        <div
          aria-label="Módulos principales de ARCA"
          className="solution-selector"
          id="soluciones"
          role="tablist"
          onKeyDown={handleTabKeys}
        >
          {solutionModules.map((solution, index) => (
            <button
              aria-controls="arca-module-panel"
              id={`solution-tab-${index}`}
              tabIndex={activeSolution === index ? 0 : -1}
              aria-selected={activeSolution === index}
              className={activeSolution === index ? "active" : ""}
              key={solution.title}
              onClick={() => setActiveSolution(index)}
              role="tab"
              type="button"
            >
              <span className="card-icon">
                <Icon name={solution.icon as IconName} size={18} />
              </span>
              <b>{solution.title}</b>
            </button>
          ))}
        </div>
        <div
          aria-labelledby={`solution-tab-${activeSolution}`}
          className="arca-explainer"
          id="arca-module-panel"
          role="tabpanel"
        >
          <div className="arca-command-visual">
            <div className="command-topbar">
              <span>
                <img src="/marketing/landing/arca-mark.png" alt="" /> ARCA
              </span>
              <small>
                <i /> Operación en línea
              </small>
            </div>
            <div className="command-main" key={`visual-${selectedSolution.title}`}>
              <span>{selectedSolution.title}</span>
              <h3>{selectedSolution.panelTitle}</h3>
              <div className="command-kpis">
                {selectedSolution.kpis.map(([label, value]) => (
                  <p key={label}>
                    <small>{label}</small>
                    <b>{value}</b>
                  </p>
                ))}
              </div>
              <div className="command-flow">
                {selectedSolution.flow.map((item, index) => (
                  <span key={item}>
                    <i>{index + 1}</i>
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="arca-explainer-copy" key={`copy-${selectedSolution.title}`}>
            <span className="kicker">Explora el módulo</span>
            <h2>{selectedSolution.title}</h2>
            <p>{selectedSolution.description}</p>
            <div className="explainer-points">
              {selectedSolution.benefits.map(([title, detail], index) => (
                <article key={title}>
                  <span>
                    <Icon
                      name={[selectedSolution.icon, "shield", "bar"][index] as IconName}
                      size={18}
                    />
                  </span>
                  <p>
                    <b>{title}</b>
                    <small>{detail}</small>
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingFlow() {
  const [activeFlow, setActiveFlow] = useState(0);
  const selectedFlow = flowSteps[activeFlow];
  return (
    <div className="flow-block" id="flujo">
      <div className="flow-heading">
        <div>
          <span className="kicker">Automatización real</span>
          <h2>Una venta en caja actualiza 5 áreas al instante</h2>
        </div>
        <p>Selecciona cada paso para ver qué cambia en el sistema después de cobrar.</p>
      </div>
      <div
        className="flow-line"
        role="tablist"
        onKeyDown={handleTabKeys}
        aria-label="Flujo automático de una venta"
      >
        {flowSteps.map((step, index) => (
          <div className="flow-group" key={step.label}>
            <button
              aria-controls="flow-detail"
              id={`flow-tab-${index}`}
              tabIndex={activeFlow === index ? 0 : -1}
              aria-selected={activeFlow === index}
              className={`flow-step ${activeFlow === index ? "active" : ""}`}
              onClick={() => setActiveFlow(index)}
              role="tab"
              type="button"
            >
              <span>
                <Icon name={step.icon as IconName} size={18} />
              </span>
              <b>{step.label}</b>
              <small>{index === 0 ? "Origen" : `Área 0${index}`}</small>
            </button>
            {index < flowSteps.length - 1 && (
              <span className="flow-arrow">
                <Icon name="arrow" size={18} />
              </span>
            )}
          </div>
        ))}
      </div>
      <div
        className="flow-detail"
        id="flow-detail"
        aria-labelledby={`flow-tab-${activeFlow}`}
        key={selectedFlow.label}
        role="tabpanel"
      >
        <div className="flow-detail-copy">
          <span>{selectedFlow.area}</span>
          <h3>{selectedFlow.title}</h3>
          <p>{selectedFlow.description}</p>
          <small>
            <Icon name="check" size={14} /> Sin volver a digitar información
          </small>
        </div>
        <div className="flow-ui">
          <div className="flow-ui-top">
            <span>
              <img src="/marketing/landing/arca-mark.png" alt="" /> ARCA
            </span>
            <small>
              <i /> EN LÍNEA
            </small>
          </div>
          <div className="flow-ui-body">
            <span>{selectedFlow.area.toUpperCase()}</span>
            <strong>{selectedFlow.result}</strong>
            <b>{selectedFlow.amount}</b>
            <small>{selectedFlow.meta}</small>
          </div>
          <div className="flow-ui-status">
            <Icon name="check" size={14} /> Actualizado automáticamente
          </div>
        </div>
      </div>
    </div>
  );
}

export function LandingCalculator() {
  const [calculatorUsers, setCalculatorUsers] = useState(6);
  const [calculatorApps, setCalculatorApps] = useState(6);
  const separateToolsCost = calculatorUsers * calculatorApps * 11.58;
  const arcaPrice = calculateArcaPrice(calculatorUsers);
  const recommendedPlan = arcaPrice.plan;
  const arcaCost = arcaPrice.monthlyTotal;
  const monthlySavings = Math.max(0, separateToolsCost - arcaCost);
  return (
    <section className="section calculator-section" id="calculadora">
      <div className="container">
        <div className="section-intro">
          <span className="kicker">Calculadora de ahorro</span>
          <h2>¿Cuánto te cuesta operar por separado?</h2>
          <p>Compara tus herramientas actuales con un solo sistema.</p>
        </div>
        <div className="calculator-shell">
          <div className="calculator-controls">
            <label>
              <span>
                Cantidad de usuarios <b>{calculatorUsers}</b>
              </span>
              <input
                max="30"
                min="1"
                onChange={(event) => setCalculatorUsers(Number(event.target.value))}
                type="range"
                value={calculatorUsers}
              />
              <small>Personas que usarían ventas, inventario, tareas o contabilidad.</small>
            </label>
            <label>
              <span>
                Herramientas separadas <b>{calculatorApps}</b>
              </span>
              <input
                max="12"
                min="1"
                onChange={(event) => setCalculatorApps(Number(event.target.value))}
                type="range"
                value={calculatorApps}
              />
              <small>CRM, tareas, contabilidad, inventario, RR. HH., POS o facturación.</small>
            </label>
            <div className="tool-tags">
              {["Ventas", "CRM", "Contabilidad", "POS", "Inventario", "RR. HH."].map((tool) => (
                <span key={tool}>{tool}</span>
              ))}
            </div>
          </div>
          <div className="calculator-result" aria-live="polite" aria-label="Resumen de ahorro">
            <span>Resumen dinámico</span>
            <h3>
              Ahorrarías aproximadamente{" "}
              <strong>
                ${(monthlySavings * 12).toLocaleString("en-US", { maximumFractionDigits: 0 })}
              </strong>{" "}
              al año
            </h3>
            <div>
              <p>
                <span>Herramientas separadas</span>
                <b>${separateToolsCost.toFixed(2)}/mes</b>
              </p>
              <p>
                <span>Plan recomendado</span>
                <b>{recommendedPlan}</b>
              </p>
              <p>
                <span>ARCA</span>
                <b>${arcaCost.toFixed(2)}/mes</b>
              </p>
              <p className="saving">
                <span>Ahorro mensual estimado</span>
                <b>${monthlySavings.toFixed(2)}</b>
              </p>
            </div>
            <Link className="button button-dark" href="#precios">
              Ver planes <Icon name="arrow" size={16} />
            </Link>
            <small>Estimación informativa. Los precios externos varían por país y proveedor.</small>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingComparison() {
  const [activeComparison, setActiveComparison] = useState(0);
  const [comparisonView, setComparisonView] = useState<"before" | "after">("after");
  const selectedComparison = comparisons[activeComparison];
  return (
    <section className="section comparison-section" id="viaje">
      <div className="container">
        <div className="section-intro">
          <span className="kicker">Antes / Después</span>
          <h2>De procesos sueltos a una operación conectada.</h2>
          <p>Elige un escenario y compara cómo cambia el trabajo diario.</p>
        </div>
        <div
          className="scenario-tabs"
          role="tablist"
          onKeyDown={handleTabKeys}
          aria-label="Escenarios de comparación"
        >
          {comparisons.map((comparison, index) => (
            <button
              id={`comparison-tab-${index}`}
              tabIndex={activeComparison === index ? 0 : -1}
              aria-controls="comparison-panel"
              aria-selected={activeComparison === index}
              className={activeComparison === index ? "active" : ""}
              key={comparison.label}
              onClick={() => setActiveComparison(index)}
              role="tab"
              type="button"
            >
              <Icon name={comparison.icon as IconName} size={16} />
              {comparison.label}
            </button>
          ))}
        </div>
        <div
          className="comparison-experience"
          id="comparison-panel"
          role="tabpanel"
          aria-labelledby={`comparison-tab-${activeComparison}`}
        >
          <div className="comparison-toolbar">
            <span>Así cambia tu operación</span>
            <div>
              <button
                aria-pressed={comparisonView === "before"}
                className={comparisonView === "before" ? "active" : ""}
                onClick={() => setComparisonView("before")}
                type="button"
              >
                Sin ARCA
              </button>
              <button
                aria-pressed={comparisonView === "after"}
                className={comparisonView === "after" ? "active" : ""}
                onClick={() => setComparisonView("after")}
                type="button"
              >
                Con ARCA
              </button>
            </div>
          </div>
          <div
            className={`comparison-canvas ${comparisonView}`}
            key={`${activeComparison}-${comparisonView}`}
          >
            <div className="comparison-message">
              <span>
                {comparisonView === "before" ? "OPERACIÓN FRAGMENTADA" : "FLUJO CONECTADO"}
              </span>
              <h3>
                {comparisonView === "before" ? selectedComparison.before : selectedComparison.after}
              </h3>
              <p>
                {comparisonView === "before"
                  ? "La información se reparte entre personas, archivos y herramientas."
                  : selectedComparison.result}
              </p>
            </div>
            {comparisonView === "before" ? (
              <div className="fragmented-workspace" aria-label="Herramientas separadas">
                <span className="fragment fragment-one">
                  Excel<small>reporte_final_3.xlsx</small>
                </span>
                <span className="fragment fragment-two">
                  Mensajes<small>“¿Ya cerraron caja?”</small>
                </span>
                <span className="fragment fragment-three">
                  Cuaderno<small>Saldo pendiente</small>
                </span>
                <i className="broken-line line-one" />
                <i className="broken-line line-two" />
              </div>
            ) : (
              <div className="connected-workspace" aria-label="Operación conectada con ARCA">
                <span className="connection-node node-top">
                  <Icon name="receipt" size={15} /> Ventas
                </span>
                <span className="connection-node node-right">
                  <Icon name="box" size={15} /> Inventario
                </span>
                <span className="connection-node node-bottom">
                  <Icon name="calculator" size={15} /> Finanzas
                </span>
                <span className="connection-node node-left">
                  <Icon name="cash" size={15} /> Caja
                </span>
                <div className="connection-core">
                  <img src="/marketing/landing/arca-mark.png" alt="" />
                  <b>ARCA</b>
                </div>
                <i className="connection-ring" />
              </div>
            )}
          </div>
          <div className="comparison-result">
            <span>
              <Icon name="shield" size={17} />
            </span>
            <p>
              <small>Resultado</small>
              <b>{selectedComparison.result}</b>
            </p>
            <button
              onClick={() => setComparisonView(comparisonView === "before" ? "after" : "before")}
              type="button"
            >
              Ver {comparisonView === "before" ? "con ARCA" : "sin ARCA"}{" "}
              <Icon name="arrow" size={15} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
