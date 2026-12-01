"use client";
import {useId,useState} from "react";
import {SlidersHorizontal} from "lucide-react";
export type InventoryRanges={priceMin:string;priceMax:string;stockMin:string;stockMax:string};
export const emptyInventoryRanges:InventoryRanges={priceMin:"",priceMax:"",stockMin:"",stockMax:""};
export function matchesInventoryRanges(price:number,stock:number,r:InventoryRanges){return (r.priceMin===""||price>=Number(r.priceMin))&&(r.priceMax===""||price<=Number(r.priceMax))&&(r.stockMin===""||stock>=Number(r.stockMin))&&(r.stockMax===""||stock<=Number(r.stockMax));}
export function FiltrosInventario({value,onChange}:{value:InventoryRanges;onChange:(next:InventoryRanges)=>void}){
 const [open,setOpen]=useState(false),panelId=useId();
 const active=Object.values(value).some(v=>v!=="");
  const invalid=(value.priceMin!==""&&value.priceMax!==""&&Number(value.priceMin)>Number(value.priceMax))||(value.stockMin!==""&&value.stockMax!==""&&Number(value.stockMin)>Number(value.stockMax));
 return <div className="relative shrink-0" onKeyDown={e=>{if(e.key==="Escape")setOpen(false);}}>
  <button type="button" className="arca-btn arca-btn-sm arca-btn-secondary" aria-expanded={open} aria-controls={open?panelId:undefined} onClick={()=>setOpen(!open)}><SlidersHorizontal size={16}/>Filtros {active?"· activos":""}</button>
  {open&&<section id={panelId} role="region" aria-label="Filtros de inventario" className="absolute right-0 top-full z-40 mt-2 max-h-[70vh] w-[min(28rem,calc(100vw-2rem))] space-y-5 overflow-y-auto rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xl">
   <header><h3 className="font-semibold">Filtrar productos</h3><p className="mt-1 text-small text-[color:var(--color-text-muted)]">Completa solo los límites que necesites. Se aplican al escribir.</p></header>
   {([{title:"Precio de venta",min:"priceMin",max:"priceMax",labels:["Precio mínimo","Precio máximo"]},{title:"Existencias",min:"stockMin",max:"stockMax",labels:["Stock mínimo","Stock máximo"]}] as const).map(group=><fieldset key={group.title}><legend className="mb-2 text-small font-medium">{group.title}</legend><div className="grid grid-cols-2 gap-3">{([group.min,group.max] as const).map((key,index)=><label key={key} className="text-small text-[color:var(--color-text-secondary)]">{index===0?"Desde":"Hasta"}<input aria-label={group.labels[index]} placeholder={index===0?"Sin mínimo":"Sin máximo"} className="arca-input mt-1 w-full" type="number" min="0" step={group.title==="Precio de venta"?"0.01":"any"} value={value[key]} onChange={e=>onChange({...value,[key]:e.target.value})}/></label>)}</div></fieldset>)}
   <div className="flex flex-wrap gap-2"><button type="button" className="arca-btn arca-btn-sm arca-btn-secondary" onClick={()=>onChange({...emptyInventoryRanges,priceMin:"0",priceMax:"0"})}>Precio cero</button><button type="button" className="arca-btn arca-btn-sm arca-btn-secondary" onClick={()=>onChange({...emptyInventoryRanges,stockMin:"0",stockMax:"0"})}>Sin existencias</button></div>
   {invalid&&<p role="alert" className="text-small text-[color:var(--color-error)]">El valor «Hasta» debe ser mayor o igual al valor «Desde».</p>}
   <footer className="flex justify-between gap-3 border-t border-[color:var(--color-border)] pt-4"><button type="button" className="arca-btn arca-btn-sm arca-btn-secondary" onClick={()=>onChange(emptyInventoryRanges)}>Limpiar filtros</button><button type="button" className="arca-btn arca-btn-sm arca-btn-primary" onClick={()=>setOpen(false)}>Listo</button></footer>
  </section>}
 </div>;
}
