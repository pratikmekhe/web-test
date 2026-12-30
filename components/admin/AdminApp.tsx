"use client";

// cinematic-web: the client's admin page. It holds no private data itself: everything comes from /api/admin after signing in.
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { admin } from "@/lib/admin-config";
import ContentEditor, { type Saved } from "./ContentEditor";
import { tabs as extraTabs } from "./extras";
import { box, call, main, Note, plain, when, type Reply } from "./ui";

type User = { name: string; email: string };
type Enquiry = { id: string; name: string; email: string; message: string; at: string };

function Card({ title, children }: { title: string; children: ReactNode }) {
  return <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center px-5 py-10"><p className="text-slate-600">{admin.siteName}</p><h1 className="text-3xl font-semibold">{title}</h1><div className="mt-6">{children}</div></main>;
}

function SignIn({ onIn, small }: { onIn: (u: User) => void; small?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ kind: "good" | "bad"; text: string } | null>(null);
  const go = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setNote(null);
    const r = await call("POST", "login", { email, password });
    setBusy(false); setPassword("");
    if (r.ok) onIn(r.user as User); else setNote({ kind: "bad", text: r.error ?? "" });
  };
  const forgot = async () => {
    if (!email.trim()) { setNote({ kind: "bad", text: "Type your email first, then press this again." }); return; }
    const r = await call("POST", "forgot", { email });
    setNote(!r.ok ? { kind: "bad", text: r.error ?? "" } : r.email ? { kind: "good", text: "If that email can sign in here, a link is on its way. It works for 30 minutes." } : { kind: "bad", text: "Please ask your web designer for a new password." });
  };
  return (
    <form onSubmit={go} className="grid gap-4">
      <label>Email<input className={box} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Password<input className={box} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <div role="alert">{note && <Note kind={note.kind}>{note.text}</Note>}</div>
      <div className="flex flex-wrap gap-2"><button className={main} disabled={busy}>{busy ? "One moment..." : "Sign in"}</button>{!small && <button type="button" className={plain} onClick={forgot}>I forgot my password</button>}</div>
    </form>
  );
}

function NewPassword({ token, onDone }: { token?: string; onDone: (text: string) => void }) { // token = from the emailed link
  const [old, setOld] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState("");
  const go = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setWrong("");
    const r = token ? await call("POST", "reset", { token, password: next }) : await call("POST", "password", { old, next });
    setBusy(false);
    if (r.ok) onDone(token ? "Your new password is set." : "Password changed. Other computers were signed out."); else setWrong(r.error ?? "");
  };
  return (
    <form onSubmit={go} className="grid max-w-md gap-4">
      {!token && <label>Current password<input className={box} type="password" autoComplete="current-password" required value={old} onChange={(e) => setOld(e.target.value)} /></label>}
      <label>New password<input className={box} type="password" autoComplete="new-password" required minLength={12} value={next} onChange={(e) => setNext(e.target.value)} aria-describedby="np-help" /></label>
      <p id="np-help" className="text-sm text-slate-600">At least 12 characters. Three or four unrelated words work well, or let your browser suggest one.</p>
      <div role="alert">{wrong && <Note kind="bad">{wrong}</Note>}</div>
      <button className={`${main} justify-self-start`} disabled={busy}>{busy ? "One moment..." : "Save new password"}</button>
    </form>
  );
}

