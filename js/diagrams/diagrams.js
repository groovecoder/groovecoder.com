// Pinned: Mermaid 13.0.0 and rough.js 4.6.6 (see scripts/package.json). This depends on how that Mermaid version draws.
// Mermaid does the syntax and layout. rough.js redraws the shapes.
import mermaid from 'mermaid';
import rough from 'roughjs';

mermaid.initialize({
  theme: 'base', imageLabels: true, fontFamily: 'Tahoma, Arial, sans-serif',
  themeVariables: { fontSize: '14px', primaryColor: '#ffffff', primaryTextColor: '#333333', primaryBorderColor: '#333333', lineColor: '#333333', edgeLabelBackground: '#f7f7f7' },
  flowchart: { wrappingWidth: 260, nodeSpacing: 16, rankSpacing: 40, padding: 10, minNodeWidth: 60 },
  sequence: { width: 88, height: 40, actorMargin: 34, messageMargin: 30, diagramMarginX: 6 },
});

const none = (c) => !c || c === 'none' || c === 'rgba(0, 0, 0, 0)';

// Name: [light, dark]. Use the light color in a diagram's classDef and the dark one follows.
const palette = {
  ink: ['#333333', '#dddddd'], page: ['#f7f7f7', '#222222'], node: ['#ffffff', '#303030'],
  good: ['#e6eccf', '#3a4622'], 'good-line': ['#4a630f', '#b9d36f'],
  bad: ['#f6dcd6', '#55302a'], 'bad-line': ['#9b2c1a', '#e8907f'],
};
const vars = (i) => Object.entries(palette).map(([k, v]) => `--dg-${k}:${v[i]}`).join(';');
document.head.append(Object.assign(document.createElement('style'), { textContent: `:root{${vars(0)}}[data-theme="dark"]{${vars(1)}}` }));
const rgb = (h) => `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ')})`;
// Browsers report some colors as "color(srgb 0.2 0.2 0.2)", so convert those to rgb first.
const asRgb = (c) => c.startsWith('color(srgb') ? `rgb(${c.match(/[\d.]+/g).slice(0, 3).map((v) => Math.round(v * 255)).join(', ')})` : c;
const themed = Object.fromEntries(Object.entries(palette).map(([k, v]) => [rgb(v[0]), k]));

function roughen(svg) {
  const rc = rough.svg(svg);
  let seed = 7;
  const draw = (d, css, extra) => rc.path(d, { seed: seed++, roughness: 1.3, strokeWidth: 1.6, stroke: none(css.stroke) ? 'none' : css.stroke, ...extra });
  // Arrows: run the line to the tip and swap the solid head for an open one.
  svg.querySelectorAll('g.edge').forEach((edge) => {
    const line = edge.querySelector('path:not(.marker)');
    const head = edge.querySelector('path.marker');
    if (!line) return;
    if (/invisible/.test(line.getAttribute('class'))) return line.remove(); // Mermaid's ~~~ links only affect layout
    const css = getComputedStyle(line);
    const p = head && head.getAttribute('d').match(/-?[\d.]+/g).map(Number);
    const isArrow = p?.length === 6;
    const g = draw(line.getAttribute('d') + (isArrow ? `L${p[0]},${p[1]}` : ''), css, { roughness: 0.9 });
    if (css.strokeDasharray !== 'none') g.setAttribute('stroke-dasharray', css.strokeDasharray);
    if (isArrow) {
      const wide = (x, y) => [p[0] + (x - p[0]) * 1.35, p[1] + (y - p[1]) * 1.35];
      g.append(rc.linearPath([wide(p[2], p[3]), [p[0], p[1]], wide(p[4], p[5])], { seed: seed++, roughness: 0.9, strokeWidth: 1.6, stroke: css.stroke }));
      head.remove();
    }
    line.replaceWith(g);
  });
  // Keep lines from running through text that sits on them.
  svg.querySelectorAll('text').forEach((t) => {
    if (t.closest('.node')) return;
    t.style.cssText += ';paint-order:stroke;stroke:#f7f7f7;stroke-width:5px;stroke-linejoin:round';
    if (t.closest('[class*="actor"]') || /actor/.test(t.getAttribute('class') || '')) t.style.stroke = 'none';
  });
  svg.querySelectorAll('.edgeLabel rect').forEach((r) => r.setAttribute('stroke', 'none'));
  // Every other outlined shape.
  svg.querySelectorAll('rect, circle, ellipse, polygon, line').forEach((el) => {
    if (el.closest('defs, .edgeLabel')) return;
    const css = getComputedStyle(el);
    if (none(css.stroke)) return;
    const n = (k) => Number(el.getAttribute(k) || 0);
    let d;
    if (el.tagName === 'rect') {
      const [x, y, w, h] = ['x', 'y', 'width', 'height'].map(n);
      const r = Math.min(n('rx') || n('ry'), w / 2, h / 2);
      d = r > 0 ? `M${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}H${x + r}A${r},${r} 0 0 1 ${x},${y + h - r}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}Z`
        : `M${x},${y}H${x + w}V${y + h}H${x}Z`;
    } else if (el.tagName === 'polygon') d = `M${el.getAttribute('points').trim()}Z`;
    else if (el.tagName === 'line') d = `M${n('x1')},${n('y1')}L${n('x2')},${n('y2')}`;
    else {
      const rx = n('rx') || n('r'), ry = n('ry') || n('r');
      d = `M${n('cx') - rx},${n('cy')}a${rx},${ry} 0 1 0 ${2 * rx},0a${rx},${ry} 0 1 0 ${-2 * rx},0Z`;
    }
    const fill = none(css.fill) || el.tagName === 'line' ? undefined : css.fill;
    const g = draw(d, css, fill ? { fill, fillStyle: 'solid' } : {});
    if (css.strokeDasharray !== 'none') g.setAttribute('stroke-dasharray', css.strokeDasharray);
    for (const a of ['marker-start', 'marker-end', 'transform']) if (el.hasAttribute(a)) g.setAttribute(a, el.getAttribute(a));
    el.replaceWith(g);
  });
  // Swap each known color for its theme variable, so diagrams follow light and dark live.
  svg.querySelectorAll('*').forEach((el) => {
    const css = getComputedStyle(el);
    const swap = ['fill', 'stroke'].map((k) => [k, themed[asRgb(css[k])]]).filter(([, name]) => name);
    swap.forEach(([k, name]) => el.style.setProperty(k, `var(--dg-${name})`, 'important'));
  });
}

