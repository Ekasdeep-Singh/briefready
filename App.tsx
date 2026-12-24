import { useEffect, useMemo, useRef, useState } from "react"
import type { ReactNode } from "react"
import { analyze, extractDeliverables, MAX_SOURCE, presets, verifyQuote, weights } from "./brief"
import type { Span } from "./brief"
import { safeDownloadName, safeExportText } from "./export-text"

const icons = {
  brand: <><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4m-9 6 2 2 4-4"/></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></>,
  download: <><path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/></>,
  chevron: <path d="m6 9 6 6 6-6"/>,
  message: <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.6-3.2A7.5 7.5 0 1 1 20 11.5Z"/>,
  radar: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 6-6"/><circle cx="12" cy="12" r="1"/></>,
  alert: <><path d="M10.3 4.5 3 18a1 1 0 0 0 .9 1.5h16.2A1 1 0 0 0 21 18L13.7 4.5a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3h.01"/></>,
  shield: <><path d="M12 22s7-3.2 7-9V5l-7-3-7 3v8c0 5.8 7 9 7 9Z"/><path d="m9 12 2 2 4-4"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/></>,
  wallet: <><rect x="3" y="6" width="18" height="14" rx="2"/><path d="m3 8 1-3 12-2v3m5 5h-5a2 2 0 0 0 0 4h5"/></>,
  help: <><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3h.01"/></>,
  quote: <><path d="M4 5h6v7H5c0 3 1 4 3 6m6-13h6v7h-5c0 3 1 4 3 6"/></>,
  list: <path d="m3 6 1.5 1.5L7 5m-4 7 1.5 1.5L7 11m-4 7 1.5 1.5L7 17m4-11h10m-10 6h10m-10 6h10"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  arrow: <path d="M7 17 17 7M7 7h10v10"/>,
  edit: <path d="m15 5 4 4M4 20l4-.8L20 7a2.8 2.8 0 0 0-4-4L4 15l-.8 5Z"/>,
}
type IconName = keyof typeof icons
function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">{icons[name]}</svg>
}

const button = "inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60"
const outline = `${button} border border-line bg-white text-forest hover:bg-mint`
const solid = `${button} bg-forest text-white hover:bg-[#205941]`
const muted = "text-muted"
const card = "rounded-xl border border-line bg-white shadow-[0_1px_2px_#142d2210]"
const badge = "inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold leading-4"
const yes = `${badge} bg-mint text-[#20583f]`
const tbc = `${badge} bg-[#fff4db] text-[#784710]`
const gray = `${badge} bg-[#edf2ef] text-[#43574d]`
const field = "w-full min-w-0 bg-transparent text-sm leading-6 text-ink outline-offset-2 hover:bg-[#f5f8f6] focus:bg-white rounded-sm"
const riskIcons = { Timeline: "clock", Scope: "layers", Budget: "wallet" } as const
const riskColors = { Timeline: "bg-[#fff4db] text-[#784710]", Scope: "bg-[#f1edf9] text-[#594184]", Budget: "bg-mint text-[#20583f]" }
const presetNames = Object.keys(presets) as (keyof typeof presets)[]
const copyFormats = [
  { id: "markdown", label: "Markdown Brief" },
  { id: "plain", label: "Plain-Text Spec" },
  { id: "questions", label: "WhatsApp/Email Questions" },
] as const
const textNumber = new Intl.NumberFormat("en-US")
const jumpLinks = [
  { id: "source-section", label: "Source" },
  { id: "radar", label: "Radar" },
  { id: "brief", label: "Brief" },
  { id: "questions", label: "Questions" },
]

function Panel({ title, icon, aside, children, id }: { title: string; icon: IconName; aside?: ReactNode; children: ReactNode; id?: string }) {
  return <section id={id} tabIndex={id ? -1 : undefined} className={`${card}${id ? " scroll-mt-16 lg:scroll-mt-6" : ""}`}>
    <header className="flex min-h-15 flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2 sm:px-5">
      <h3 className="flex items-center gap-2.5 text-base font-bold tracking-[-.015em]"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-mint text-forest"><Icon name={icon} size={17}/></span>{title}</h3>
      {aside}
    </header>
    <div className="px-4 py-4 sm:px-5">{children}</div>
  </section>
}

