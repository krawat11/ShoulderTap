"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";
import { Icons as I } from "./Icons";
import { INDUSTRIES, ROLES_LIST, COUNTRIES, SIZES, formatDate } from "./constants";
import { useApi, apiPost, apiPut, apiDelete, apiUpload } from "./hooks";

/* ── Types ── */
interface Template { id: number; name: string; subject: string; body: string; is_active: number; }
interface SentEmail { id: number; recipient_email: string; company: string; subject: string; status: string; opened: number; sent_at: string; }
interface CVUpload { id: number; filename: string; filesize: number; is_current: number; uploaded_at: string; }
interface GenieSample { id: number; filename: string; filesize: number; word_count: number; uploaded_at: string; }
interface Recipient { email: string; company: string; role: string; hm: string; }
interface SpyResult { company: string; email: string; desc: string; }

/* ── Toast ── */
function Toast({ msg, onDone }: { msg: string; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 3200); return () => clearTimeout(t); }, [onDone]);
  return <div className="toast">{msg}</div>;
}

/* ── Popup ── */
function Popup({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className={`popup${wide ? " w" : ""}`} onClick={e => e.stopPropagation()}>
        <div className="popup-head"><h3>{title}</h3><button className="bi" onClick={onClose}><I.X /></button></div>
        <div className="popup-body">{children}</div>
      </div>
    </div>
  );
}

