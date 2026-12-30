"use client";

// cinematic-web: edits one part of the site, as described in lib/admin-config.ts.
import { useEffect, useRef, useState } from "react";
import { checkPart, emptyItem, type Problems } from "@/lib/admin-check";
import type { Field, Item, Part, Picture } from "@/lib/admin-config";
import { box, call, danger, main, Note, plain, when, type Reply } from "./ui";

export type Saved = { data: Item | Item[]; version: number; at: string | null; by: string };
type Old = { id: string; data: Item | Item[]; at: string; by: string };
type Row = { id: number; item: Item; open: boolean };
let nextId = 1;
const rowsOf = (part: Part, data: Item | Item[]): Row[] => (part.kind === "list" ? (data as Item[]) : [data as Item]).map((item) => ({ id: nextId++, item, open: part.kind === "single" }));

/** Makes a phone photo small enough to send. The server checks and shrinks it again. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const s = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const cv = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * s), height: Math.round(bmp.height * s) });
  cv.getContext("2d")!.drawImage(bmp, 0, 0, cv.width, cv.height);
  bmp.close();
  for (const q of [0.9, 0.75, 0.5]) {
    const b = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/webp", q)); // see-through parts survive in WebP
    if (b && b.size < 4_000_000) return b;
  }
  throw new Error("too big");
}

export function PictureField({ id, value, problem, onChange, onExpired }: { id: string; value: Picture | null; problem?: string; onChange: (p: Picture | null) => void; onExpired: () => void }) {
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState("");
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true); setWrong("");
    let r: Reply;
    try { r = await call("POST", "media", await shrink(file)); } catch { r = { ok: false, status: 0, error: "That file couldn't be opened. Please choose a photo (JPG, PNG or WebP)." }; }
    if (r.status === 401) onExpired();
    if (r.ok) onChange({ src: String(r.src), width: Number(r.width), height: Number(r.height), alt: value?.alt ?? "" });
    else setWrong(r.error ?? "");
    setBusy(false);
  };
  return (
    <div className="mt-1 rounded-md border border-slate-300 p-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- a small preview of the exact file */}
      {value && <img src={value.src} alt="" className="mb-3 max-h-48 rounded" />}
      <div className="flex flex-wrap items-center gap-2">
        <label className={`${plain} cursor-pointer focus-within:outline-2 focus-within:outline-sky-700`}>
          {busy ? "Uploading..." : value ? "Change picture" : "Choose a picture"}
          <input id={id} type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {value && <button type="button" className={danger} onClick={() => onChange(null)}>Remove picture</button>}
      </div>
      {value && (
        <label className="mt-3 block">What does it show?
          <input className={box} value={value.alt} maxLength={200} onChange={(e) => onChange({ ...value, alt: e.target.value })} />
        </label>
      )}
      <p role="alert" className="text-sm text-red-700">{wrong || problem}</p>
    </div>
  );
}

function FieldInput({ field: f, id, value, problem, onChange, onExpired }: { field: Field; id: string; value: Item[string]; problem?: string; onChange: (v: Item[string]) => void; onExpired: () => void }) {
  const said = { "aria-invalid": !!problem, "aria-describedby": [f.help && `${id}-help`, problem && `${id}-problem`].filter(Boolean).join(" ") || undefined };
  const extra = (
    <>
      {f.help && <span id={`${id}-help`} className="block text-sm text-slate-600">{f.help}</span>}
      {problem && f.type !== "image" && <span id={`${id}-problem`} className="mt-1 block text-sm font-medium text-red-700">{problem}</span>}
    </>
  );
  if (f.type === "yesno") {
    return <div><label className="flex min-h-11 items-center gap-3"><input id={id} type="checkbox" className="size-5" checked={value === true} onChange={(e) => onChange(e.target.checked)} />{f.label}</label>{extra}</div>;
  }
  if (f.type === "image") {
    return <div><span className="font-medium">{f.label}</span>{f.help && <span className="block text-sm text-slate-600">{f.help}</span>}<PictureField id={id} value={value as Picture | null} problem={problem} onChange={onChange} onExpired={onExpired} /></div>;
  }
  const text = String(value ?? "");
  return (
    <div>
      <label htmlFor={id} className="font-medium">{f.label}{!f.required && f.type !== "number" && f.type !== "choice" && <span className="font-normal text-slate-600"> (optional)</span>}</label>
      {f.type === "long" ? <textarea id={id} className={box} rows={Math.min(12, Math.max(3, Math.ceil(text.length / 60)))} value={text} {...said} onChange={(e) => onChange(e.target.value)} />
        : f.type === "choice" ? <select id={id} className={box} value={text} {...said} onChange={(e) => onChange(e.target.value)}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
        : <input id={id} className={box} type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} step="any" value={text} {...said} onChange={(e) => onChange(e.target.value)} />}
      {extra}
    </div>
  );
}