function HeroArt() {
  return <svg aria-hidden="true" viewBox="0 0 310 190" fill="none" className="pointer-events-none absolute right-[27%] top-1/2 hidden w-[29%] max-w-[350px] -translate-y-1/2 lg:block">
    <defs><pattern id="brief-grid" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#8db7a1" opacity=".5"/></pattern></defs>
    <rect x="21" y="12" width="268" height="166" fill="url(#brief-grid)"/>
    <path d="M22 135c44 2 70-46 111-61 45-17 93 9 150-40M24 150c47 6 86-42 125-49 43-7 87 9 137-38" stroke="#a6cbb6" strokeDasharray="3 5"/>
    <g transform="rotate(-13 121 96)"><rect x="79" y="41" width="86" height="111" rx="10" fill="#d7ecdf" stroke="#8ab39b"/><path d="M94 63h33m-33 12h49m-49 11h39" stroke="#97bca6" strokeWidth="2" strokeLinecap="round"/></g>
    <g transform="rotate(10 161 90)"><rect x="119" y="35" width="86" height="114" rx="10" fill="#f9fffb" stroke="#87ae97"/><rect x="133" y="50" width="22" height="22" rx="5" fill="#d9efe2"/><path d="m139 61 4 4 6-8m-15 29h53m-53 11h44m-44 11h49m-49 11h32" stroke="#62987a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></g>
    <circle cx="213" cy="123" r="24" fill="#23684a" stroke="#e4f3e9" strokeWidth="4"/><path d="m203 123 7 7 13-15" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M63 41v12m-6-6h12m173 24v10m-5-5h10M67 134v8m-4-4h8" stroke="#6c9e83" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
}

