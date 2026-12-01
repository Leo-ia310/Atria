"use client";
import {useEffect,useState} from "react";

/** Keep view preferences for this signed-in scope while navigating, without storing records. */
export function useSessionFilters<T>(key:string,initial:T){
  const [value,setValue]=useState(initial),[loaded,setLoaded]=useState("");
  useEffect(()=>{if(!key)return;try{const raw=sessionStorage.getItem(key),saved=raw?JSON.parse(raw):initial;
    const valid=initial&&typeof initial==="object"?saved&&typeof saved==="object"&&!Array.isArray(saved)&&Object.entries(initial).every(([field,defaultValue])=>typeof saved[field]===typeof defaultValue):typeof saved===typeof initial;
    setValue(valid?saved:initial);
  }catch{setValue(initial);}setLoaded(key);},[key,initial]);
  useEffect(()=>{if(key&&loaded===key)try{sessionStorage.setItem(key,JSON.stringify(value));}catch{}},[key,loaded,value]);
  return [value,setValue] as const;
}