export default function ContentEditor({ part, saved, onSaved, onDirty, onExpired }: { part: Part; saved: Saved; onSaved: (s: Saved) => void; onDirty: (d: boolean) => void; onExpired: () => void }) {
  const [rows, setRows] = useState<Row[]>(() => rowsOf(part, saved.data));
  const [dirty, setDirtyState] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<Problems>({});
  const [note, setNote] = useState<{ kind: "good" | "bad"; text: string } | null>(null);
  const [history, setHistory] = useState<Old[] | null>(null);
  const toFocus = useRef("");
  const many = part.kind === "list";

  const setDirty = (d: boolean) => { setDirtyState(d); onDirty(d); };
  const change = (next: Row[]) => { setRows(next); setDirty(true); setNote(null); };
  const nameOf = (item: Item, i: number) => (part.kind === "list" && String(item[part.title] ?? "").trim()) || `New ${part.kind === "list" ? part.one : ""} ${i + 1}`;

  // After "Check the marked fields", go to the first one, or to a newly added item.
  useEffect(() => {
    if (!toFocus.current) return;
    document.getElementById(toFocus.current)?.focus();
    toFocus.current = "";
  }, [rows]);

  const move = (i: number, by: number) => {
    const next = [...rows];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    change(next);
  };
  const add = () => {
    const row = { id: nextId++, item: emptyItem(part), open: true };
    toFocus.current = `f-${row.id}-${part.fields[0].key}`;
    change([...rows, row]);
  };
  const remove = (i: number) => {
    if (window.confirm(`Remove "${nameOf(rows[i].item, i)}"? It disappears from the site when you save. You can still bring it back under Earlier versions.`)) change(rows.filter((_, k) => k !== i));
  };
  const show = (p: Problems) => {
    setProblems(p);
    const first = Object.keys(p).find(Boolean);
    if (!first) return;
    const [i, key] = many ? [Number(first.split(".")[0]), first.slice(first.indexOf(".") + 1)] : [0, first];
    if (rows[i]) toFocus.current = `f-${rows[i].id}-${key}`;
    setRows(rows.map((r, k) => (Object.keys(p).some((x) => many && x.startsWith(`${k}.`)) ? { ...r, open: true } : { ...r })));
  };

  const save = async () => {
    const data = many ? rows.map((r) => r.item) : rows[0].item;
    const check = checkPart(part, data);
    if (Object.keys(check.problems).length) { show(check.problems); setNote({ kind: "bad", text: check.problems[""] || "Please check the marked fields. Nothing is saved yet." }); return; }
    setBusy(true);
    const r = await call("PUT", `content/${part.key}`, { data: check.data, version: saved.version });
    setBusy(false);
    if (r.ok) {
      setProblems({}); setDirty(false); setHistory(null);
      onSaved({ data: r.data as Item, version: Number(r.version), at: String(r.at), by: String(r.by) });
      setNote({ kind: "good", text: "Saved. It's on the site now." });
    } else {
      if (r.status === 401) onExpired();
      if (r.problems) show(r.problems as Problems);
      setNote({ kind: "bad", text: r.status === 401 ? "You were signed out. Sign in again, then press Save: your changes are still here." : r.error ?? "" });
    }
  };
  const older = async () => {
    if (history) { setHistory(null); return; }
    const r = await call("GET", `history/${part.key}`);
    if (r.status === 401) onExpired();
    if (r.ok) setHistory(r.history as Old[]); else setNote({ kind: "bad", text: r.error ?? "" });
  };

  return (
    <div>
      <h2 className="text-2xl font-semibold">{part.label}</h2>
      {part.help && <p className="mt-1 text-slate-600">{part.help}</p>}
      {saved.at && <p className="mt-1 text-sm text-slate-600">Last saved {when(saved.at)} by {saved.by}</p>}

      <div className="mt-6 grid gap-4">
        {rows.map((row, i) => {
          const fields = part.fields.map((f) => (
            <FieldInput key={f.key} field={f} id={`f-${row.id}-${f.key}`} value={row.item[f.key]} problem={problems[many ? `${i}.${f.key}` : f.key]} onExpired={onExpired}
              onChange={(v) => { change(rows.map((r) => (r.id === row.id ? { ...r, item: { ...r.item, [f.key]: v } } : r))); setProblems((p) => ({ ...p, [many ? `${i}.${f.key}` : f.key]: "" })); }} />
          ));
          if (!many) return <div key={row.id} className="grid gap-5">{fields}</div>;
          const name = nameOf(row.item, i);
          return (
            <section key={row.id} aria-label={name} className="rounded-lg border border-slate-300 bg-white">
              <div className="flex flex-wrap items-center gap-1 p-2">
                <button type="button" aria-expanded={row.open} className="min-h-11 min-w-0 flex-1 basis-full px-2 text-left font-medium sm:basis-0" onClick={() => setRows(rows.map((r) => (r.id === row.id ? { ...r, open: !r.open } : r)))}>
                  <span aria-hidden="true">{row.open ? "▾ " : "▸ "}</span>{name}
                </button>
                <button type="button" className={plain} disabled={i === 0} aria-label={`Move ${name} up`} onClick={() => move(i, -1)}>↑</button>
                <button type="button" className={plain} disabled={i === rows.length - 1} aria-label={`Move ${name} down`} onClick={() => move(i, 1)}>↓</button>
                <button type="button" className={danger} aria-label={`Remove ${name}`} onClick={() => remove(i)}>Remove</button>
              </div>
              {row.open && <div className="grid gap-5 border-t border-slate-200 p-4">{fields}</div>}
            </section>
          );
        })}
        {many && (rows.length < part.max
          ? <button type="button" className={`${plain} justify-self-start`} onClick={add}>+ Add a {part.one}</button>
          : <p className="text-sm text-slate-600">That&apos;s the most that fits here ({part.max}).</p>)}
      </div>

      <div className="sticky bottom-0 mt-6 border-t border-slate-300 bg-slate-50 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div role="status">{note && <Note kind={note.kind}>{note.text}</Note>}</div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className={main} disabled={!dirty || busy} onClick={save}>{busy ? "Saving..." : "Save"}</button>
          {dirty && <button type="button" className={plain} disabled={busy} onClick={() => { if (window.confirm("Throw away the changes you haven't saved?")) { setRows(rowsOf(part, saved.data)); setProblems({}); setDirty(false); setNote(null); } }}>Undo changes</button>}
          {dirty && <span className="text-sm text-slate-600">Not saved yet</span>}
        </div>
      </div>

      <div className="mt-6">
        <button type="button" className={plain} aria-expanded={!!history} onClick={older}>Earlier versions</button>
        {history && (history.length === 0 ? <p className="mt-3 text-slate-600">Nothing yet. Each time you save, the version before it is kept here.</p> : (
          <ul className="mt-3 grid gap-2">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-3 rounded-md border border-slate-300 bg-white p-3">
                <span className="flex-1">{when(h.at) || "Before the first change"}{h.by && `, ${h.by}`}{Array.isArray(h.data) && ` (${h.data.length})`}</span>
                <button type="button" className={plain} onClick={() => { change(rowsOf(part, h.data)); setProblems({}); setHistory(null); setNote({ kind: "good", text: "Here is the earlier version. Look it over, then press Save to put it on the site." }); }}>Bring back</button>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