/* ── Empty State ── */
function EmptyState({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="empty-hero">
      <div className="empty-icon">{icon}</div>
      <h3 className="empty-title">{title}</h3>
      <p className="empty-desc">{desc}</p>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB: Dashboard
   ═══════════════════════════════════════════════ */
function DashboardTab({ sentLog, onNav }: { sentLog: SentEmail[]; onNav: (t: string) => void }) {
  const [pop, setPop] = useState<string | null>(null);

  if (sentLog.length === 0) {
    return (
      <div className="fi">
        <div className="welcome-card"><div className="welcome-inner">
          <h3>Welcome to ShoulderTap</h3>
          <p>Your cold outreach campaign starts here. Follow these steps to send your first batch.</p>
          <div className="steps-grid">
            {[
              { n: "1", t: "Upload your CV", d: "Attached to every outgoing email", tab: "cv", icon: <I.CV /> },
              { n: "2", t: "Set up templates", d: "Customise your email template", tab: "templates", icon: <I.Template /> },
              { n: "3", t: "Find companies", d: "Use Spy to discover targets", tab: "spy", icon: <I.Spy /> },
              { n: "4", t: "Launch emails", d: "Review and send from LaunchPad", tab: "launchpad", icon: <I.Launch /> },
            ].map((s, i) => (
              <div key={i} className="step-card" onClick={() => onNav(s.tab)} style={{ animationDelay: `${i * 80}ms` }}>
                <div className="step-num">{s.n}</div>
                <div className="step-icon">{s.icon}</div>
                <div className="step-title">{s.t}</div>
                <div className="step-desc">{s.d}</div>
              </div>
            ))}
          </div>
        </div></div>
      </div>
    );
  }

  const delivered = sentLog.filter(e => e.status === "delivered");
  const opened = sentLog.filter(e => e.opened);
  const weekAgo = Date.now() - 7 * 86400000;
  const thisWeek = sentLog.filter(e => new Date(e.sent_at).getTime() > weekAgo);
  const openRate = delivered.length > 0 ? Math.round((opened.length / delivered.length) * 100) : 0;

  return (
    <div className="fi">
      <div className="mg">
        {[
          { k: "total", lb: "Total Sent", v: sentLog.length, ch: `${sentLog.length} all time`, u: true },
          { k: "week", lb: "This Week", v: thisWeek.length, ch: thisWeek.length > 0 ? "Active" : "No sends", u: thisWeek.length > 0 },
          { k: "open", lb: "Open Rate", v: `${openRate}%`, ch: `${opened.length} of ${delivered.length}`, u: false },
          { k: "bounce", lb: "Bounced", v: sentLog.filter(e => e.status === "bounced").length, ch: "Check your addresses", u: false },
        ].map((m, i) => (
          <div key={m.k} className="mc" style={{ animationDelay: `${i * 60}ms` }} onClick={() => m.k === "total" && setPop("total")}>
            <div className="mc-lb">{m.lb}</div>
            <div className="mc-val">{m.v}</div>
            <div className={`mc-ch${m.u ? " up" : ""}`}>{m.ch}</div>
          </div>
        ))}
      </div>
      {pop === "total" && (
        <Popup title="All Sent Emails" onClose={() => setPop(null)}>
          <div className="pl">{sentLog.map(e => (
            <div key={e.id} className="pr">
              <div className="pr-top"><span className="pr-co">{e.company || e.recipient_email}</span><span className={`sp ${e.status}`}>{e.status}</span></div>
              <div className="pr-bot"><span className="pr-em">{e.recipient_email}</span><span className="pr-tm">{formatDate(e.sent_at)}</span></div>
            </div>
          ))}</div>
        </Popup>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB: Templates
   ═══════════════════════════════════════════════ */
function TemplatesTab({ toast }: { toast: (m: string) => void }) {
  const { data: tpls, refetch } = useApi<Template[]>("/api/templates");
  const [ed, setEd] = useState<number | null>(null);
  const [f, setF] = useState({ name: "", subject: "", body: "" });

  const hl = (t: string) => t.replace(/\{([^}]+)\}/g, '<span class="vh">{$1}</span>');

  const open = (t: Template) => { setF({ name: t.name, subject: t.subject, body: t.body }); setEd(t.id); };

  const save = async () => {
    if (!ed) return;
    await apiPut("/api/templates", { id: ed, ...f });
    setEd(null);
    refetch();
    toast("Template saved");
  };

  const addNew = async () => {
    const t = await apiPost("/api/templates", { name: "New Template", subject: "{Your Name} — {Company}", body: "Dear {Hiring Manager},\n\n\n\nBest regards,\n{Your Name}" });
    refetch();
    open(t);
  };

  const setActive = async (id: number) => {
    await apiPut("/api/templates", { id, is_active: 1 });
    refetch();
    toast("Template set as active");
  };

  const del = async (id: number) => {
    await apiDelete(`/api/templates?id=${id}`);
    refetch();
    toast("Template deleted");
  };

  if (!tpls) return <div className="fi"><div className="loading-spinner" /></div>;

  return (
    <div className="fi">
      <div className="tg">
        {tpls.map((t, i) => (
          <div key={t.id} className={`tc${t.is_active ? " act" : ""}`} style={{ animationDelay: `${i * 60}ms` }}>
            {t.is_active === 1 && <div className="tb">Active</div>}
            <div className="tn">{t.name}</div>
            <div className="ts" dangerouslySetInnerHTML={{ __html: hl(t.subject) }} />
            <div className="tp">{t.body}</div>
            <div className="ta">
              <button className="btn sm" onClick={() => open(t)}>Edit</button>
              {!t.is_active ? <button className="btn sm pri" onClick={() => setActive(t.id)}>Set Active</button> : <span className="tal">✓ In use</span>}
              {!t.is_active && <button className="bi sm" onClick={() => del(t.id)}><I.Trash /></button>}
            </div>
          </div>
        ))}
        <div className="tc ntc" onClick={addNew}><I.Plus /><span>New Template</span></div>
      </div>
      {ed !== null && (
        <Popup title="Edit Template" onClose={() => setEd(null)} wide>
          <div className="ig"><label className="il">Name</label><input className="ip" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></div>
          <div className="ig"><label className="il">Subject Line</label><input className="ip" value={f.subject} onChange={e => setF({ ...f, subject: e.target.value })} /></div>
          <div className="ig"><label className="il">Body</label><textarea className="ip" rows={10} value={f.body} onChange={e => setF({ ...f, body: e.target.value })} /></div>
          <p className="vhint">Variables: <span className="vh">{"{Company}"}</span> <span className="vh">{"{Hiring Manager}"}</span> <span className="vh">{"{Your Name}"}</span> <span className="vh">{"{Industry}"}</span> <span className="vh">{"{Role}"}</span></p>
          <div className="ma"><button className="btn" onClick={() => setEd(null)}>Cancel</button><button className="btn pri" onClick={save}>Save Changes</button></div>
        </Popup>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB: CV Upload
   ═══════════════════════════════════════════════ */
function CVTab({ toast }: { toast: (m: string) => void }) {
  const { data: ups, refetch } = useApi<CVUpload[]>("/api/cv");
  const [dr, setDr] = useState(false);
  const [uploading, setUploading] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  const handleFile = async (f: File | undefined) => {
    if (!f) return;
    setUploading(true);
    try {
      await apiUpload("/api/cv", f);
      refetch();
      toast("CV uploaded");
    } catch (e: any) {
      toast(e.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fi">
      <div className={`dz${dr ? " dzo" : ""}`} onClick={() => ref.current?.click()}
        onDragOver={e => { e.preventDefault(); setDr(true); }} onDragLeave={() => setDr(false)}
        onDrop={e => { e.preventDefault(); setDr(false); handleFile(e.dataTransfer.files[0]); }}>
        <div className="dzi"><I.CV /></div>
        <div className="dzt">{uploading ? "Uploading..." : "Drop your CV here or click to browse"}</div>
        <div className="dzh">PDF, DOCX — Max 10MB · Attached to every outgoing email</div>
        <input ref={ref} type="file" accept=".pdf,.docx,.doc" style={{ display: "none" }} onChange={e => handleFile(e.target.files?.[0])} />
      </div>
      {ups && ups.length > 0 && (
        <div className="ul">
          <div className="sec-h" style={{ padding: "18px 0 10px", border: "none" }}><span className="sec-t">Upload History</span></div>
          {ups.map((u, i) => (
            <div key={u.id} className={`lr${u.is_current ? " lrc" : ""}`} style={{ animationDelay: `${i * 40}ms` }}>
              <div className="lrn"><I.File />{u.filename}{u.is_current === 1 && <span className="cb">Current</span>}</div>
              <div className="lrt">{formatDate(u.uploaded_at)}</div>
            </div>
          ))}
        </div>
      )}
      {ups && ups.length === 0 && (
        <div style={{ textAlign: "center", padding: "32px 0", color: "var(--t3)", fontSize: 13 }}>
          No CV uploaded yet. Upload one to attach it to every outgoing email.
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB: Spy
   ═══════════════════════════════════════════════ */
function SpyTab({ onImport, sentEmails }: { onImport: (items: SpyResult[]) => void; sentEmails: Set<string> }) {
  const [ind, setInd] = useState(""); const [role, setRole] = useState(""); const [co, setCo] = useState("");
  const [sz, setSz] = useState<string[]>([]); const [nt, setNt] = useState("");
  const [res, setRes] = useState<SpyResult[] | null>(null); const [sc, setSc] = useState(false);
  const [sel, setSel] = useState<Set<number>>(new Set());

  const ts = (s: string) => setSz(p => p.includes(s) ? p.filter(x => x !== s) : [...p, s]);
  const tsl = (i: number) => setSel(p => { const n = new Set(p); n.has(i) ? n.delete(i) : n.add(i); return n; });
  const sa = () => { if (sel.size === res?.length) setSel(new Set()); else setSel(new Set(res!.map((_, i) => i))); };

  const go = () => {
    setSc(true); setRes(null); setSel(new Set());
    // Simulated — in production, replace with an API call to your AI backend
    setTimeout(() => {
      setRes([
        { company: "Dyson Robotics", email: "careers@dysonrobotics.com", desc: "Consumer robotics division developing autonomous cleaning and home robots." },
        { company: "Arrival", email: "talent@arrival.com", desc: "EV manufacturer using micro-factories and composite materials for commercial vehicles." },
        { company: "Ocado Technology", email: "recruitment@ocadogroup.com", desc: "Warehouse automation pioneer building robotic fulfilment systems." },
        { company: "CMR Surgical", email: "hr@cmrsurgical.com", desc: "Surgical robotics company behind the Versius system." },
        { company: "Automata", email: "hello@automata.tech", desc: "Lab automation startup making affordable benchtop robotic arms." },
        { company: "Karakuri", email: "jobs@karakuri.com", desc: "Food robotics company automating meal preparation." },
        { company: "Wayve", email: "careers@wayve.ai", desc: "AI-first autonomous driving using end-to-end deep learning." },
        { company: "Riverlane", email: "hr@riverlane.com", desc: "Quantum computing error correction." },
      ]);
      setSc(false);
    }, 2500);
  };

  return (
    <div className="fi">
      <div className="sf">
        <div className="ig"><label className="il">Industry</label><select className="ip" value={ind} onChange={e => setInd(e.target.value)}><option value="">Select industry...</option>{INDUSTRIES.map(x => <option key={x}>{x}</option>)}</select></div>
        <div className="ig"><label className="il">Role</label><select className="ip" value={role} onChange={e => setRole(e.target.value)}><option value="">Select role...</option>{ROLES_LIST.map(x => <option key={x}>{x}</option>)}</select></div>
        <div className="ig"><label className="il">Location</label><select className="ip" value={co} onChange={e => setCo(e.target.value)}><option value="">Select country...</option>{COUNTRIES.map(x => <option key={x}>{x}</option>)}</select></div>
        <div className="ig"><label className="il">Company Size</label><div className="prow">{SIZES.map(s => <div key={s.l} className={`pill${sz.includes(s.l) ? " pa" : ""}`} onClick={() => ts(s.l)}>{s.l}<span className="psub">{s.d}</span></div>)}</div></div>
      </div>
      <div className="ig"><label className="il">Additional Requests <span style={{ opacity: .5 }}>(optional)</span></label><textarea className="ip" rows={3} placeholder="e.g. 'Companies working on quadruped robots'" value={nt} onChange={e => setNt(e.target.value)} /></div>
      <button className="btn pri" onClick={go} disabled={sc || (!ind && !role)}><I.Spy /> {sc ? "Scanning..." : "Find Companies"}</button>
      {sc && <div className="scan"><div className="spinner" /><div className="scant">Agent is searching for matching companies...</div></div>}
      {res && (
        <div className="sr">
          <div className="srh"><span className="src">{res.length} companies found</span><div style={{ display: "flex", gap: 8 }}>
            <button className="btn sm" onClick={sa}>{sel.size === res.length ? "Deselect All" : "Select All"}</button>
            <button className="btn sm pri" onClick={() => onImport(res.filter((_, i) => sel.has(i)))} disabled={sel.size === 0}><I.Import /> Import {sel.size} to LaunchPad</button>
          </div></div>
          {res.map((r, i) => {
            const already = sentEmails.has(r.email.toLowerCase());
            return (
              <div key={i} className={`srow${sel.has(i) ? " ssel" : ""}${already ? " srow-sent" : ""}`}
                onClick={() => !already && tsl(i)} style={{ animationDelay: `${i * 40}ms`, cursor: already ? "not-allowed" : "pointer" }}>
                <div className={`schk${sel.has(i) ? " son" : ""}${already ? " sdis" : ""}`}>{(sel.has(i) || already) && <I.Check />}</div>
                <div className="sinfo"><h4>{r.company}{already && <span className="sent-badge">Already contacted</span>}</h4><div className="sem">{r.email}</div><div className="sde">{r.desc}</div></div>
              </div>
            );
          })}
          <div className="sw"><I.Warn /> AI-generated results may contain inaccuracies. Please verify email addresses before sending.</div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB: Genie
   ═══════════════════════════════════════════════ */
function GenieTab({ toast }: { toast: (m: string) => void }) {
  const { data: files, refetch } = useApi<GenieSample[]>("/api/genie");
  const [dr, setDr] = useState(false);
  const [uploading, setUploading] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  const handleFile = async (f: File | undefined) => {
    if (!f) return;
    setUploading(true);
    try {
      await apiUpload("/api/genie", f);
      refetch();
      toast("Sample uploaded");
    } catch (e: any) {
      toast(e.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const total = files?.reduce((s, f) => s + f.word_count, 0) || 0;
  const mx = 5000;
  const pct = Math.min((total / mx) * 100, 100);
  const lv = pct < 20 ? "low" : pct < 50 ? "medium" : pct < 80 ? "high" : "strong";
  const ll: Record<string, string> = { low: "Developing", medium: "Forming", high: "Established", strong: "Strong" };

  return (
    <div className="fi">
      <p className="gi">Upload samples of your writing — cover letters, emails, personal statements — to teach the AI your personal style.</p>
      <div className={`dz${dr ? " dzo" : ""}`} onClick={() => ref.current?.click()}
        onDragOver={e => { e.preventDefault(); setDr(true); }} onDragLeave={() => setDr(false)}
        onDrop={e => { e.preventDefault(); setDr(false); handleFile(e.dataTransfer.files[0]); }}>
        <div className="dzi"><I.Genie /></div>
        <div className="dzt">{uploading ? "Uploading..." : "Drop writing samples here"}</div>
        <div className="dzh">PDF, DOCX, TXT, MD — Your data trains your voice</div>
        <input ref={ref} type="file" accept=".pdf,.docx,.doc,.txt,.md" style={{ display: "none" }} onChange={e => handleFile(e.target.files?.[0])} />
      </div>
      {files && files.length > 0 && (
        <>
          <div className="gm">
            <div className="gmh"><span>Training Data</span><span className="gmc">{total.toLocaleString()} / {mx.toLocaleString()} words</span></div>
            <div className="gmbg"><div className="gmf" style={{ width: `${pct}%` }} /></div>
            <div className="gvr"><span className="gvl">Voice Strength:</span><span className={`gvv ${lv}`}>{ll[lv]}</span></div>
          </div>
          <div className="gfs">
            <div className="sec-h" style={{ padding: "18px 0 10px", border: "none" }}><span className="sec-t">Uploaded Samples</span><span className="sec-sub">{files.length} files</span></div>
            {files.map((f, i) => (
              <div key={f.id} className="gfr" style={{ animationDelay: `${i * 40}ms` }}>
                <div className="gfn"><I.File />{f.filename}</div>
                <div className="gfm"><span>{f.word_count} words</span><span>{Math.round(f.filesize / 1024)} KB</span>
                  <button className="bi sm" onClick={async () => { await apiDelete(`/api/genie?id=${f.id}`); refetch(); }}><I.Trash /></button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      {files && files.length === 0 && (
        <div style={{ textAlign: "center", padding: "32px 0", color: "var(--t3)", fontSize: 13 }}>
          No writing samples yet. Upload some to start training your voice profile.
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB: LaunchPad
   ═══════════════════════════════════════════════ */
function LaunchPadTab({ recipients: recs, setRecipients: setR, sentEmails, toast, cvReady }: {
  recipients: Recipient[]; setRecipients: (r: Recipient[] | ((p: Recipient[]) => Recipient[])) => void;
  sentEmails: Set<string>; toast: (m: string) => void; cvReady: boolean;
}) {
  const [subj, setSubj] = useState("Graduate — Open to Opportunities at {Company}");
  const [pers, setPers] = useState("medium");
  const [pi, setPi] = useState(0);
  const [sending, setSending] = useState(false);

  const add = () => setR(p => [...p, { email: "", company: "", role: "", hm: "" }]);
  const upd = (i: number, k: string, v: string) => setR(p => p.map((r, j) => j === i ? { ...r, [k]: v } : r));
  const rm = (i: number) => { setR(p => p.filter((_, j) => j !== i)); if (pi >= recs.length - 1) setPi(Math.max(0, recs.length - 2)); };

  const emails = recs.map(r => r.email.toLowerCase().trim()).filter(Boolean);
  const queueDupes = new Set(emails.filter((e, i) => emails.indexOf(e) !== i));
  const sentDupes = new Set(emails.filter(e => sentEmails.has(e)));
  const allDupes = new Set([...queueDupes, ...sentDupes]);
  const validCount = recs.filter(r => r.email && !allDupes.has(r.email.toLowerCase().trim())).length;

  const r = recs[pi] || recs[0];
  const cn = r?.company || "{Company}";
  const hasTpl = true;
  const hasR = recs.length > 0 && recs.some(r => r.email);
  const can = hasTpl && hasR && !sending;

  const launch = async () => {
    setSending(true);
    try {
      const validRecs = recs.filter(r => r.email && !allDupes.has(r.email.toLowerCase().trim()));
      const result = await apiPost("/api/emails/send", { recipients: validRecs, subject: subj, bodyTemplate: "Dear {Hiring Manager},\n\nI'm a graduate currently seeking opportunities where I can contribute to a team pushing the boundaries of engineering and design.\n\nAfter closely following {Company}'s work, I'm excited by the prospect of bringing my skills to your team.\n\nI've attached my CV for your review and would welcome the chance to discuss how I might contribute.\n\nBest regards,\n{Your Name}" });
      toast(`${result.summary.sent} sent, ${result.summary.skipped} skipped, ${result.summary.failed} failed`);
      setR([]);
    } catch (e: any) {
      toast(e.message || "Send failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fi">
      <div className="lpt">
        <button className="btn sm" onClick={add}><I.Plus /> Add Recipient</button>
        {recs.length > 0 && <button className="btn sm dng" onClick={() => setR([])}>Clear All</button>}
        <div className="lpm">
          <span className="lpc">{recs.length} queued</span>
          {queueDupes.size > 0 && <span className="lpd"><I.Warn /> {queueDupes.size} duplicate{queueDupes.size > 1 ? "s" : ""}</span>}
          {sentDupes.size > 0 && <span className="lpd lpd-sent"><I.Warn /> {sentDupes.size} already contacted</span>}
        </div>
      </div>
      {recs.length > 0 ? (
        <div className="lptb">
          <div className="lphr"><span>#</span><span>Email *</span><span>Company *</span><span>Role / Dept</span><span>Hiring Mgr</span><span></span></div>
          {recs.map((r, i) => {
            const em = r.email.toLowerCase().trim();
            const isDupe = em && emails.indexOf(em) !== i;
            const isSent = em && sentEmails.has(em);
            return (
              <div key={i} className={`lpr${isDupe || isSent ? " lpdup" : ""}`} style={{ animationDelay: `${i * 30}ms` }}>
                <span className="lpn">{i + 1}</span>
                <div style={{ position: "relative", width: "100%" }}>
                  <input className="lpi" placeholder="email@company.com" value={r.email} onChange={e => upd(i, "email", e.target.value)} />
                  {isSent && <div className="lpi-flag">Already sent</div>}
                  {isDupe && !isSent && <div className="lpi-flag">Duplicate</div>}
                </div>
                <input className="lpi" placeholder="Company name" value={r.company} onChange={e => upd(i, "company", e.target.value)} />
                <input className="lpi" placeholder="Role / dept" value={r.role} onChange={e => upd(i, "role", e.target.value)} />
                <input className="lpi" placeholder="Hiring mgr" value={r.hm} onChange={e => upd(i, "hm", e.target.value)} />
                <button className="bi sm" onClick={() => rm(i)}><I.X /></button>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={<I.Launch />} title="No recipients yet" desc="Add manually or import from Spy to get started." />
      )}
      <div className="lpcfg">
        <div className="ig" style={{ marginBottom: 0 }}><label className="il">Subject Line</label><input className="ip" value={subj} onChange={e => setSubj(e.target.value)} /></div>
        <div className="ig" style={{ marginBottom: 0 }}><label className="il">Personalisation</label><select className="ip" value={pers} onChange={e => setPers(e.target.value)}>
          <option value="none">None — same email for all</option>
          <option value="low">Low — swap company name only</option>
          <option value="medium">Medium — adapt for company + role</option>
          <option value="high">High — fully tailored per recipient</option>
        </select></div>
      </div>
      <div className="lf">
        <div className="ck">
          <div className={`cki ${hasTpl ? "ok" : "no"}`}>{hasTpl ? <I.Check /> : <I.X />} Template selected</div>
          <div className={`cki ${cvReady ? "ok" : "no"}`}>{cvReady ? <I.Check /> : <I.X />} CV attached</div>
          <div className={`cki ${hasR ? "ok" : "no"}`}>{hasR ? <I.Check /> : <I.X />} Recipients added</div>
          {allDupes.size > 0 && <div className="cki no"><I.Warn /> {allDupes.size} will be skipped</div>}
        </div>
        <button className="lbtn" disabled={!can || validCount === 0} onClick={launch}>
          <I.Send /> {sending ? "Sending..." : `Launch ${validCount} Email${validCount !== 1 ? "s" : ""}`}
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB: Sent Log
   ═══════════════════════════════════════════════ */
function SentLogTab({ sentLog }: { sentLog: SentEmail[] }) {
  if (sentLog.length === 0) return <div className="fi"><EmptyState icon={<I.Log />} title="No emails sent yet" desc="Launch your first campaign from the LaunchPad." /></div>;
  return (
    <div className="fi"><div className="sec"><div className="sec-b" style={{ padding: 0 }}>
      <div className="slhr"><span>Recipient</span><span>Company</span><span>Subject</span><span>Status</span><span>Date</span></div>
      {sentLog.map((e, i) => (
        <div key={e.id} className="sldr" style={{ animationDelay: `${i * 40}ms` }}>
          <span className="sle">{e.recipient_email}</span><span>{e.company}</span><span className="sls">{e.subject}</span>
          <span><span className={`sp ${e.status}`}>{e.status}</span></span><span className="sld">{formatDate(e.sent_at)}</span>
        </div>
      ))}
    </div></div></div>
  );
}

/* ═══════════════════════════════════════════════
   TAB: Settings
   ═══════════════════════════════════════════════ */
function SettingsTab({ session, toast }: { session: Session; toast: (m: string) => void }) {
  const { data: user, refetch } = useApi<any>("/api/settings");
  const [s, setS] = useState({ nm: "", em: "", sg: "", rt: "", to: true, af: false, sd: true, dl: "25" });
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (user) {
      setS({
        nm: user.name || "",
        em: user.email || "",
        sg: user.signature || "",
        rt: user.reply_to || "",
        to: !!user.track_opens,
        af: !!user.auto_followup,
        sd: !!user.random_delay,
        dl: String(user.daily_limit || 25),
      });
    }
  }, [user]);

  const save = async () => {
    await apiPut("/api/settings", {
      name: s.nm, signature: s.sg, reply_to: s.rt,
      track_opens: s.to ? 1 : 0, auto_followup: s.af ? 1 : 0,
      random_delay: s.sd ? 1 : 0, daily_limit: parseInt(s.dl) || 25,
    });
    setDirty(false);
    refetch();
    toast("Settings saved");
  };

  const upd = (patch: Partial<typeof s>) => { setS(p => ({ ...p, ...patch })); setDirty(true); };

  return (
    <div className="fi"><div className="stg">
      <div className="stc"><h3>Sender Profile</h3>
        <div className="ig"><label className="il">Full Name</label><input className="ip" value={s.nm} onChange={e => upd({ nm: e.target.value })} /></div>
        <div className="ig"><label className="il">Email Address</label><input className="ip" value={s.em} disabled style={{ opacity: .6 }} /></div>
        <div className="ig"><label className="il">Reply-To <span style={{ opacity: .5 }}>(optional)</span></label><input className="ip" placeholder="Different reply address..." value={s.rt} onChange={e => upd({ rt: e.target.value })} /></div>
        <div className="ig" style={{ marginBottom: 0 }}><label className="il">Signature</label><textarea className="ip" rows={3} value={s.sg} onChange={e => upd({ sg: e.target.value })} /></div>
      </div>
      <div className="stc"><h3>Sending Preferences</h3>
        <div className="tr"><label>Track email opens</label><button className={`tg${s.to ? " on" : ""}`} onClick={() => upd({ to: !s.to })}><div className="tk" /></button></div>
        <div className="tr"><label>Auto follow-up (3 days)</label><button className={`tg${s.af ? " on" : ""}`} onClick={() => upd({ af: !s.af })}><div className="tk" /></button></div>
        <div className="tr"><label>Random send delay (1–5 min)</label><button className={`tg${s.sd ? " on" : ""}`} onClick={() => upd({ sd: !s.sd })}><div className="tk" /></button></div>
        <div className="ig" style={{ marginTop: 16, marginBottom: 16 }}><label className="il">Daily Send Limit</label><input className="ip" type="number" value={s.dl} onChange={e => upd({ dl: e.target.value })} /></div>
        {dirty && <button className="btn pri" onClick={save}>Save Settings</button>}
      </div>
    </div></div>
  );
}


/* ═══════════════════════════════════════════════
   MAIN DASHBOARD SHELL
   ═══════════════════════════════════════════════ */
export default function Dashboard({ session }: { session: Session }) {
  const [tab, setTab] = useState("dashboard");
  const [recs, setRecs] = useState<Recipient[]>([]);
  const [col, setCol] = useState(false);
  const [tm, setTm] = useState<string | null>(null);

  // Fetch sent emails for duplicate checking
  const { data: sentLog, refetch: refetchSent } = useApi<SentEmail[]>("/api/emails/sent");
  const { data: cvUploads } = useApi<CVUpload[]>("/api/cv");

  const sentEmails = new Set((sentLog || []).map(e => e.recipient_email.toLowerCase().trim()));
  const cvReady = (cvUploads || []).some(c => c.is_current === 1);

  const toast = useCallback((msg: string) => setTm(msg), []);

  const imp = (items: SpyResult[]) => {
    const existingQueue = new Set(recs.map(r => r.email.toLowerCase().trim()));
    const fresh = items.filter(x => {
      const em = x.email.toLowerCase().trim();
      return !sentEmails.has(em) && !existingQueue.has(em);
    });
    const skipped = items.length - fresh.length;
    setRecs(p => [...p, ...fresh.map(x => ({ email: x.email, company: x.company, role: "", hm: "" }))]);
    setTab("launchpad");
    toast(skipped > 0 ? `${fresh.length} imported, ${skipped} skipped` : `${fresh.length} companies imported`);
  };

  // Refresh sent log when switching to dashboard or sent log
  useEffect(() => {
    if (tab === "dashboard" || tab === "sentlog") refetchSent();
  }, [tab, refetchSent]);

  const nav = [
    { id: "dashboard", l: "Dashboard", i: <I.Dashboard /> },
    { id: "templates", l: "Templates", i: <I.Template /> },
    { id: "cv", l: "CV Upload", i: <I.CV /> },
    { id: "spy", l: "Spy", i: <I.Spy /> },
    { id: "genie", l: "Genie", i: <I.Genie /> },
  ];
  const bot = [
    { id: "sentlog", l: "Sent Log", i: <I.Log /> },
    { id: "settings", l: "Settings", i: <I.Settings /> },
  ];
  const tit: Record<string, [string, string]> = {
    dashboard: ["Dashboard", "Overview of your outreach campaign"],
    templates: ["Templates", "Manage your email templates"],
    cv: ["CV Upload", "Keep your CV up to date for attachments"],
    spy: ["Spy", "AI-powered company discovery agent"],
    genie: ["Genie", "Train the AI on your writing style"],
    launchpad: ["LaunchPad", "Final review and bulk send"],
    sentlog: ["Sent Log", "History of all sent emails"],
    settings: ["Settings", "Configure your sender profile and preferences"],
  };

  return (
    <div className="app">
      <div className={`sb${col ? " sbc" : ""}`}>
        <div className="sbb">
          <div className="sbbr">
            {!col && (
              <div className="brand-row">
                <div className="logo-placeholder" />
                <div className="brand-text">
                  <h1>ShoulderTap</h1>
                  <span className="sbsub">Cold Outreach Studio</span>
                </div>
              </div>
            )}
            <button className="bi cbtn" onClick={() => setCol(!col)}><I.Menu /></button>
          </div>
        </div>
        <nav className="sbn">
          {!col && <div className="nl">Workspace</div>}
          {nav.map(n => <div key={n.id} className={`ni${tab === n.id ? " nia" : ""}`} onClick={() => setTab(n.id)} title={col ? n.l : undefined}>{n.i}{!col && <span>{n.l}</span>}</div>)}
          {!col && <div className="nl" style={{ marginTop: 8 }}>Launch</div>}
          <div className={`ni nla${tab === "launchpad" ? " nia" : ""}`} onClick={() => setTab("launchpad")} title={col ? "LaunchPad" : undefined}>
            <I.Launch />{!col && <span>LaunchPad</span>}{recs.length > 0 && <span className="nbg">{recs.length}</span>}
          </div>
        </nav>
        <div className="sbbot">
          {bot.map(n => <div key={n.id} className={`ni${tab === n.id ? " nia" : ""}`} onClick={() => setTab(n.id)} title={col ? n.l : undefined}>{n.i}{!col && <span>{n.l}</span>}</div>)}
          <div className="ni" onClick={() => signOut()} title={col ? "Sign Out" : undefined}><I.Logout />{!col && <span>Sign Out</span>}</div>
        </div>
      </div>
      <div className="mn">
        <div className="mh">
          <div><h2>{tit[tab]?.[0]}</h2><div className="ms">{tit[tab]?.[1]}</div></div>
          {!col && session.user?.name && <div className="mh-user">{session.user.image && <img src={session.user.image} className="mh-avatar" alt="" />}<span>{session.user.name}</span></div>}
        </div>
        <div className="ct">
          {tab === "dashboard" && <DashboardTab sentLog={sentLog || []} onNav={setTab} />}
          {tab === "templates" && <TemplatesTab toast={toast} />}
          {tab === "cv" && <CVTab toast={toast} />}
          {tab === "spy" && <SpyTab onImport={imp} sentEmails={sentEmails} />}
          {tab === "genie" && <GenieTab toast={toast} />}
          {tab === "launchpad" && <LaunchPadTab recipients={recs} setRecipients={setRecs} sentEmails={sentEmails} toast={toast} cvReady={cvReady} />}
          {tab === "sentlog" && <SentLogTab sentLog={sentLog || []} />}
          {tab === "settings" && <SettingsTab session={session} toast={toast} />}
        </div>
      </div>
      {tm && <Toast msg={tm} onDone={() => setTm(null)} />}
    </div>
  );
}