// Posts with "diagram_layout: name" in their front matter keep every box in the same place in every diagram.
// layouts/name.json gives the places: [left, top, width, height]. Words, arrows and colors still come from the
// post's own mermaid blocks. On a wide screen, the post's page shows one diagram that fills in as the reader scrolls.
function readBlock(text) {
  const step = { labels: {}, edges: [], colors: {}, groups: new Set() };
  for (let line of text.split('\n').map((l) => l.trim())) {
    line = line.replace(/(\w+)\["([^"]*)"\]/g, (_, id, label) => { step.labels[id] = label.split(/<br\s*\/?>/); return id; });
    let m;
    if ((m = line.match(/^subgraph (\w+)/))) step.groups.add(m[1]);
    else if ((m = line.match(/^class ([\w,]+) (\w+)/))) m[1].split(',').forEach((id) => { step.colors[id] = m[2]; });
    else if ((m = line.match(/^(\w+)\s*-->\s*(?:\|([^|]*)\|\s*)?(\w+)$/))) step.edges.push({ from: m[1], label: m[2] || '', to: m[3] });
  }
  return step;
}

function drawSteps(layout, steps) {
  const missing = steps.flatMap((s) => Object.keys(s.labels)).filter((id) => !layout.nodes[id]);
  if (missing.length) throw new Error('No place in the layout for: ' + missing);

  const NS = 'http://www.w3.org/2000/svg';
  const make = (tag, attrs, ...kids) => { const el = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v)); el.append(...kids); return el; };
  const svg = make('svg', { viewBox: `-4 -4 ${layout.size[0] + 8} ${layout.size[1] + 8}`, role: 'img' });
  const layers = ['group', 'edge', 'node'].map((name) => make('g', { class: name }));
  svg.append(...layers);
  const rc = rough.svg(svg);
  const seedOf = (id) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7); // same wobble every time
  const paint = (g, fill, stroke) => { g.querySelectorAll('path').forEach((p) => { if (p.getAttribute('fill') !== 'none') p.style.fill = fill; if (p.getAttribute('stroke') !== 'none') p.style.stroke = stroke; }); return g; };
  const words = (lines, x, y, anchor = 'middle') => make('text', { x, y: y - (lines.length - 1) * 9 + 5, 'text-anchor': anchor }, ...lines.map((l, n) => { const t = make('tspan', { x, dy: n ? 18 : 0 }); t.textContent = l; return t; }));

  const drawBox = (id, lines, color, group) => {
    const [x, y, w, h] = layout.nodes[id];
    const box = rc.rectangle(x, y, w, h, { seed: seedOf(id), roughness: 1.3, strokeWidth: 1.6, stroke: '#333', ...(group && !color ? {} : { fill: '#fff', fillStyle: 'solid' }) });
    paint(box, `var(--dg-${color || 'node'})`, `var(--dg-${color ? color + '-line' : 'ink'})`);
    return make('g', {}, box, group ? words(lines, x + 12, y + 14, 'start') : words(lines, x + w / 2, y + h / 2));
  };
  const drawEdge = ({ from, to, label }) => {
    const [ax, ay, aw, ah] = layout.nodes[from], [bx, by, bw, bh] = layout.nodes[to];
    let path = layout.edges?.[`${from}>${to}`];
    if (!path) {
      const l = Math.max(ax, bx), r = Math.min(ax + aw, bx + bw);
      if (l < r) path = ay < by ? [[(l + r) / 2, ay + ah], [(l + r) / 2, by]] : [[(l + r) / 2, ay], [(l + r) / 2, by + bh]];
      else { const y = (Math.max(ay, by) + Math.min(ay + ah, by + bh)) / 2; path = ax < bx ? [[ax + aw, y], [bx, y]] : [[ax, y], [bx + bw, y]]; }
    }
    const [tx, ty] = path.at(-1), [px, py] = path.at(-2), len = Math.hypot(tx - px, ty - py), ux = (tx - px) / len, uy = (ty - py) / len;
    const tip = (s) => [tx - ux * 9 + s * uy * 6, ty - uy * 9 + s * ux * 6];
    const o = { seed: seedOf(from + to), roughness: 0.7, strokeWidth: 1.6, stroke: '#333' };
    const g = make('g', {}, paint(rc.linearPath(path, o), '', 'var(--dg-ink)'), paint(rc.linearPath([tip(1), [tx, ty], tip(-1)], o), '', 'var(--dg-ink)'));
    if (label) {
      const [sx, sy] = path[0], flat = Math.abs(uy) < 0.5;
      g.append(words([label], (sx + tx) / 2, (sy + ty) / 2 - (flat ? 14 : 2)));
    }
    return g;
  };

  // Draw each different version of each part once, and note which steps show it.
  const drawn = new Map();
  const add = (n, key, layer, draw) => {
    if (!drawn.has(key)) { const el = draw(); el.classList.add('part'); layers[layer].append(el); drawn.set(key, { el, on: new Set() }); }
    drawn.get(key).on.add(n);
  };
  steps.forEach((s, n) => {
    Object.entries(s.labels).forEach(([id, lines]) => add(n, JSON.stringify([id, lines, s.colors[id]]), s.groups.has(id) ? 0 : 2, () => drawBox(id, lines, s.colors[id], s.groups.has(id))));
    s.edges.forEach((e) => add(n, JSON.stringify(e), 1, () => drawEdge(e)));
  });
  const say = steps.map((s) => 'Diagram: ' + s.edges.map((e) => `${s.labels[e.from].join(' ')}, then ${e.label ? e.label + ', ' : ''}to ${s.labels[e.to].join(' ')}`).join('. '));

  const show = (n) => {
    drawn.forEach(({ el, on }) => el.classList.toggle('on', on.has(n)));
    svg.setAttribute('aria-label', say[n]);
  };
  // Trim the empty space above and below what a step shows. The width stays, so boxes line up between steps.
  const crop = (n) => {
    const tall = Object.keys(steps[n].labels).map((id) => layout.nodes[id]);
    const top = Math.min(...tall.map((b) => b[1])) - 6, bottom = Math.max(...tall.map((b) => b[1] + b[3])) + 6;
    svg.setAttribute('viewBox', `-4 ${top} ${layout.size[0] + 8} ${bottom - top}`);
  };
  return { svg, show, crop };
}