function Enquiries({ onExpired }: { onExpired: () => void }) {
  const [page, setPage] = useState(0);
  const [got, setGot] = useState<{ list: Enquiry[]; more: boolean; error: string } | null>(null);
  useEffect(() => {
    let here = true;
    call("GET", `enquiries?page=${page}`).then((r) => {
      if (!here) return;
      if (r.status === 401) onExpired();
      setGot({ list: (r.enquiries as Enquiry[]) ?? [], more: !!r.more, error: r.ok ? "" : r.error ?? "" });
    });
    return () => { here = false; };
  }, [page, onExpired]);
  return (
    <div>
      <h2 className="text-2xl font-semibold">Messages from the website</h2>
      <div className="mt-6 grid gap-3" aria-live="polite">
        {!got ? <p>Loading...</p> : got.error ? <Note kind="bad">{got.error}</Note> : !got.list.length ? <p>No messages {page ? "here" : "yet"}.</p> : got.list.map((e) => (
          <article key={e.id} className="rounded-lg border border-slate-300 bg-white p-4">
            <p className="font-medium break-words">{e.name} <span className="font-normal text-slate-600">{when(e.at)}</span></p>
            <p className="mt-2 whitespace-pre-wrap break-words">{e.message}</p>
            <a className="mt-1 inline-flex min-h-11 items-center break-all underline underline-offset-4" href={`mailto:${encodeURIComponent(e.email)}`}>Reply to {e.email}</a>
          </article>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        {page > 0 && <button type="button" className={plain} onClick={() => setPage(page - 1)}>Newer</button>}
        {got?.more && <button type="button" className={plain} onClick={() => setPage(page + 1)}>Older</button>}
      </div>
    </div>
  );
}

export default function AdminApp() {
  const [user, setUser] = useState<User | null | "asking" | "offline" | "open">("asking");
  const [reason, setReason] = useState(""); // why the page can't open, in the server's own words; empty: no answer at all
  const [reset, setReset] = useState("");
  const [parts, setParts] = useState<Record<string, Saved> | null>(null);
  const [has, setHas] = useState<string[]>([]);
  const [tab, setTab] = useState(admin.parts[0]?.key ?? "");
  const [dirty, setDirty] = useState(false);
  const [expired, setExpired] = useState(false);
  const [note, setNote] = useState("");
  const again = useRef<HTMLDialogElement>(null);
  const onExpired = useCallback(() => setExpired(true), []);

  const load = useCallback(async () => {
    const failed = (r: Reply) => { setReason(r.status ? r.error ?? "" : ""); setUser("offline"); };
    const me = await call("GET", "me");
    if (me.status === 401) { setUser(null); return; }
    if (!me.ok) { failed(me); return; }
    const c = await call("GET", "content");
    if (!c.ok) { failed(c); return; }
    setHas(me.extras as string[]);
    setParts(c.parts as Record<string, Saved>);
    setUser(me.user as User);
  }, []);
  useEffect(() => {
    // Without https the password would cross the network readable, and the sign-in would be thrown away without a word.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows
    if (process.env.NODE_ENV === "production" && !window.isSecureContext) { setUser("open"); return; }
    const m = window.location.hash.match(/^#reset=([\w-]+)$/);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the part after # exists only in the browser
    if (m) { setReset(m[1]); history.replaceState(null, "", "/admin"); setUser(null); } else void load();
  }, [load]);
  useEffect(() => { // closing the tab with unsaved changes asks first
    if (!dirty) return;
    const stop = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stop);
    return () => window.removeEventListener("beforeunload", stop);
  }, [dirty]);
  useEffect(() => { if (expired) again.current?.showModal(); else again.current?.close(); }, [expired]);

  if (user === "asking") return <Card title="One moment...">{null}</Card>;
  if (user === "offline") return <Card title={reason ? "We can't open this page" : "We can't reach the site"}>{reason && <p>{reason}</p>}<button className={reason ? `${main} mt-4` : main} onClick={() => { setUser("asking"); void load(); }}>Try again</button></Card>;
  if (user === "open") return <Card title="This address isn't secure"><p>Your password could be read on the way. Please open the page with https:// at the front.</p><a className={`${main} mt-4`} href={`https://${window.location.hostname}/admin`}>Open the secure page</a></Card>;
  if (reset) return <Card title="Choose a new password"><NewPassword token={reset} onDone={(t) => { setReset(""); setNote(t); setUser("asking"); void load(); }} /></Card>;
  if (!user || !parts) return <Card title="Sign in">{note && <div className="mb-4"><Note kind="good">{note}</Note></div>}<SignIn onIn={() => { setNote(""); void load(); }} /></Card>;

  const go = (key: string) => {
    if (key === tab || (dirty && !window.confirm("You have changes that aren't saved. Leave without saving them?"))) return;
    setDirty(false); setNote(""); setTab(key);
  };
  const extras = extraTabs.filter((t) => has.includes(t.needs));
  const items = [...extras.map((t) => [t.key, t.label]), ...admin.parts.map((p) => [p.key, p.label]), ...(admin.enquiries ? [["~enquiries", "Messages"]] : []), ["~password", "Password"]];
  const part = admin.parts.find((p) => p.key === tab);
  const Extra = extras.find((t) => t.key === tab)?.view;
  return (
    <div className="min-h-svh">
      <header className="border-b border-slate-300 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-5 py-3">
          <p className="flex-1 font-semibold">{admin.siteName}</p>
          <a className={plain} href="/" target="_blank" rel="noopener">See the site</a>
          <button type="button" className={plain} onClick={async () => { if (dirty && !window.confirm("You have changes that aren't saved. Sign out without saving them?")) return; const r = await call("POST", "logout"); if (r.ok || r.status === 401) { setDirty(false); setUser(null); setParts(null); } else setNote(r.error ?? ""); }}>Sign out</button>
        </div>
      </header>
      <div className="mx-auto grid max-w-5xl gap-6 px-5 py-6 md:grid-cols-[13rem_1fr]">
        <nav aria-label="Parts of the site" className="flex gap-1 overflow-x-auto md:flex-col">
          {items.map(([key, label]) => (
            <button key={key} type="button" aria-current={tab === key ? "page" : undefined} onClick={() => go(key)}
              className={`min-h-11 shrink-0 rounded-md px-3 py-2 text-left whitespace-nowrap md:whitespace-normal ${tab === key ? "bg-slate-900 text-white" : "hover:bg-slate-200"}`}>{label}</button>
          ))}
        </nav>
        <main className="min-w-0">
          {note && <div className="mb-4"><Note kind="good">{note}</Note></div>}
          {part && <ContentEditor key={part.key} part={part} saved={parts[part.key]} onDirty={setDirty} onExpired={onExpired} onSaved={(s) => setParts({ ...parts, [part.key]: s })} />}
          {Extra && <Extra onExpired={onExpired} />}
          {tab === "~enquiries" && <Enquiries onExpired={onExpired} />}
          {tab === "~password" && <div><h2 className="mb-6 text-2xl font-semibold">Change your password</h2><NewPassword onDone={setNote} /></div>}
        </main>
      </div>
      {/* Signed out while editing: sign in on top of the page, so nothing typed is lost. */}
      <dialog ref={again} aria-label="Sign in again" onCancel={(e) => e.preventDefault()} className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg p-6 backdrop:bg-black/50">
        <h2 className="mb-4 text-xl font-semibold">Please sign in again</h2>
        {expired && <SignIn small onIn={(u) => { setExpired(false); if (u.email !== user.email) void load(); }} />}
      </dialog>
    </div>
  );
}