type CheckItem = { id: string; text: string; done: boolean }
const oneLine = (value: string) => value.replace(/\s*\n\s*/g, " ")
const md = (value: string) => oneLine(value).replace(/[\\`*_{}\[\]<>()#+.!|&~\-]/g, "\\$&")

export default function App() {
  const [source, setSource] = useState(presets["SaaS MVP"])
  const [active, setActive] = useState<keyof typeof presets | null>("SaaS MVP")
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [added, setAdded] = useState<CheckItem[]>([])
  const [removed, setRemoved] = useState<string[]>([])
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [note, setNote] = useState("")
  const [manualCopy, setManualCopy] = useState<string | null>(null)
  const [attemptedOversize, setAttemptedOversize] = useState(false)
  const [selected, setSelected] = useState<Span | null>(null)
  const sourceRef = useRef<HTMLTextAreaElement>(null)
  const nextId = useRef(0)
  const analyzer = useMemo(() => analyze(source), [source])
  const { radar, alerts, ignored, valid, rows, disputed } = analyzer
  const evidence = rows.map(row => {
    const edited = edits[`req:${row.text}`] ?? row.text
    return { ...row, edited, verified: verifyQuote(source, row, edited) }
  })
  const confirmed = evidence.filter(row => row.verified && row.keys.every(key => !disputed.has(key)))
  const scoreItems = weights.map(item => ({ ...item, present: !disputed.has(item.key) && confirmed.some(row => row.keys.includes(item.key)) }))
  const score = scoreItems.reduce((total, item) => total + (item.present ? item.points : 0), 0)
  const gaps = scoreItems.filter(item => !item.present)
  const fuzzyCount = radar.reduce((total, group) => total + group.hits.length, 0)
  const scopeGap = radar.find(group => group.risk === "Scope")?.hits[0]
  const questions = [...gaps.map(gap => ({ id: gap.key as string, text: gap.question })), ...(scopeGap ? [{ id: "scope-fuzzy", text: `What specifically should “${scopeGap.text}” include, and is it part of the first release?` }] : [])]
  const projectChecks = confirmed.filter(row => row.keys.includes("scope")).flatMap(row => extractDeliverables(row.text))
  const defaults = [...new Set(projectChecks)].map(text => ({ id: `auto:${text}`, text, done: false }))
  const checklist = [...defaults, ...added].filter(item => !removed.includes(item.id)).map(item => ({ ...item, text: edits[item.id] ?? item.text, done: checked[item.id] ?? item.done }))
  const unconfirmed = evidence.filter(row => !confirmed.includes(row))
  const questionText = questions.map(question => (edits[`q:${question.id}`] ?? question.text).trim()).filter(Boolean).map(safeExportText)
  function edit(id: string, text: string) { setEdits(prev => ({ ...prev, [id]: text })) }
  function resetToVerified() {
    setEdits(prev => Object.fromEntries(Object.entries(prev).filter(([id]) => id.startsWith("new:"))))
    setRemoved(prev => prev.filter(id => !id.startsWith("auto:")))
    setNote("Restored the generated brief from the current source.")
  }
  function load(preset: keyof typeof presets | null) {
    setActive(preset); setSource(preset ? presets[preset] : ""); setEdits({}); setAdded([]); setRemoved([]); setChecked({}); setSelected(null); setAttemptedOversize(false); setNote(preset ? `${preset} sample loaded.` : "Workspace cleared.")
    if (!preset) sourceRef.current?.focus()
  }
  function jump(span: Span) {
    const area = sourceRef.current
    if (!area) return
    setSelected(span)
    area.focus({ preventScroll: true })
    area.setSelectionRange(span.start, span.end)
    const style = getComputedStyle(area)
    const mirror = document.createElement("div")
    Object.assign(mirror.style, {
      position: "fixed", visibility: "hidden", pointerEvents: "none", boxSizing: "border-box",
      width: `${area.clientWidth}px`, font: style.font, padding: style.padding,
      whiteSpace: "pre-wrap", overflowWrap: "break-word", letterSpacing: style.letterSpacing,
    })
    mirror.textContent = area.value.slice(0, span.start)
    const marker = document.createElement("span")
    marker.textContent = area.value.slice(span.start, span.end) || " "
    mirror.append(marker, area.value.slice(span.end))
    document.body.append(mirror)
    area.scrollTop = Math.max(0, marker.getBoundingClientRect().top - mirror.getBoundingClientRect().top - area.clientHeight / 3)
    mirror.remove()
    area.scrollIntoView({ block: "nearest" })
  }
  async function copy(text: string, label: string) {
    try { await navigator.clipboard.writeText(text); setNote(label) }
    catch { setManualCopy(text) }
  }
  const checklistLine = (item: CheckItem) => `* [${item.done ? "x" : " "}] ${md(safeExportText(item.text))}`
  const checklistMd = () => ["# Deliverables Checklist", "", ...checklist.map(checklistLine)].join("\n")
  function exportChecklist() {
    const url = URL.createObjectURL(new Blob([checklistMd()], { type: "text/markdown;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url; link.download = safeDownloadName("briefready-checklist.md"); link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setNote("Checklist exported.")
  }
  function briefText(markdown: boolean) {
    const format = markdown ? md : oneLine
    const heading = (title: string) => `${markdown ? "## " : ""}${title}`
    const bullet = (value: string) => `${markdown ? "*" : "•"} ${format(value)}`
    return [
      markdown ? "# Project Brief" : "Project Spec", "", `Readiness: ${score}%`, "", heading("Confirmed Requirements"),
      ...confirmed.map(row => bullet(safeExportText(row.edited))), ...(confirmed.length ? [] : [bullet("None yet.")]),
      "", heading("Unclear Wording & Missing Decisions"),
      ...gaps.map(gap => bullet(`${safeExportText(edits[`gap:${gap.key}`] ?? gap.name)} — To be confirmed`)),
      ...radar.flatMap(group => group.hits.map(hit => bullet(`${group.risk}: ${safeExportText(edits[`fuzzy:${hit.start}:${hit.text}`] ?? hit.text)} — To be confirmed`))),
      ...unconfirmed.map(row => bullet(`${safeExportText(row.edited)} — To be confirmed`)),
      "", heading("Quoted Source Evidence"), ...evidence.map(row => bullet(`“${safeExportText(row.text)}” — ${row.verified ? "Code-Verified" : "Unverified → TBC"}`)),
      "", heading("Deliverables Checklist"), "",
      ...checklist.map(item => markdown ? checklistLine(item) : bullet(`${item.done ? "Done" : "Open"}: ${safeExportText(item.text)}`)),
      "", heading("Client Follow-Up Questions"), ...questionText.map(bullet),
    ].join("\n")
  }

  return <div className="min-h-screen">
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-[1536px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-8 xl:px-10">
        <div className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-[11px] bg-forest text-white"><Icon name="brand" size={22}/></span>
          <span className="text-[22px] font-extrabold tracking-[-.05em]">BriefReady</span>
          <span className={`${yes} ml-0.5 whitespace-nowrap`}>All for one</span>
        </div>
        <div className="order-last flex flex-wrap items-center gap-1 lg:order-none" aria-label="Load a sample">
          <div className="flex flex-wrap items-center gap-0.5 rounded-[10px] border border-line bg-[#f5f8f6] p-0.5">
            {presetNames.map(name => <button key={name} type="button" aria-pressed={active === name} onClick={() => load(name)} className={`${button} px-2.5 ${active === name ? "bg-white text-forest shadow-[0_0_0_1px_#d9e4dd,0_1px_2px_#173c2820]" : "text-muted hover:bg-white"}`}>{name}</button>)}
          </div>
          <button type="button" className={`${button} text-muted hover:bg-mint`} onClick={() => load(null)}>Clear</button>
        </div>
        <div className="flex flex-wrap gap-2">
          <details className="relative z-20" onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
          }} onKeyDown={event => {
            if (event.key === "Escape" && event.currentTarget.open) {
              event.currentTarget.open = false
              event.currentTarget.querySelector("summary")?.focus()
            }
          }}>
            <summary aria-disabled={!valid} onClick={event => { if (!valid) event.preventDefault() }} className={`${outline} list-none aria-disabled:cursor-not-allowed aria-disabled:opacity-60 [&::-webkit-details-marker]:hidden`}>
              <Icon name="copy" size={16}/>Copy as<Icon name="chevron" size={16}/>
            </summary>
            <div className={`${card} absolute top-full left-0 mt-1 w-max p-1`}>
              {copyFormats.map(format => <button key={format.id} type="button" disabled={!valid || (format.id === "questions" && !questionText.length)} className={`${button} w-full justify-start text-forest hover:bg-mint`} onClick={event => {
                const dropdown = event.currentTarget.closest("details")
                dropdown?.querySelector("summary")?.focus()
                if (dropdown) dropdown.open = false
                const text = format.id === "questions" ? questionText.join("\n\n") : briefText(format.id === "markdown")
                void copy(text, `${format.label} copied.`)
              }}>{format.label}</button>)}
            </div>
          </details>
          <button className={solid} disabled={!checklist.length} onClick={exportChecklist}><Icon name="download" size={16}/>Export Checklist</button>
        </div>
      </div>
    </header>
    <nav aria-label="Jump to section" className="sticky top-0 z-10 border-b border-line bg-white lg:hidden">
      <div className="mx-auto grid max-w-xl grid-cols-4 gap-1 px-3 py-1">
        {jumpLinks.map(({ id, label }) => <a key={id} href={`#${id}`} className={`${button} px-0 text-forest hover:bg-mint`}>{label}</a>)}
      </div>
    </nav>

    <main className="mx-auto max-w-[1536px] px-4 pt-6 pb-8 sm:px-8 xl:px-10">
      <section className="relative isolate grid items-center gap-6 overflow-hidden rounded-2xl border border-[#cfe4d7] bg-[#eaf5ee] px-5 py-6 sm:px-8 md:grid-cols-[1fr_285px] lg:px-9">
        <HeroArt/>
        <div className="relative">
          <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#24573e]"><span className="size-2 rounded-full bg-[#328457]"/> THE BRIEF BUILDING WORKSPACE</div>
          <h1 className="max-w-[610px] text-[clamp(2rem,4vw,3.35rem)] leading-[1.05] font-extrabold tracking-[-.055em] text-forest">From messy messages<br className="hidden sm:block"/> to verified briefs.</h1>
          <p className="mt-3 max-w-[475px] text-sm leading-6 text-[#3c5e4d] sm:text-base">Turn client notes into a project brief you can trust. Every confirmed requirement points back to the source.</p>
        </div>
        <div className="relative rounded-xl border border-[#ccdfd3] bg-white p-4 shadow-[0_3px_12px_#214b3510]">
          <div className="flex items-center justify-between gap-3">
            <div><h2 className="text-sm font-bold">Readiness Score</h2><p className="mt-1 text-sm text-muted">{score === 100 ? "All scoring criteria met" : score ? "Needs clarification" : "Awaiting verified details"}</p></div>
            <div className="relative grid size-16 shrink-0 place-items-center">
              <svg aria-hidden="true" viewBox="0 0 64 64" className="absolute inset-0 size-full -rotate-90"><circle cx="32" cy="32" r="28" stroke="#e0ede5" strokeWidth="5" fill="none"/><circle cx="32" cy="32" r="28" pathLength="100" stroke="#2a7952" strokeWidth="5" fill="none" strokeDasharray={`${score} 100`} strokeLinecap={score ? "round" : "butt"}/></svg>
              <span className="relative text-xl font-extrabold tracking-tight text-forest">{score}<span className="text-sm">%</span></span>
            </div>
          </div>
          <details className="group mt-2 border-t border-line">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-forest [&::-webkit-details-marker]:hidden">View score breakdown <span className="group-open:rotate-180"><Icon name="chevron" size={16}/></span></summary>
            <ul className="space-y-1 pb-1 text-sm">
              {scoreItems.map(item => <li className="flex justify-between gap-2" key={item.key}><span>{item.name}{!item.present && <span className="block text-[#784710]">To be confirmed</span>}</span><span className="shrink-0 font-semibold tabular-nums">{item.present ? item.points : 0}/{item.points}</span></li>)}
            </ul>
          </details>
          <div className="border-t border-line pt-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-forest"><Icon name="shield" size={16}/>Verification receipt</h3>
            <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-2 gap-y-1 text-sm">
              <dt className={muted}>Code-verified quotes</dt><dd className="text-right font-bold tabular-nums">{evidence.filter(row => row.verified).length}</dd>
              <dt className={muted}>Downgraded to “To be confirmed”</dt><dd className="text-right font-bold tabular-nums">{unconfirmed.length}</dd>
              <dt className={muted}>Contradiction alerts</dt><dd className="text-right font-bold tabular-nums">{disputed.size}</dd>
              <dt className={muted}>Scope-drift alerts</dt><dd className="text-right font-bold tabular-nums">{alerts.length - disputed.size}</dd>
            </dl>
            <p role="status" className={`mt-3 flex items-start gap-2 rounded-lg px-2.5 py-2 text-sm leading-5 ${ignored ? "bg-[#fff4db] text-[#784710]" : "bg-mint text-forest"}`}>
              <Icon name={ignored ? "alert" : "shield"} size={16}/>
              {ignored ? <span><strong>{ignored} {ignored === 1 ? "line" : "lines"} quarantined</strong><br/>Suspected prompt injection was treated as untrusted data and excluded from scoring and evidence.</span> : valid ? "No instruction-like lines detected." : "No source analyzed."}
            </p>
          </div>
        </div>
      </section>

      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,.87fr)_minmax(0,1.13fr)]">
        <div className="min-w-0 self-start space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto">
          <ColumnTitle step="01" title="Source & Radar" description="Paste a client message and spot the gaps."/>
          <Panel id="source-section" title="Client Message" icon="message" aside={<span className={`${gray} tabular-nums`} aria-live="off">{textNumber.format(source.length)} / 15,000</span>}>
            <label className="sr-only" htmlFor="source">Client message</label>
            <textarea ref={sourceRef} id="source" maxLength={MAX_SOURCE} value={source} onChange={event => { setSource(event.target.value); setActive(null); setSelected(null); setAttemptedOversize(false) }}
              onPaste={event => {
                const area = event.currentTarget
                const pasted = event.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n")
                if (area.value.length - (area.selectionEnd - area.selectionStart) + pasted.length > MAX_SOURCE) {
                  event.preventDefault(); setAttemptedOversize(true)
                }
              }}
              placeholder="Paste a client message here…" aria-invalid={attemptedOversize || (!valid && Boolean(source.length))} aria-describedby="source-note"
              className="block min-h-[242px] w-full scroll-mt-16 resize-y rounded-lg border border-line bg-[#f8faf9] px-3.5 py-3 text-sm leading-[1.65] text-ink selection:bg-[#bce5cc] placeholder:text-muted lg:scroll-mt-6"/>
            <div id="source-note" className="mt-3 flex items-start gap-2 text-sm leading-5 text-muted" aria-live="polite">
              <Icon name={attemptedOversize ? "alert" : "shield"} size={16}/>
              <span>{attemptedOversize ? "Paste rejected: messages must be 15,000 characters or fewer." : !valid ? "Paste a non-empty message to build a brief. " : ""}Processed in-session; do not paste passwords, keys, or sensitive PII.</span>
            </div>
            {ignored > 0 && <p className="mt-2 text-sm text-[#784710]">{ignored} instruction-like {ignored === 1 ? "line was" : "lines were"} excluded from analysis.</p>}
            {selected && <p role="status" className="mt-2 break-words text-sm text-forest">Selected: “{selected.text}”</p>}
          </Panel>
          <Panel id="radar" title="Fuzzy-Word Radar" icon="radar" aside={<span className={tbc}>{fuzzyCount} flagged</span>}>
            <p className="mb-2 text-sm text-muted">Select a phrase to highlight it in the source.</p>
            {fuzzyCount ? <div className="divide-y divide-line">{radar.filter(group => group.hits.length).map(group => <div className="grid items-center gap-x-2 py-1.5 sm:grid-cols-[102px_1fr]" key={group.risk}>
              <span className="flex items-center gap-2 text-sm font-semibold"><Icon name={riskIcons[group.risk]} size={15}/>{group.risk}</span>
              <div className="flex min-w-0 flex-wrap items-center gap-x-1.5">{group.hits.map(hit => <button key={hit.start} type="button" className="flex min-h-11 max-w-full cursor-pointer items-center rounded-lg hover:brightness-95" onClick={() => jump(hit)}><span className={`rounded-md px-2.5 py-1.5 text-left text-sm font-semibold wrap-anywhere ${riskColors[group.risk]}`}>{hit.text}</span></button>)}</div>
            </div>)}</div> : <p className="text-sm text-muted">{valid ? "No fuzzy phrases matched the radar rules." : "No message to scan yet."}</p>}
          </Panel>
          <Panel title="Contradiction & Scope-Drift Alerts" icon="alert" aside={<span className={alerts.length ? tbc : gray}>{alerts.length} {alerts.length === 1 ? "alert" : "alerts"}</span>}>
            {alerts.length ? <div className="space-y-2">{alerts.map(alert => <button type="button" key={alert.title} onClick={() => jump(alert.span)} className="flex w-full cursor-pointer items-start gap-2 rounded-lg border border-[#eedcba] bg-[#fff9ec] p-3 text-left text-[#784710] hover:bg-[#fff1d4]"><Icon name="alert" size={17}/><span><strong className="block text-sm">{alert.title}</strong><span className="text-sm leading-5">{alert.text}</span></span><Icon name="arrow" size={16}/></button>)}</div> : <p className="text-sm text-muted">{valid ? "No contradictions or scope drift detected by the current rules." : "Alerts will appear after analysis."}</p>}
          </Panel>
        </div>

        <div id="brief" tabIndex={-1} className="min-w-0 scroll-mt-16 space-y-4 lg:scroll-mt-6">
          <ColumnTitle step="02" title="Editable Brief" description="Review and refine the brief before sharing." aside={
            <div className="flex flex-wrap items-center justify-end gap-x-2">
              <span className={`${yes} hidden sm:inline-flex`}><Icon name="edit" size={12}/> Inline editing</span>
              <button type="button" className={`${button} px-2 text-forest hover:bg-mint`} disabled={!valid} onClick={resetToVerified}>Reset to Verified</button>
            </div>
          }/>
          <Panel title="Confirmed Requirements" icon="shield" aside={<span className={yes}>{confirmed.length} verified</span>}>
            {confirmed.length ? <div className="divide-y divide-line">{confirmed.map(row => <div key={row.id} className="flex items-start gap-2.5 py-1.5 first:pt-0 last:pb-0">
              <span className="mt-2 grid size-6 shrink-0 place-items-center rounded-full bg-mint text-forest"><Icon name="check" size={14}/></span>
              <InlineArea label="Edit confirmed requirement" value={row.edited} onChange={value => edit(`req:${row.text}`, value)} commitOnBlur/>
              <button title="Jump to source quote" aria-label="Jump to source quote" onClick={() => jump(row)} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-muted hover:bg-mint"><Icon name="arrow" size={16}/></button>
            </div>)}</div> : <p className="text-sm text-muted">No quote-backed requirements yet.</p>}
          </Panel>
          <Panel title="Unclear Wording & Missing Decisions" icon="help" aside={<span className={tbc}>{valid ? gaps.length + fuzzyCount + unconfirmed.length : 0} open</span>}>
            {valid && (gaps.length + fuzzyCount + unconfirmed.length > 0) ? <div className="divide-y divide-line">
              {gaps.map(gap => <Decision key={gap.key} value={edits[`gap:${gap.key}`] ?? gap.name} onChange={value => edit(`gap:${gap.key}`, value)}/>)}
              {unconfirmed.map(row => <Decision key={row.id} value={row.edited} onChange={value => edit(`req:${row.text}`, value)}/>)}
              {radar.flatMap(group => group.hits.map(hit => {
                const id = `fuzzy:${hit.start}:${hit.text}`
                return <Decision key={id} value={edits[id] ?? `“${hit.text}”`} onChange={value => edit(id, value)}/>
              }))}
            </div> : <p className="text-sm text-muted">{valid ? "No open decisions found by the current rules." : "Unclear wording and missing decisions will appear here."}</p>}
          </Panel>
          <Panel title="Quoted Source Evidence" icon="quote" aside={<span className={gray}>{evidence.length} {evidence.length === 1 ? "quote" : "quotes"}</span>}>
            <p className="mb-2 text-sm leading-5 text-muted">A verified badge means the wording matches the source, not that the client’s claim is true. Edit quote wording to recheck the match.</p>
            {evidence.length ? <div className="divide-y divide-line">{evidence.map(row => <div key={row.id} className="space-y-1 py-2">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <button onClick={() => jump(row)} className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left text-sm leading-5 font-semibold text-forest hover:bg-mint"><span className="wrap-anywhere">“{row.text}”</span><Icon name="arrow" size={15}/></button>
                <span className={row.verified ? yes : tbc}>{row.verified ? "Code-Verified" : "Unverified → TBC"}</span>
              </div>
              <InlineArea label="Edit evidence wording" value={row.edited} onChange={value => edit(`req:${row.text}`, value)}/>
            </div>)}</div> : <p className="text-sm text-muted">Source quotes will appear when rules match a requirement.</p>}
          </Panel>
          <Panel title="Deliverables Checklist" icon="list" aside={<span className={gray}>{checklist.filter(item => item.done).length} / {checklist.length} done</span>}>
            {checklist.map((item, index) => <div className="flex items-center gap-2 border-b border-line" key={item.id}>
              <label className="grid size-11 shrink-0 cursor-pointer place-items-center"><input type="checkbox" aria-label={`Complete ${item.text || `deliverable ${index + 1}`}`} className="size-4 accent-forest" checked={item.done} onChange={event => setChecked(prev => ({ ...prev, [item.id]: event.target.checked }))}/></label>
              <input aria-label={`Edit deliverable ${index + 1}`} className={`${field} min-h-11`} value={item.text} onChange={event => edit(item.id, event.target.value)}/>
              <button aria-label={`Delete ${item.text || `deliverable ${index + 1}`}`} onClick={() => setRemoved(prev => [...prev, item.id])} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-muted hover:bg-mint"><Icon name="close" size={16}/></button>
            </div>)}
            <form className="mt-2 flex flex-wrap items-center gap-2" onSubmit={event => {
              event.preventDefault()
              const input = event.currentTarget.elements.namedItem("deliverable") as HTMLInputElement
              if (!input.value.trim()) { input.focus(); return }
              const item = { id: `new:${nextId.current++}`, text: input.value.trim(), done: false }
              setAdded(prev => [...prev, item]); input.value = ""; input.focus()
            }}>
              <input name="deliverable" aria-label="New deliverable" maxLength={300} placeholder="Add a deliverable…" className="min-h-11 min-w-[130px] flex-1 rounded-lg border border-line px-3 text-sm placeholder:text-muted"/>
              <button className={outline} type="submit"><Icon name="plus" size={16}/>Add item</button>
            </form>
          </Panel>
          <Panel id="questions" title="Client Follow-Up Questions" icon="message" aside={<span className={gray}>{valid ? questions.length : 0} questions</span>}>
            {valid && questions.length ? <ol className="divide-y divide-line">{questions.map((question, index) => <li className="flex items-start gap-2 py-1" key={question.id}>
              <span className="pt-3 text-sm font-bold text-forest">{index + 1}.</span>
              <InlineArea label={`Edit follow-up question ${index + 1}`} value={edits[`q:${question.id}`] ?? question.text} onChange={value => edit(`q:${question.id}`, value)}/>
              <button title="Copy question" aria-label={`Copy question ${index + 1}`} onClick={() => void copy(safeExportText(edits[`q:${question.id}`] ?? question.text), `Question ${index + 1} copied.`)} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-muted hover:bg-mint"><Icon name="copy" size={16}/></button>
            </li>)}</ol> : <p className="text-sm text-muted">{valid ? "No follow-up questions needed for the detected gaps." : "Questions are generated from gaps in the source."}</p>}
          </Panel>
        </div>
      </div>
      <footer className="mt-8 border-t border-line pt-3 text-sm text-muted">
        <div className="flex flex-wrap items-start justify-between gap-x-6">
          <p className="flex min-h-11 items-center gap-2"><Icon name="shield" size={16}/>Session only. No accounts, server processing, or cloud sync.</p>
          <details className="max-w-full">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold text-forest [&::-webkit-details-marker]:hidden">Static-hosting security <Icon name="chevron" size={16}/></summary>
            <div className="max-w-[490px] space-y-2 rounded-xl border border-line bg-white p-4 leading-6">
              <p>Serve the production build over <strong>HTTPS</strong> and redirect HTTP to HTTPS. Configure these response headers at your static host:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li><strong>Content-Security-Policy:</strong> Start with <code>default-src 'none'</code>; allow same-origin scripts and styles and restrict embedding with <code>frame-ancestors</code>.</li>
                <li><code className="wrap-anywhere">X-Content-Type-Options: nosniff</code> — prevents MIME-type sniffing; serve the correct content types.</li>
                <li><code className="wrap-anywhere">Referrer-Policy: strict-origin-when-cross-origin</code> — sends only the origin on cross-origin requests, and no referrer on HTTPS-to-HTTP downgrades.</li>
                <li><code className="wrap-anywhere">Permissions-Policy: camera=(), microphone=(), geolocation=()</code> — disables permissions this app doesn’t need.</li>
              </ul>
              <p className="border-t border-line pt-2"><strong>Session-only:</strong> Reloading clears the workspace. Don’t paste passwords, keys, or sensitive PII. Copies and downloads may remain on your device.</p>
            </div>
          </details>
        </div>
      </footer>
    </main>
    <div role="status" className={note ? "fixed right-4 bottom-4 z-10 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-xl border border-[#3f6b55] bg-forest px-4 text-sm font-semibold text-white shadow-lg" : "sr-only"}>
      {note && <><span>{note}</span><button aria-label="Dismiss notice" className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-[#205941]" onClick={() => setNote("")}><Icon name="close" size={16}/></button></>}
    </div>
    {manualCopy !== null && <ManualCopy text={manualCopy} onClose={() => setManualCopy(null)}/>}
  </div>
}

function ManualCopy({ text, onClose }: { text: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
    area.current?.focus()
    area.current?.select()
  }, [])
  return <dialog ref={dialog} onClose={onClose} aria-labelledby="manual-copy-title" className={`${card} m-auto w-[calc(100%-2rem)] max-w-lg space-y-3 p-5 text-ink backdrop:bg-[#142b2060]`}>
    <h2 id="manual-copy-title" className="text-base font-bold">Copy manually</h2>
    <p className="text-sm text-muted">Clipboard access is unavailable. Use your device’s copy command on the selected text.</p>
    <textarea ref={area} aria-label="Text to copy" value={text} readOnly rows={6} className="block w-full rounded-lg border border-line p-3 text-sm leading-6"/>
    <div className="flex flex-wrap justify-end gap-2">
      <button type="button" className={outline} onClick={() => { area.current?.focus(); area.current?.select() }}>Select text</button>
      <button type="button" className={solid} onClick={() => dialog.current?.close()}>Done</button>
    </div>
  </dialog>
}

