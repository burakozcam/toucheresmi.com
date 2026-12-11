"use client";

import FloatingPanel from "./floating-panel";
import { useEffect, useId, useMemo, useRef, useState } from "react";

export type SearchOption = { id: string; label: string; detail?: string };

export default function SearchableSelect({
  options, value, onChange, label, disabled = false, placeholder = "Ara…", emptyMessage = "Eşleşen kayıt bulunamadı.",
}: {
  options: SearchOption[]; value: string; onChange: (value: string) => void;
  label: string; disabled?: boolean; placeholder?: string; emptyMessage?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const selected = options.find((option) => option.id === value);
  const filtered = useMemo(() => {
    const text = query.trim().toLocaleLowerCase("tr-TR");
    return options.filter((option) => !text || `${option.label} ${option.detail ?? ""}`.toLocaleLowerCase("tr-TR").includes(text));
  }, [options, query]);

  useEffect(() => {
    if (open) search.current?.focus();
  }, [open]);
  useEffect(() => {
    if (open && filtered[activeIndex]) document.getElementById(`${listId}-${filtered[activeIndex].id}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, filtered, open]);

  function choose(option: SearchOption) {
    setOpen(false);
    onChange(option.id);
    setQuery("");
    trigger.current?.focus();
  }

  function onSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") { event.preventDefault(); setActiveIndex((i) => Math.min(i + 1, filtered.length - 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActiveIndex((i) => Math.max(i - 1, 0)); }
    else if (event.key === "Enter") { event.preventDefault(); if (filtered[activeIndex]) choose(filtered[activeIndex]); }
    else if (event.key === "Escape") { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
  }

  return <div className="publisher-select searchable-select" ref={root} onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();setOpen(false);trigger.current?.focus();}}}>
    <button data-help-id="panel-searchable-select-1" data-help-label="Aranabilir seçim listesini aç" ref={trigger} type="button" className="publisher-select-trigger" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?listId:undefined} disabled={disabled} onKeyDown={event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setOpen(true);setQuery('');setActiveIndex(event.key==='ArrowUp'?Math.max(0,options.length-1):0)}}} onClick={(event) => { event.preventDefault(); event.stopPropagation(); setOpen((isOpen) => !isOpen); setQuery(""); setActiveIndex(0); }}>
      <span>{selected ? <>{selected.label}{selected.detail && <small>{selected.detail}</small>}</> : label}</span><span aria-hidden="true">⌄</span>
    </button>
    {open && !disabled && <FloatingPanel anchor={trigger} onClose={()=>setOpen(false)} className="publisher-select-popover searchable-select-popover">
      <input data-help-id="panel-searchable-select-2" ref={search} type="search" role="combobox" aria-label={`${label} içinde ara`} aria-controls={listId} aria-expanded="true" aria-autocomplete="list" aria-activedescendant={filtered[activeIndex] ? `${listId}-${filtered[activeIndex].id}` : undefined} value={query} onChange={(event) => { setQuery(event.target.value); setActiveIndex(0); }} onKeyDown={onSearchKeyDown} placeholder={placeholder}/>
      <ul id={listId} role="listbox" aria-label={label}>{filtered.map((option, index) => <li key={option.id} role="presentation" className={index === activeIndex ? "publisher-option-active" : ""}><button data-help-id="panel-searchable-select-3" type="button" id={`${listId}-${option.id}`} role="option" aria-selected={option.id === value} onPointerMove={() => setActiveIndex(index)} onClick={(event) => {event.preventDefault();event.stopPropagation();choose(option)}}>{option.label}{option.detail && <small>{option.detail}</small>}</button></li>)}{!filtered.length && <li className="publisher-option-empty" role="option" aria-disabled="true">{query.trim()?"Eşleşen kayıt bulunamadı.":emptyMessage}</li>}</ul>
    </FloatingPanel>}
  </div>;
}
