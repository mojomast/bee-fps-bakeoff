// Combat bee: implement the HUD.

const hudCache = new WeakMap();

function setStyles(element, styles) {
  Object.assign(element.style, styles);
  return element;
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return String(value);
  const rounded = Math.round(value * 10) / 10;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function makeTextElement(document, tagName, text, styles) {
  const element = document.createElement(tagName);
  element.textContent = text;
  return setStyles(element, styles);
}

function appendStat(document, panel, label, key = label) {
  const row = makeTextElement(document, 'div', '', {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '1.5rem',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
  });
  const labelElement = makeTextElement(document, 'span', label, {
    color: 'rgba(210, 240, 255, 0.72)',
  });
  const valueElement = makeTextElement(document, 'span', '', {
    color: '#ffffff',
    fontWeight: '700',
    textAlign: 'right',
  });
  valueElement.setAttribute('data-hud-value', key);
  row.appendChild(labelElement);
  row.appendChild(valueElement);
  panel.appendChild(row);
  return valueElement;
}

function buildHud(root) {
  const document = root.ownerDocument;
  while (root.firstChild) root.removeChild(root.firstChild);

  setStyles(root, {
    position: 'fixed',
    inset: '0',
    zIndex: '10',
    pointerEvents: 'none',
    color: '#ffffff',
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  });

  const container = makeTextElement(document, 'div', '', {
    position: 'relative',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    userSelect: 'none',
  });
  container.setAttribute('data-hud', 'container');
  container.setAttribute('role', 'status');
  container.setAttribute('aria-live', 'polite');

  const panel = makeTextElement(document, 'div', '', {
    position: 'absolute',
    top: '1rem',
    left: '1rem',
    display: 'grid',
    gap: '0.35rem',
    minWidth: '11rem',
    padding: '0.75rem 0.9rem',
    border: '1px solid rgba(85, 220, 255, 0.45)',
    borderRadius: '0.45rem',
    background: 'linear-gradient(135deg, rgba(4, 16, 28, 0.78), rgba(7, 31, 48, 0.58))',
    boxShadow: '0 0 1.2rem rgba(0, 180, 255, 0.16)',
    fontSize: '0.82rem',
  });
  panel.setAttribute('data-hud', 'stats');

  const health = appendStat(document, panel, 'health');
  const shots = appendStat(document, panel, 'shots');
  const hits = appendStat(document, panel, 'hits');
  const remaining = appendStat(document, panel, 'drones remaining', 'drones');

  const crosshair = makeTextElement(document, 'div', '', {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: '1.4rem',
    height: '1.4rem',
    transform: 'translate(-50%, -50%)',
  });
  crosshair.setAttribute('data-hud', 'crosshair');
  crosshair.setAttribute('aria-hidden', 'true');

  const horizontal = makeTextElement(document, 'div', '', {
    position: 'absolute',
    left: '0',
    top: '50%',
    width: '100%',
    height: '2px',
    transform: 'translateY(-50%)',
    background: 'rgba(160, 240, 255, 0.9)',
    boxShadow: '0 0 0.35rem rgba(60, 220, 255, 0.9)',
  });
  const vertical = makeTextElement(document, 'div', '', {
    position: 'absolute',
    left: '50%',
    top: '0',
    width: '2px',
    height: '100%',
    transform: 'translateX(-50%)',
    background: 'rgba(160, 240, 255, 0.9)',
    boxShadow: '0 0 0.35rem rgba(60, 220, 255, 0.9)',
  });
  const centerCutout = makeTextElement(document, 'div', '', {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: '0.42rem',
    height: '0.42rem',
    transform: 'translate(-50%, -50%)',
    background: 'rgba(2, 8, 14, 0.9)',
    borderRadius: '50%',
  });
  crosshair.appendChild(horizontal);
  crosshair.appendChild(vertical);
  crosshair.appendChild(centerCutout);

  const message = makeTextElement(document, 'div', '', {
    position: 'absolute',
    left: '50%',
    top: '18%',
    transform: 'translateX(-50%)',
    display: 'none',
    padding: '0.8rem 1.2rem',
    border: '1px solid rgba(130, 235, 255, 0.55)',
    borderRadius: '0.5rem',
    background: 'rgba(3, 13, 24, 0.82)',
    boxShadow: '0 0 1.6rem rgba(0, 200, 255, 0.22)',
    color: '#ffffff',
    fontSize: 'clamp(1.1rem, 2.6vw, 1.8rem)',
    fontWeight: '800',
    letterSpacing: '0.12em',
    textAlign: 'center',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
  });
  message.setAttribute('data-hud', 'message');

  container.appendChild(panel);
  container.appendChild(crosshair);
  container.appendChild(message);
  root.appendChild(container);

  const refs = { container, health, shots, hits, remaining, message };
  hudCache.set(root, refs);
  return refs;
}

export function renderHud(root, state) {
  let refs = hudCache.get(root);
  if (!refs || refs.container.parentNode !== root) refs = buildHud(root);

  refs.health.textContent = formatNumber(state.health);
  refs.shots.textContent = formatNumber(state.shots);
  refs.hits.textContent = formatNumber(state.hits);
  refs.remaining.textContent = formatNumber(state.remaining);

  if (state.status === 'won' || state.status === 'lost') {
    const result = state.status === 'won' ? 'YOU WIN' : 'YOU LOSE';
    refs.message.textContent = `${result} — press R to restart`;
    refs.message.setAttribute('data-hud-status', state.status);
    refs.message.style.display = 'block';
  } else {
    refs.message.textContent = '';
    refs.message.removeAttribute('data-hud-status');
    refs.message.style.display = 'none';
  }
}
