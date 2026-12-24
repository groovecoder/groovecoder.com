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
