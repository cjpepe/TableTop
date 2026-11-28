/**
 * Dev-only style editor. Adjust theme tokens live on the real app, tap "Pick" then any
 * part of the screen to see the settings that style it, and Save to write theme.json.
 * Uses its own fixed colors so a bad theme can't make the editor unreadable.
 */
import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { applyTheme, savedTheme, type Theme, type ThemeValue } from './index';
import { FONTS, TOKENS, type TokenDef } from './schema';

const DRAFT_KEY = 'tabletop.themeDraft';
const PALETTE_GROUP = 'Player colors';
const GROUPS = [...new Set(TOKENS.map((t) => t.group)), PALETTE_GROUP];
const TOKEN_KEYS = new Set(TOKENS.map((t) => t.key));

export function mountThemeEditor() {
  const host = document.createElement('div');
  host.id = 'theme-editor';
  document.body.appendChild(host);
  render(<ThemeEditor />, host);
}

function loadDraft(): Theme | null {
  try {
    const d = sessionStorage.getItem(DRAFT_KEY);
    return d ? (JSON.parse(d) as Theme) : null;
  } catch {
    return null;
  }
}

// ---------- Picking: which tokens style an element ----------

function styleRules(): CSSStyleRule[] {
  const out: CSSStyleRule[] = [];
  const walk = (rules: CSSRuleList) => {
    for (const r of Array.from(rules)) {
      if (r instanceof CSSStyleRule) out.push(r);
      else if ('cssRules' in r) walk((r as CSSGroupingRule).cssRules);
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    if ((sheet.ownerNode as Element | null)?.id === 'theme-editor-css') continue;
    try {
      walk(sheet.cssRules);
    } catch {
      // Cross-origin sheet; skip.
    }
  }
  return out;
}

const VAR_RE = /var\(--([\w-]+)/g;

/** Tokens used by an element and its nearest ancestors, closest first. */
function tokensFor(el: Element): { keys: string[]; playerColor: boolean } {
  const rules = styleRules();
  // Custom properties defined on :root in CSS (e.g. --strip) may themselves use tokens.
  const rootText = rules.filter((r) => r.selectorText === ':root').map((r) => r.style.cssText).join(';');
  const expand = (name: string): string[] => {
    if (TOKEN_KEYS.has(name)) return [name];
    const m = rootText.match(new RegExp(`--${name}\\s*:([^;]+)`));
    return m ? [...m[1].matchAll(VAR_RE)].flatMap((x) => (x[1] === name ? [] : expand(x[1]))) : [name];
  };
  const keys: string[] = [];
  let playerColor = false;
  const add = (text: string) => {
    for (const m of text.matchAll(VAR_RE)) {
      for (const k of expand(m[1])) {
        if (k === 'player-color' || k === 'owner') playerColor = true;
        else if (TOKEN_KEYS.has(k) && !keys.includes(k)) keys.push(k);
      }
    }
  };
  let node: Element | null = el;
  for (let depth = 0; node && depth < 6 && node !== document.body; depth++, node = node.parentElement) {
    add(node.getAttribute('style') ?? '');
    for (const r of rules) {
      try {
        if (r.selectorText !== ':root' && node.matches(r.selectorText)) add(r.style.cssText);
      } catch {
        // Selector the browser can't match against (e.g. ::before); skip.
      }
    }
  }
  return { keys, playerColor };
}

function describe(el: Element): string {
  const cls = typeof el.className === 'string' ? el.className : el.getAttribute('class') ?? '';
  const first = cls.split(/\s+/).filter(Boolean).slice(0, 2).join('.');
  return el.tagName.toLowerCase() + (first ? '.' + first : '');
}

// ---------- Editor ----------

function ThemeEditor() {
  const baseline = useRef<Theme>(savedTheme());
  const [theme, setThemeState] = useState<Theme>(() => loadDraft() ?? savedTheme());
  const history = useRef<{ stack: Theme[]; at: number }>({ stack: [], at: 0 });
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<'right' | 'left'>('right');
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<{ label: string; keys: string[]; playerColor: boolean } | null>(null);
  const [query, setQuery] = useState('');
  const [closed, setClosed] = useState<Set<string>>(() => new Set(GROUPS.slice(2)));
  const [status, setStatus] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => applyTheme(theme), []);

  const update = (next: Theme) => {
    // Group rapid changes (slider drags) into one undo step.
    const h = history.current;
    const now = Date.now();
    if (now - h.at > 500) h.stack.push(theme);
    h.at = now;
    if (h.stack.length > 100) h.stack.shift();
    commit(next);
  };
  const commit = (next: Theme) => {
    setThemeState(next);
    applyTheme(next);
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setStatus('');
  };
  const setToken = (key: string, v: ThemeValue) => update({ ...theme, tokens: { ...theme.tokens, [key]: v } });
  const setPaletteColor = (i: number, c: string) => update({ ...theme, palette: theme.palette.map((p, k) => (k === i ? c : p)) });

  const undo = () => {
    const prev = history.current.stack.pop();
    if (prev) commit(prev);
  };
  const revert = () => {
    history.current.stack.push(theme);
    commit(structuredClone(baseline.current));
    sessionStorage.removeItem(DRAFT_KEY);
  };
  const save = async () => {
    setStatus('Saving…');
    try {
      const res = await fetch('/__theme', { method: 'POST', body: JSON.stringify(theme) });
      if (!res.ok) throw new Error(await res.text());
      baseline.current = structuredClone(theme);
      sessionStorage.removeItem(DRAFT_KEY);
      setStatus('Saved to src/theme/theme.json');
    } catch (e) {
      setStatus(`Save failed: ${e instanceof Error ? e.message : e}`);
    }
  };
  const dirty = JSON.stringify(theme) !== JSON.stringify(baseline.current);

  // Pick mode: the next tap on the app selects an element instead of playing.
  useEffect(() => {
    if (!picking) return;
    const inEditor = (e: Event) => rootRef.current?.contains(e.target as Node);
    let swallowUntil = 0;
    const block = (e: Event) => {
      if (inEditor(e)) return;
      if (e.type === 'pointerdown' || Date.now() < swallowUntil) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    const pick = (e: PointerEvent) => {
      if (inEditor(e)) return;
      block(e);
      swallowUntil = Date.now() + 600;
      const el = e.target as Element;
      const found = tokensFor(el);
      setPicked({ label: describe(el), ...found });
      setQuery('');
      setOpen(true);
      el.classList.add('te-flash');
      setTimeout(() => el.classList.remove('te-flash'), 900);
      setTimeout(() => setPicking(false), 600);
    };
    window.addEventListener('pointerdown', pick, true);
    for (const t of ['pointerup', 'click', 'mousedown', 'mouseup', 'touchstart', 'touchend']) window.addEventListener(t, block, true);
    return () => {
      window.removeEventListener('pointerdown', pick, true);
      for (const t of ['pointerup', 'click', 'mousedown', 'mouseup', 'touchstart', 'touchend']) window.removeEventListener(t, block, true);
    };
  }, [picking]);

  const q = query.trim().toLowerCase();
  const visible = (t: TokenDef) =>
    picked ? picked.keys.includes(t.key) : !q || t.label.toLowerCase().includes(q) || t.group.toLowerCase().includes(q) || t.key.includes(q);
  const showPalette = picked ? picked.playerColor : !q || 'player colors'.includes(q);
  const groupOpen = (g: string) => !!picked || !!q || !closed.has(g);
  const toggleGroup = (g: string) => {
    const next = new Set(closed);
    next.has(g) ? next.delete(g) : next.add(g);
    setClosed(next);
  };

  return (
    <div ref={rootRef} class={`te te--${side}`}>
      <style id="theme-editor-css">{CSS}</style>
      {!open && (
        <button class="te-launch" onClick={() => setOpen(true)}>
          {picking ? 'Tap something…' : 'Style'}
        </button>
      )}
      {open && (
        <div class="te-panel">
          <div class="te-row te-head">
            <strong>Style editor</strong>
            <span class="te-spacer" />
            <button title="Move panel to the other side" onClick={() => setSide(side === 'right' ? 'left' : 'right')}>⇆</button>
            <button title="Hide (keeps changes)" onClick={() => setOpen(false)}>✕</button>
          </div>
          <div class="te-row">
            <button class={picking ? 'te-on' : ''} onClick={() => { setPicking(!picking); if (!picking) setOpen(false); }}>
              Pick
            </button>
            <button onClick={undo} disabled={!history.current.stack.length}>Undo</button>
            <button onClick={revert} disabled={!dirty}>Revert</button>
            <span class="te-spacer" />
            <button class="te-primary" onClick={save} disabled={!dirty}>Save</button>
          </div>
          {status && <div class="te-status">{status}</div>}
          {dirty && !status && <div class="te-status">Unsaved changes (kept while this tab is open)</div>}

          {picked ? (
            <div class="te-picked">
              <span>
                Settings for <code>{picked.label}</code>
                {!picked.keys.length && !picked.playerColor && ' — none found here; try tapping nearby or search.'}
              </span>
              <button onClick={() => setPicked(null)}>Show all</button>
            </div>
          ) : (
            <input class="te-search" placeholder="Search settings…" value={query} onInput={(e) => setQuery((e.target as HTMLInputElement).value)} />
          )}

          <div class="te-body">
            {GROUPS.map((g) => {
              if (g === PALETTE_GROUP) {
                if (!showPalette) return null;
                return (
                  <section key={g}>
                    <h3 onClick={() => toggleGroup(g)}>{groupOpen(g) ? '▾' : '▸'} {g}</h3>
                    {groupOpen(g) && (
                      <>
                        <p class="te-note">First four are the default seat colors; all eight are profile choices. Applies to new games.</p>
                        <div class="te-swatches">
                          {theme.palette.map((c, i) => (
                            <label class="te-swatch" style={{ background: c }} title={c}>
                              <input type="color" value={c} onInput={(e) => setPaletteColor(i, (e.target as HTMLInputElement).value)} />
                              {i < 4 && <span>{i + 1}</span>}
                            </label>
                          ))}
                        </div>
                      </>
                    )}
                  </section>
                );
              }
              const items = TOKENS.filter((t) => t.group === g && visible(t));
              if (!items.length) return null;
              return (
                <section key={g}>
                  <h3 onClick={() => toggleGroup(g)}>{groupOpen(g) ? '▾' : '▸'} {g}</h3>
                  {groupOpen(g) && items.map((t) => (
                    <Control def={t} value={theme.tokens[t.key]} changed={theme.tokens[t.key] !== baseline.current.tokens[t.key]}
                      onChange={(v) => setToken(t.key, v)} />
                  ))}
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function Control({ def, value, changed, onChange }: { def: TokenDef; value: ThemeValue; changed: boolean; onChange: (v: ThemeValue) => void }) {
  const label = <span class={`te-label ${changed ? 'te-changed' : ''}`}>{def.label}</span>;
  if (def.kind === 'color') {
    const v = String(value);
    return (
      <div class="te-ctrl">
        {label}
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(v) ? v : '#000000'} onInput={(e) => onChange((e.target as HTMLInputElement).value)} />
        <input class="te-hex" value={v} maxLength={9}
          onChange={(e) => {
            const x = (e.target as HTMLInputElement).value.trim();
            if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(x)) onChange(x.toLowerCase());
          }} />
      </div>
    );
  }
  if (def.kind === 'number') {
    return (
      <div class="te-ctrl">
        {label}
        <input type="range" min={def.min} max={def.max} step={def.step} value={Number(value)}
          onInput={(e) => onChange(Number((e.target as HTMLInputElement).value))} />
        <span class="te-num">{Number(value)}{def.unit === 'px' ? 'px' : def.unit === '' ? '×' : ''}</span>
      </div>
    );
  }
  return (
    <div class="te-ctrl">
      {label}
      <select value={String(value)} onChange={(e) => onChange((e.target as HTMLSelectElement).value)}>
        {FONTS.map((f) => <option value={f.value} style={{ fontFamily: f.value }}>{f.label}</option>)}
        {!FONTS.some((f) => f.value === value) && <option value={String(value)}>Custom</option>}
      </select>
    </div>
  );
}

const CSS = `
.te { position: fixed; z-index: 10000; font: 14px/1.3 system-ui, sans-serif; color: #eee; }
.te button, .te select, .te input { font: inherit; color: #eee; }
.te button { background: #333a48; border: 1px solid #4b5468; border-radius: 6px; min-height: 34px; padding: 0 10px; cursor: pointer; }
.te button:disabled { opacity: 0.4; cursor: default; }
.te button.te-on { background: #2d6cdf; border-color: #2d6cdf; }
.te button.te-primary { background: #2f9e5b; border-color: #2f9e5b; }
.te-launch { position: fixed; top: 6px; left: 6px; opacity: 0.85; }
.te--left .te-launch { left: auto; right: 6px; }
.te-panel {
  position: fixed; top: 0; bottom: 0; right: 0; width: min(340px, 88vw);
  display: flex; flex-direction: column; gap: 6px; padding: 8px;
  background: rgba(22, 24, 30, 0.97); border-left: 1px solid #444; box-shadow: 0 0 20px rgba(0,0,0,0.5);
  user-select: none; touch-action: pan-y;
}
.te--left .te-panel { right: auto; left: 0; border-left: 0; border-right: 1px solid #444; }
.te-row { display: flex; gap: 6px; align-items: center; }
.te-spacer { flex: 1; }
.te-status { font-size: 12px; color: #9ab; }
.te-search { background: #11131a; border: 1px solid #4b5468; border-radius: 6px; padding: 7px 8px; user-select: text; -webkit-user-select: text; }
.te-picked { display: flex; gap: 6px; align-items: center; justify-content: space-between; background: #1d2a44; padding: 6px 8px; border-radius: 6px; }
.te-picked code { color: #ffd76a; word-break: break-all; }
.te-body { flex: 1; overflow-y: auto; touch-action: pan-y; padding-right: 2px; }
.te-body h3 { margin: 10px 0 4px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; color: #9ab; cursor: pointer; }
.te-ctrl { display: grid; grid-template-columns: 1fr auto auto; gap: 6px; align-items: center; padding: 3px 0; }
.te-label { overflow: hidden; text-overflow: ellipsis; }
.te-changed::after { content: ' •'; color: #ffd76a; }
.te-ctrl input[type=color] { width: 40px; height: 30px; padding: 0; border: 1px solid #4b5468; border-radius: 6px; background: none; }
.te-hex { width: 78px; background: #11131a; border: 1px solid #4b5468; border-radius: 6px; padding: 5px; user-select: text; -webkit-user-select: text; }
.te-ctrl input[type=range] { width: 120px; touch-action: none; }
.te-num { width: 52px; text-align: right; font-variant-numeric: tabular-nums; }
.te-ctrl select { grid-column: span 2; background: #11131a; border: 1px solid #4b5468; border-radius: 6px; padding: 5px; }
.te-note { margin: 0 0 6px; font-size: 12px; color: #9ab; }
.te-swatches { display: flex; flex-wrap: wrap; gap: 8px; }
.te-swatch { position: relative; width: 40px; height: 40px; border-radius: 50%; border: 2px solid #fff3; display: grid; place-items: center; cursor: pointer; }
.te-swatch input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; cursor: pointer; }
.te-swatch span { font-weight: 700; color: #0b1220; pointer-events: none; }
.te-flash { outline: 3px dashed #ffd76a !important; outline-offset: 2px; }
`;
