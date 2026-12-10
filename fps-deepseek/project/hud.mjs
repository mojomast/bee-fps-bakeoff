const HUD_ATTR = 'data-fps-hud';

function styleElement(doc, tag, styles, text) {
  const node = doc.createElement(tag);
  if (styles) Object.assign(node.style, styles);
  if (text !== undefined) node.textContent = text;
  return node;
}

function buildHud(doc) {
  const root = styleElement(doc, 'div', {
    position: 'absolute',
    top: '0',
    right: '0',
    bottom: '0',
    left: '0',
    pointerEvents: 'none',
    userSelect: 'none',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    color: '#dffcff',
    textShadow: '0 0 6px rgba(0, 220, 255, 0.65)',
    zIndex: '10',
  });
  root.setAttribute(HUD_ATTR, '');

  const stats = styleElement(doc, 'div', {
    position: 'absolute',
    top: '16px',
    left: '16px',
    padding: '10px 14px',
    border: '1px solid rgba(0, 220, 255, 0.45)',
    borderRadius: '6px',
    background: 'rgba(4, 18, 30, 0.55)',
    fontSize: '14px',
    lineHeight: '1.5',
    letterSpacing: '0.04em',
    whiteSpace: 'nowrap',
  });
  const healthLine = styleElement(doc, 'div');
  const shotsLine = styleElement(doc, 'div');
  const dronesLine = styleElement(doc, 'div');
  stats.appendChild(healthLine);
  stats.appendChild(shotsLine);
  stats.appendChild(dronesLine);
  root.appendChild(stats);

  const crosshair = styleElement(doc, 'div', {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: '22px',
    height: '22px',
    transform: 'translate(-50%, -50%)',
    borderRadius: '50%',
    border: '1px solid rgba(0, 240, 255, 0.8)',
    boxShadow: '0 0 8px rgba(0, 220, 255, 0.55)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  });
  crosshair.appendChild(
    styleElement(doc, 'div', {
      width: '4px',
      height: '4px',
      borderRadius: '50%',
      background: 'rgba(0, 240, 255, 0.95)',
    }),
  );
  root.appendChild(crosshair);

  const message = styleElement(doc, 'div', {
    position: 'absolute',
    left: '50%',
    top: '38%',
    transform: 'translate(-50%, -50%)',
    padding: '18px 28px',
    textAlign: 'center',
    border: '1px solid rgba(0, 220, 255, 0.55)',
    borderRadius: '8px',
    background: 'rgba(4, 18, 30, 0.8)',
    fontSize: '22px',
    letterSpacing: '0.08em',
    display: 'none',
  });
  const messageTitle = styleElement(doc, 'div', { fontSize: '26px', marginBottom: '8px' });
  const messageHint = styleElement(doc, 'div', { fontSize: '14px', opacity: '0.85' });
  message.appendChild(messageTitle);
  message.appendChild(messageHint);
  root.appendChild(message);

  return {
    root,
    healthLine,
    shotsLine,
    dronesLine,
    message,
    messageTitle,
    messageHint,
  };
}

export function renderHud(target, state) {
  if (!target || !state || typeof target.appendChild !== 'function') return;
  const doc = target.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (!doc) return;

  let view = target.__fpsHudView;
  if (!view || !view.root || view.root.parentNode !== target) {
    const existing =
      typeof target.querySelector === 'function' ? target.querySelector(`[${HUD_ATTR}]`) : null;
    if (existing) existing.remove();
    view = buildHud(doc);
    target.appendChild(view.root);
    target.__fpsHudView = view;
  }

  view.healthLine.textContent = `HEALTH  ${Math.max(0, Math.round(state.health))}`;
  view.shotsLine.textContent = `SHOTS   ${state.shots}  HITS ${state.hits}`;
  view.dronesLine.textContent = `DRONES  ${Math.max(0, state.remaining)}`;

  if (state.status === 'won' || state.status === 'lost') {
    view.message.style.display = 'block';
    view.messageTitle.textContent = state.status === 'won' ? 'ARENA CLEAR' : 'SYSTEM DOWN';
    view.messageHint.textContent =
      state.status === 'won'
        ? 'All drones tagged. Press R to restart.'
        : 'You were overwhelmed. Press R to restart.';
  } else {
    view.message.style.display = 'none';
    view.messageTitle.textContent = '';
    view.messageHint.textContent = '';
  }
}