function ColumnTitle({ step, title, description, aside }: { step: string; title: string; description: string; aside?: ReactNode }) {
  return <div className="flex min-h-[53px] items-start justify-between gap-2">
    <div className="flex min-w-0 items-start gap-3">
      <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border border-[#cfe4d7] bg-mint font-mono text-sm font-bold text-forest">{step}</span>
      <div><h2 className="text-[22px] leading-7 font-extrabold tracking-[-.035em]">{title}</h2><p className={`mt-0.5 text-sm ${muted}`}>{description}</p></div>
    </div>{aside}
  </div>
}

function InlineArea({ label, value, onChange, commitOnBlur = false }: { label: string; value: string; onChange: (text: string) => void; commitOnBlur?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null)
  return <textarea aria-label={label} rows={1} value={draft ?? value} onChange={event => commitOnBlur ? setDraft(event.target.value) : onChange(event.target.value)}
    onBlur={() => { if (draft !== null) { onChange(draft); setDraft(null) } }}
    className={`${field} block min-h-11 flex-1 resize-y px-1.5 py-2.5 [field-sizing:content]`}/>
}

function Decision({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  return <div className="flex flex-wrap items-center gap-x-2 py-0.5"><span className="ml-1 size-1.5 shrink-0 rounded-full bg-[#aa7428]"/><InlineArea label="Edit open decision" value={value} onChange={onChange}/><span className={tbc}>To be confirmed</span></div>
}