function buildPost(post, layout) {
  const blocks = [...post.querySelectorAll('code.language-mermaid, .language-mermaid code')].map((c) => c.closest('div.language-mermaid') || c.closest('pre'));
  const steps = blocks.map((b) => readBlock(b.textContent));
  const all = drawSteps(layout, steps);
  const parts = blocks.map((b) => b.closest('.beside'));
  blocks.forEach((b, n) => {
    const one = drawSteps(layout, [steps[n]]), box = document.createElement('div');
    one.show(0); one.crop(0);
    box.className = 'mermaid-out fixed-diagram';
    box.append(one.svg);
    b.replaceWith(box);
  });
  const entry = document.querySelector('#content > .post > .entry');
  if (!parts.length || !parts.every((p) => p && p.parentNode === entry)) return; // the home page, or no text beside

  const story = document.createElement('div'), text = document.createElement('div'), panel = document.createElement('div');
  story.className = 'story'; text.className = 'story-text'; panel.className = 'story-panel fixed-diagram';
  parts[0].before(story);
  // The story ends with the last diagram's section, so the diagram scrolls away after that.
  while (!text.contains(parts.at(-1))) text.append(story.nextSibling);
  panel.append(all.svg); story.append(text, panel);

  let now = -1;
  const update = () => {
    // A section takes over once its top is in the upper third of the window.
    const n = Math.max(0, parts.findLastIndex((p) => p.getBoundingClientRect().top < innerHeight * 0.35));
    if (n !== now) all.show(now = n);
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
}
for (const post of document.querySelectorAll('[data-diagram-layout]')) {
  try {
    const file = await fetch(`/js/diagrams/layouts/${post.dataset.diagramLayout}.json`);
    if (file.ok) buildPost(post, await file.json());
  } catch (e) { console.error('fixed diagram', e); } // any blocks left over are drawn by Mermaid below
}

let i = 0;
for (const code of document.querySelectorAll('code.language-mermaid, .language-mermaid code')) {
  try {
    const { svg } = await mermaid.render(`mmd-${i++}`, code.textContent);
    const box = document.createElement('div');
    box.className = 'mermaid-out';
    box.innerHTML = svg;
    (code.closest('div.language-mermaid') || code.closest('pre')).replaceWith(box);
    roughen(box.querySelector('svg'));
  } catch (e) { console.error('mermaid', e); }
}
