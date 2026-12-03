/* Scrollytelling for "ORDA: An Ontology for Research Data Access" */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = ms => (reduce ? 0 : ms);
  const W = 640, H = 560;
  // Oxford brand palette
  const C = { aqua: '#00AAB4', pink: '#E6007E', ochre: '#E2C044', grey: '#789E9E', sky: '#B9D6F2', lilac: '#D1BDD5', ink: '#002147', muted: '#4C6A8C', line: '#D5DEEA', bg: '#002147', panel: '#FFFFFF' };
  const AQT = '#007C84', OCT = '#8A6D00';
  const RET = { vector: C.grey, graph: C.ochre, rrf: C.aqua };
  const svg = d3.select('#viz');
  const fmt = d3.format(',.0f');
  const rng = d3.randomLcg(42);
  const normal = d3.randomNormal.source(rng);

  const scenes = {};
  let current = null;
  const make = id => (lastMade = scenes[id] = { id, g: svg.append('g').attr('class', 'scene').attr('id', 's-' + id) });
  // Panel titles live in an HTML caption above the graphic (Title Case, no prefix)
  const small = new Set(['a','an','the','of','on','in','per','vs','from','to','and','or','at','by','for']);
  const up = w => w.replace(/^([(\[]?)(\p{L})/u, (m, p, c) => p + c.toUpperCase());
  const titleCase = t => { const ws = t.replace(/^\/\/\s*/, '').split(' '); return ws.map((w, i) => {
    const force = i === 0 || i === ws.length - 1 || /[:]$/.test(ws[i - 1] || '');
    if (!force && small.has(w.toLowerCase())) return w.toLowerCase();
    return w.split('-').map(up).join('-'); }).join(' '); };
  const cap = document.getElementById('vizTitle');
  let lastMade = null;
  const title = (g, t) => {
    const sc = lastMade;
    const o = { attr: () => o, text: v => { sc.title = titleCase(v); if (current === sc.id) cap.textContent = sc.title; return o; } };
    return o.text(t);
  };

  function countUp(sel, to, f, ms = 1400, from = 0) {
    sel.transition().duration(D(ms)).ease(d3.easeCubicOut)
      .tween('text', function () { const i = d3.interpolate(from, to); return t => (this.textContent = f(i(t))); });
  }


  /* ---------- helpers ---------- */
  const box = (g, x, y, w, h, label, o = {}) => {
    const b = g.append('g').attr('transform', `translate(${x},${y})`);
    b.append('rect').attr('width', w).attr('height', h).attr('fill', o.fill || C.panel).attr('stroke', o.stroke || 'rgba(0,33,71,.7)').attr('stroke-width', o.sw || 1.5);
    b.append('text').attr('x', w / 2).attr('y', o.sub ? h / 2 - 2 : h / 2 + 5).attr('text-anchor', 'middle').attr('class', 'lbl').style('font-weight', 700).style('font-size', (o.fs || 14) + 'px').style('fill', o.color || C.ink).text(label);
    if (o.sub) b.append('text').attr('x', w / 2).attr('y', h / 2 + 15).attr('text-anchor', 'middle').attr('class', 'lbl-s').style('font-size', '11px').text(o.sub);
    b.meta = { x, y, w, h, label, sub: o.sub };
    return b;
  };
  const person = (g, cx, cy, label, s = 1) => {
    const p = g.append('g').attr('transform', `translate(${cx},${cy}) scale(${s})`);
    p.append('circle').attr('cy', -40).attr('r', 20).attr('fill', C.ink);
    p.append('path').attr('d', 'M-34,60 V18 Q-34,-14 0,-14 Q34,-14 34,18 V60 Z').attr('fill', C.ink);
    label.split(' ').forEach((w, i) => p.append('text').attr('y', 30 + i * 12).attr('text-anchor', 'middle').attr('class', 'num').style('fill', '#fff').style('font-size', '9.5px').text(w.toUpperCase()));
    return p;
  };
  const wrap = (text, width) => { // returns lines for ~Arial 11px
    const words = text.split(' '), lines = []; let cur = '';
    words.forEach(w => { if ((cur + ' ' + w).trim().length * 5.6 > width && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    lines.push(cur); return lines;
  };
  const drawIn = (sel, ms, delay = 0) => sel.each(function () {
    const L = this.getTotalLength(); d3.select(this).attr('stroke-dasharray', `${L} ${L}`).attr('stroke-dashoffset', L)
      .transition().delay(D(delay)).duration(D(ms)).ease(d3.easeCubicInOut).attr('stroke-dashoffset', 0)
      .on('end', function () { d3.select(this).attr('stroke-dasharray', d3.select(this).attr('data-dash') || null); });
  });
  const fade = (sel, v, ms = 400, delay = 0) => sel.transition().delay(D(delay)).duration(D(ms)).attr('opacity', v);

  /* ---------- Scene: research APIs closing ---------- */
  {
    const s = make('apis'), g = s.g;
    title(g, 'Research access, then and now');
    const plats = [{ k: 'Twitter API', y: 150 }, { k: 'Reddit API', y: 250 }];
    const R = { x: 470, y: 180, w: 140, h: 70 };
    const pipes = plats.map(p => {
      (s.boxes = s.boxes || {})[p.k.split(' ')[0].toLowerCase()] = box(g, 30, p.y, 150, 50, p.k);
      return g.append('path').attr('d', `M180,${p.y + 25} C320,${p.y + 25} 330,${R.y + R.h / 2} ${R.x},${R.y + R.h / 2}`)
        .attr('fill', 'none').attr('stroke', C.aqua).attr('stroke-width', 3);
    });
    s.boxes.researchers = box(g, R.x, R.y, R.w, R.h, 'Researchers');
    const flow = g.append('g');
    const cuts = g.append('g').attr('opacity', 0);
    pipes.forEach(p => {
      const m = p.node().getPointAtLength(p.node().getTotalLength() * 0.45);
      cuts.append('path').attr('d', `M${m.x - 10},${m.y - 10} L${m.x + 10},${m.y + 10} M${m.x + 10},${m.y - 10} L${m.x - 10},${m.y + 10}`).attr('stroke', C.pink).attr('stroke-width', 4);
    });
    // Golden age: a little rainbow over the open APIs
    const rainbow = g.insert('g', ':first-child').attr('class', 'rainbow');
    const RB = { x: 325, y: 140 };
    ['#FF6B6B', '#FFA94D', '#FFD43B', '#69DB7C', '#4DABF7', '#B197FC'].forEach((c, i) => {
      const r = 110 - i * 9;
      rainbow.append('path').attr('d', `M${RB.x - r},${RB.y} A${r},${r} 0 0 1 ${RB.x + r},${RB.y}`).attr('fill', 'none').attr('stroke', c).attr('stroke-width', 9).attr('stroke-linecap', 'round');
    });
    [-1, 1].forEach(sd => [[0, 0, 13], [-12, 4, 9], [12, 4, 10], [5, -7, 9]].forEach(([dx, dy, r]) =>
      rainbow.append('circle').attr('cx', RB.x + sd * 87 + dx).attr('cy', RB.y + dy).attr('r', r).attr('fill', '#fff').attr('stroke', 'rgba(0,33,71,.12)')));
    rainbow.append('path').attr('id', 'rb-arc').attr('d', `M${RB.x - 124},${RB.y} A124,124 0 0 1 ${RB.x + 124},${RB.y}`).attr('fill', 'none');
    rainbow.append('text').attr('class', 'lbl').style('font-size', '13px').style('font-weight', 700).style('fill', C.ink).style('letter-spacing', '0.03em')
      .append('textPath').attr('href', '#rb-arc').attr('startOffset', '50%').attr('text-anchor', 'middle').text('the golden age of web research');
    [[RB.x - 150, 40, 14], [RB.x + 148, 48, 11], [RB.x - 128, 78, 9], [RB.x + 135, 86, 10]].forEach(([x, y, s]) =>
      rainbow.append('text').attr('x', x).attr('y', y).attr('text-anchor', 'middle').style('font-size', s + 'px').style('fill', '#FFC93C').text('✦'));
    // APIcalypse: the gate slams shut
    cuts.append('text').attr('x', RB.x).attr('y', 92).attr('text-anchor', 'middle').attr('class', 'num').style('fill', C.pink).style('font-size', '36px').style('letter-spacing', '0.02em').text('APIcalypse');
    const gate = cuts.append('g');
    const sign = gate.append('g').attr('transform', 'translate(105,226) rotate(-6)');
    sign.append('path').attr('d', 'M-52,-28 L0,-100 L52,-28').attr('fill', 'none').attr('stroke', C.muted).attr('stroke-width', 1.5);
    sign.append('circle').attr('cy', -100).attr('r', 4).attr('fill', C.ink);
    sign.append('rect').attr('x', -80).attr('y', -28).attr('width', 160).attr('height', 56).attr('rx', 5).attr('fill', C.pink).attr('stroke', '#fff').attr('stroke-width', 3);
    sign.append('text').attr('y', 11).attr('text-anchor', 'middle').attr('class', 'num').style('fill', '#fff').style('font-size', '30px').style('letter-spacing', '0.08em').text('CLOSED');
    const alt = g.append('g').attr('opacity', 0);
    box(alt, 30, 390, 150, 50, 'Data donation');
    box(alt, 30, 465, 150, 50, 'Scraping');
    [415, 490].forEach(y => alt.append('path').attr('d', `M180,${y} C330,${y} 380,${R.y + R.h} ${R.x + 30},${R.y + R.h}`).attr('fill', 'none')
      .attr('stroke', C.grey).attr('stroke-width', 2).attr('stroke-dasharray', '5 5'));
    let timer = null;
    s.enter = mode => {
      if (timer) { timer.stop(); timer = null; }
      const closed = mode === 'closed';
      flow.selectAll('*').interrupt().remove();
      [cuts, alt, rainbow, gate].forEach(x => x.interrupt());
      pipes.forEach(p => p.interrupt());
      if (closed) {
        // APIcalypse: the sign drops, pipes go dead, workarounds appear
        fade(rainbow, 0, 400); fade(cuts, 1, 300);
        const shown = +cuts.attr('opacity') === 1 && gate.attr('transform') === 'translate(0,0)';
        if (!shown) gate.attr('transform', 'translate(0,-200)').transition().duration(D(900)).ease(d3.easeBounceOut).attr('transform', 'translate(0,0)');
        pipes.forEach(p => p.transition().duration(D(500)).attr('opacity', 0.25).attr('stroke-dasharray', '3 6'));
        fade(alt, 1, 500, 600);
        return;
      }
      // Golden age: data keeps flowing until the reader scrolls on
      fade(rainbow, 1, 400); fade(cuts, 0, 300); fade(alt, 0, 300);
      gate.attr('transform', 'translate(0,-200)');
      pipes.forEach(p => p.transition().duration(D(400)).attr('opacity', 1).attr('stroke-dasharray', null));
      const dots = d3.range(14).map(i => ({ p: i % 2, o: (i / 14) }));
      const ds = flow.selectAll('circle').data(dots).join('circle').attr('r', 4).attr('fill', C.ink);
      const t0 = performance.now();
      const step = () => {
        const el = (performance.now() - t0) / 1000;
        ds.each(function (d) {
          const n = pipes[d.p].node(), L = n.getTotalLength(), pt = n.getPointAtLength(((d.o + el * 0.45) % 1) * L);
          d3.select(this).attr('cx', pt.x).attr('cy', pt.y);
        });
      };
      if (reduce) step(); else timer = d3.timer(step);
    };
    s.exit = () => { if (timer) timer.stop(); };
  }


  /* ---------- Scene: the two DSA routes ---------- */
  {
    const s = make('dsa'), g = s.g;
    const ttl = title(g, 'Two routes to platform data');
    const Rs = { x: 30, y: 250, w: 140, h: 60 }, P = { x: 470, y: 250, w: 140, h: 60 }, Dc = { x: 250, y: 410, w: 140, h: 60 };
    s.boxes = { researcher: box(g, Rs.x, Rs.y, Rs.w, Rs.h, 'Researcher'), platform: box(g, P.x, P.y, P.w, P.h, 'Platform') };
    const dscBox = box(g, Dc.x, Dc.y, Dc.w, Dc.h, 'DSC', { stroke: C.pink });
    const top = g.append('g');
    const pTop = top.append('path').attr('d', `M${Rs.x + Rs.w / 2},${Rs.y} C${Rs.x + 70},150 ${P.x + 70},150 ${P.x + P.w / 2},${P.y}`).attr('fill', 'none').attr('stroke', C.aqua).attr('stroke-width', 3);
    top.append('text').attr('x', 320).attr('y', 162).attr('text-anchor', 'middle').attr('class', 'lbl').style('font-weight', 700).style('fill', AQT).text('Art. 40(12) · public data');
    const bot = g.append('g');
    const pBot = bot.append('path').attr('d', `M${Rs.x + Rs.w / 2},${Rs.y + Rs.h} C${Rs.x + 70},${Dc.y + 30} ${Dc.x - 40},${Dc.y + 30} ${Dc.x},${Dc.y + 30} M${Dc.x + Dc.w},${Dc.y + 30} C${P.x + 20},${Dc.y + 30} ${P.x + 70},${Dc.y + 30} ${P.x + P.w / 2},${P.y + P.h}`)
      .attr('fill', 'none').attr('stroke', C.pink).attr('stroke-width', 3);
    bot.append('text').attr('x', 320).attr('y', 505).attr('text-anchor', 'middle').attr('class', 'lbl').style('font-weight', 700).style('fill', C.pink).text('Art. 40(4) · non-public data, vetted researchers only');
    const req = g.append('g').attr('opacity', 0);
    ['Independent from commercial interests', 'Funding disclosed', 'Data security & confidentiality', 'Proportionate, necessary, systemic-risk research'].forEach((t, i) => {
      const y = 92 + i * 30;
      req.append('rect').attr('x', 30).attr('y', y - 13).attr('width', 16).attr('height', 16).attr('fill', 'none').attr('stroke', C.ink);
      req.append('text').attr('x', 56).attr('y', y).attr('class', 'lbl').style('font-size', '13px').text(t);
    });
    const zero = g.append('g').attr('opacity', 0).attr('transform', `translate(${Dc.x + Dc.w + 26},${Dc.y - 34})`);
    zero.append('text').attr('class', 'num').style('font-size', '54px').style('fill', C.pink).text('0');
    zero.append('text').attr('x', 40).attr('y', -26).attr('class', 'lbl-s').text('Art. 40(4) requests');
    zero.append('text').attr('x', 40).attr('y', -12).attr('class', 'lbl-s').text('accepted at time');
    zero.append('text').attr('x', 40).attr('y', 2).attr('class', 'lbl-s').text('of writing');
    s.enter = mode => {
      if (mode === 'routes') {
        ttl.text('Two routes to platform data');
        fade(top, 1, 300); fade(req, 0, 200); fade(zero, 0, 200);
        pBot.attr('stroke-dasharray', null);
        drawIn(pTop, 1000); drawIn(pBot, 1300, 500);
      } else {
        ttl.text('What an Art. 40(4) applicant must show');
        fade(top, 0.12, 400); fade(req, 1, 400, 200);
        req.selectAll('rect').attr('fill', 'none').transition().delay((d, i) => D(500 + i * 300)).duration(D(200)).attr('fill', C.sky);
        pBot.attr('data-dash', '6 6').attr('stroke-dasharray', '6 6');
        fade(zero, 1, 500, 1700);
      }
    };
  }

  /* ---------- Scene: AI raises the load on public bodies ---------- */
  {
    const s = make('load'), g = s.g;
    title(g, 'Requests Are Getting Longer and More Complex');
    const AS = (document.querySelector('.logos img') || { getAttribute: () => 'assets/x' }).getAttribute('src').replace(/[^/]*$/, '');
    const cards = [{ f: 'bbc1', w: 542, h: 262 }, { f: 'bbc2', w: 535, h: 262 }].map((c, i) => {
      const cw = 280, ch = cw * c.h / c.w, x = 30 + i * 300, y = 74;
      const gg = g.append('g').attr('transform', `translate(${x},${y})`);
      gg.append('rect').attr('x', -1).attr('y', -1).attr('width', cw + 2).attr('height', ch + 2).attr('fill', '#fff').attr('stroke', C.line);
      gg.append('image').attr('href', AS + 'news/' + c.f + '.jpg').attr('width', cw).attr('height', ch).attr('preserveAspectRatio', 'xMidYMid meet');
      return gg;
    });
    g.append('text').attr('x', 30).attr('y', 230).style('font-size', '11px').style('fill', C.muted).text('BBC News headlines, 2026');
    const q = g.append('g').attr('transform', 'translate(30,262)');
    q.append('rect').attr('width', 580).attr('height', 250).attr('fill', '#EEF2F8');
    q.append('text').attr('x', 22).attr('y', 58).style('font-size', '54px').style('font-weight', 700).style('fill', C.pink).text('“');
    const quote = 'pieces of regulation that are possibly interconnected semantically and are expressed in a form that makes them accessible to be processed automatically';
    const lines = wrap(quote, 500 * 11 / 19);
    const qt = q.selectAll('text.ql').data(lines).join('text').attr('class', 'ql').attr('x', 52).attr('y', (d, i) => 62 + i * 27).style('font-size', '19px').style('fill', C.ink).text(d => d);
    q.append('text').attr('x', 52).attr('y', 62 + lines.length * 27 + 22).style('font-size', '12px').style('font-weight', 700).style('fill', AQT)
      .text('Guitton, Tamò-Larrieux & Mayer (2022), defining automatically processable regulation');
    s.enter = () => {
      cards.forEach((c, i) => c.interrupt().attr('opacity', 0).transition().delay(D(i * 250)).duration(D(500)).attr('opacity', 1));
      q.interrupt().attr('opacity', 0).transition().delay(D(700)).duration(D(500)).attr('opacity', 1);
      qt.interrupt().attr('opacity', 0).transition().delay((d, i) => D(900 + i * 120)).duration(D(300)).attr('opacity', 1);
    };
    s.exit = () => { cards.forEach(c => c.interrupt()); q.interrupt(); qt.interrupt(); };
  }

  /* ---------- Scene: the system end to end ---------- */
  {
    const s = make('pipe'), g = s.g;
    title(g, 'How the System Fits Together');
    const st = [
      ['Researcher need', 'A research question and the platform data it requires', C.pink],
      ['Graph-RAG over legal graph', 'Answers grounded in the DSA and Delegated Act, with clause citations', C.aqua],
      ['Drafted application', 'Form answers written as an ORDA knowledge graph', C.aqua],
      ['Automated validation', 'Checks that every Article 40 requirement is answered', C.ochre],
    ];
    const X = 74, Y0 = 108, DY = 92;
    const spine = g.append('line').attr('x1', X).attr('x2', X).attr('y1', Y0).attr('y2', Y0 + 3 * DY).attr('stroke', C.line).attr('stroke-width', 3);
    const rows = g.selectAll('g.st').data(st).join('g').attr('class', 'st').attr('transform', (d, i) => `translate(0,${Y0 + i * DY})`);
    rows.append('circle').attr('cx', X).attr('r', 22).attr('fill', '#fff').attr('stroke', d => d[2]).attr('stroke-width', 3);
    rows.append('text').attr('x', X).attr('y', 6).attr('text-anchor', 'middle').attr('class', 'num').style('font-size', '16px').style('fill', C.ink).text((d, i) => i + 1);
    rows.append('text').attr('x', X + 44).attr('y', -4).style('font-size', '16px').style('font-weight', 700).style('fill', C.ink).text(d => d[0]);
    rows.append('text').attr('x', X + 44).attr('y', 17).style('font-size', '12.5px').style('fill', C.muted).text(d => d[1]);
    const groups = [['Researcher', 0, 0, C.pink], ['DSA Assistant', 1, 3, C.aqua]];
    const br = g.selectAll('g.br').data(groups).join('g').attr('class', 'br');
    br.append('line').attr('x1', 600).attr('x2', 600).attr('y1', d => Y0 + d[1] * DY - 24).attr('y2', d => Y0 + d[2] * DY + 24).attr('stroke', d => d[3]).attr('stroke-width', 3);
    br.append('text').attr('x', 590).attr('y', d => Y0 + (d[1] + d[2]) / 2 * DY + 4).attr('text-anchor', 'end').style('font-size', '11px').style('font-weight', 700)
      .style('fill', d => (d[3] === C.aqua ? AQT : d[3] === C.pink ? C.pink : C.muted)).text(d => d[0].toUpperCase());
    const dot = g.append('circle').attr('cx', X).attr('r', 7).attr('fill', C.pink);
    s.enter = () => {
      rows.interrupt().attr('opacity', 0.25).transition().delay((d, i) => D(200 + i * 450)).duration(D(300)).attr('opacity', 1);
      rows.select('circle').interrupt().attr('fill', '#fff').transition().delay((d, i) => D(200 + i * 450)).duration(D(300)).attr('fill', d => d[2]);
      rows.select('text.num').interrupt().style('fill', C.ink).transition().delay((d, i) => D(200 + i * 450)).duration(D(300)).style('fill', '#fff');
      br.interrupt().attr('opacity', 0).transition().delay(D(1850)).duration(D(400)).attr('opacity', 1);
      dot.interrupt().attr('cy', Y0).attr('opacity', 1).transition().delay(D(200)).duration(D(1350)).ease(d3.easeLinear).attr('cy', Y0 + 3 * DY).transition().duration(D(300)).attr('opacity', 0);
    };
    s.exit = () => { rows.interrupt(); rows.select('circle').interrupt(); br.interrupt(); dot.interrupt(); };
  }

  /* ---------- Scene: ORDA across the lifecycle of a request ---------- */
  {
    const s = make('life'), g = s.g;
    const ttl = title(g, 'One Request, One Linked Record');
    const lanes = [['Researcher', C.pink], ['DSC', C.grey], ['Platform', C.aqua]];
    const LY = i => 92 + i * 52;
    const ln = g.selectAll('g.lane').data(lanes).join('g').attr('class', 'lane').attr('transform', (d, i) => `translate(0,${LY(i)})`);
    ln.append('rect').attr('x', 20).attr('y', -20).attr('width', 600).attr('height', 40).attr('fill', d => d[1]).attr('opacity', 0.1);
    ln.append('text').attr('x', 30).attr('y', 5).style('font-size', '11px').style('font-weight', 700).style('fill', C.ink).text(d => d[0].toUpperCase());
    const st = [
      { k: 'draft', n: 'Draft', lane: 0, rec: 'Answers + refs', cls: 'dct:references' },
      { k: 'check', n: 'Self-check', lane: 0, rec: 'Self-check', cls: 'sh:ValidationReport' },
      { k: 'dsc', n: 'Evaluate', lane: 1, rec: 'Reasoned request', cls: 'orda:ReasonedRequest' },
      { k: 'fulfil', n: 'Fulfil', lane: 2, rec: 'Data provided', cls: 'dcat:Distribution' },
      { k: 'verify', n: 'Verify', lane: 0, rec: 'Delivery check', cls: 'sh:ValidationReport' },
    ];
    st.forEach((d, i) => { d.x = 150 + i * 105; d.y = LY(d.lane); d.i = i; });
    const path = g.append('path').attr('fill', 'none').attr('stroke', C.ink).attr('stroke-width', 1.5).attr('stroke-dasharray', '4 4')
      .attr('d', d3.line().curve(d3.curveMonotoneX)(st.map(d => [d.x, d.y])));
    const nodes = g.selectAll('g.sn').data(st).join('g').attr('class', 'sn').attr('transform', d => `translate(${d.x},${d.y})`);
    nodes.append('circle').attr('r', 15).attr('fill', '#fff').attr('stroke', d => lanes[d.lane][1]).attr('stroke-width', 3);
    nodes.append('text').attr('y', 5).attr('text-anchor', 'middle').attr('class', 'num').style('font-size', '13px').style('fill', C.ink).text(d => d.i + 1);
    nodes.append('text').attr('y', -22).attr('text-anchor', 'middle').style('font-size', '11px').style('font-weight', 700).style('fill', C.ink).text(d => d.n);
    // the record grows underneath
    const RY = 268, RX = i => 20 + (i + 1) * 102;
    g.append('text').attr('x', 20).attr('y', RY - 26).style('font-size', '11px').style('font-weight', 700).style('fill', C.ink).text('ORDA RECORD FOR APPLICATION 0142');
    const app = g.append('g').attr('transform', `translate(20,${RY})`);
    app.append('rect').attr('width', 90).attr('height', 46).attr('fill', C.pink);
    app.append('text').attr('x', 45).attr('y', 20).attr('text-anchor', 'middle').style('font-size', '11.5px').style('font-weight', 700).style('fill', '#fff').text('Request 0142');
    app.append('text').attr('x', 45).attr('y', 35).attr('text-anchor', 'middle').style('font-size', '7.5px').style('fill', '#fff').text('orda:DataAccessRequest');
    const recs = g.selectAll('g.rc').data(st).join('g').attr('class', 'rc').attr('transform', d => `translate(${RX(d.i)},${RY})`);
    recs.append('line').attr('x1', -12).attr('x2', 0).attr('y1', 23).attr('y2', 23).attr('stroke', C.ink).attr('marker-end', null);
    recs.append('rect').attr('width', 90).attr('height', 46).attr('fill', '#fff').attr('stroke', d => lanes[d.lane][1]).attr('stroke-width', 2);
    recs.append('text').attr('x', 45).attr('y', 19).attr('text-anchor', 'middle').style('font-size', '10.5px').style('font-weight', 700).style('fill', C.ink).text(d => d.rec);
    recs.append('text').attr('x', 45).attr('y', 34).attr('text-anchor', 'middle').style('font-size', '7.8px').style('fill', C.muted).text(d => d.cls);
    // Turtle for the current step
    const code = g.append('g').attr('transform', `translate(20,${RY + 72})`);
    code.append('rect').attr('width', 600).attr('height', 168).attr('fill', '#0a1626');
    const head = code.append('text').attr('x', 16).attr('y', 24).style('font-size', '11.5px').style('font-weight', 700).style('fill', C.aqua);
    const body = code.append('g');
    const TTL = {
      draft: ['ex:request_0142 a orda:Art40_4_DataAccessRequest ;', '    orda:hasAccessJustification ex:necessity_1 .', 'ex:necessity_1 a orda:NecessityStatement ;', '    rdfs:comment "Posts from 2024 only, to compare before and after the policy change" ;', '    dct:references dsa:art40_8_e , da:art8_2 .'],
      check: ['ex:check_1 a sh:ValidationReport ;', '    sh:conforms true ;', '    prov:used ex:request_0142 ;', '    prov:wasAssociatedWith ex:researcher_1 .', 'ex:request_0142 orda:hasStatusEvent [ orda:eventStatus orda:StatusSubmitted ] .'],
      dsc: ['ex:request_0142 orda:assessedBy ex:dsc_ie ;', '    orda:resultsIn ex:reasoned_0142 ;', '    orda:hasStatusEvent [ orda:eventStatus orda:StatusReasonedRequestFormulated ;', '        orda:eventActor ex:dsc_ie ; orda:eventDate "2026-05-04"^^xsd:date ] .', 'ex:reasoned_0142 a orda:ReasonedRequest ;', '    orda:issuedBy ex:dsc_ie ; orda:issuedTo orda:XVLOP .'],
      fulfil: ['ex:request_0142 orda:hasStatusEvent [ orda:eventStatus orda:StatusDataProvided ;', '        orda:eventActor orda:XVLOP ] .', 'ex:delivery_0142 a dcat:Distribution ;', '    orda:dataRequestedBy ex:request_0142 ;', '    orda:isCatalogueEntryOf ex:x_catalogue ;', '    orda:hasMeasure ex:secure_environment .'],
      verify: ['ex:verify_1 a sh:ValidationReport ;', '    sh:conforms false ;', '    sh:result [ a sh:ValidationResult ;', '        sh:focusNode ex:delivery_0142 ;', '        sh:resultPath as:viewCount ;', '        sh:resultMessage "Requested in ex:request_0142, not delivered" ] .'],
    };
    const HEAD = { draft: 'Step 1 · each justification cites the provisions it relies on', check: 'Step 2 · the researcher runs the completeness shapes, then submits', dsc: 'Step 3 · the DSC of establishment issues a reasoned request to the platform',
      fulfil: 'Step 4 · the platform records the data it provided against the request', verify: 'Step 5 · the delivery is checked against the original request' };
    s.enter = mode => {
      const k = Math.max(0, st.findIndex(d => d.k === mode));
      nodes.interrupt().transition().duration(D(400)).attr('opacity', d => (d.i <= k ? 1 : 0.3));
      nodes.select('circle').transition().duration(D(400)).attr('fill', d => (d.i === k ? lanes[d.lane][1] : '#fff'));
      nodes.select('text.num').transition().duration(D(400)).style('fill', d => (d.i === k ? '#fff' : C.ink));
      recs.interrupt().transition().duration(D(500)).attr('opacity', d => (d.i <= k ? 1 : 0)).attr('transform', d => `translate(${RX(d.i)},${d.i <= k ? RY : RY - 14})`);
      recs.select('rect').attr('stroke', d => (mode === 'verify' && d.k === 'verify' ? C.pink : lanes[d.lane][1]));
      head.text(HEAD[st[k].k]);
      body.selectAll('text').remove();
      body.selectAll('text').data(TTL[st[k].k]).join('text').attr('x', 16).attr('y', (d, i) => 52 + i * 21).attr('xml:space', 'preserve').style('white-space', 'pre')
        .style('font-size', '11.5px').style('fill', d => (/sh:conforms false|resultMessage/.test(d) ? '#ff7ab8' : /^ex:/.test(d) ? C.ochre : '#d9e6f5')).text(d => d)
        .attr('opacity', 0).transition().delay((d, i) => D(200 + i * 90)).duration(D(200)).attr('opacity', 1);
    };
    s.exit = () => { nodes.interrupt(); recs.interrupt(); body.selectAll('text').interrupt(); };
  }

  /* ---------- Scene: Art. 40(4) timeline ---------- */
  {
    const s = make('time'), g = s.g;
    title(g, 'Article 40(4): Years in Force, No Known Data Delivered');
    const t = d => d.getFullYear() + d.getMonth() / 12 + (d.getDate() - 1) / 365;
    const x = d3.scaleLinear().domain([2022.75, 2027.0]).range([50, 600]);
    const Y = 300;
    const axis = g.append('line').attr('x1', x(2022.75)).attr('x2', x(2027)).attr('y1', Y).attr('y2', Y).attr('stroke', 'rgba(0,33,71,.6)').attr('stroke-width', 2);
    const yrs = g.selectAll('g.yr').data([2023, 2024, 2025, 2026]).join('g').attr('class', 'yr').attr('transform', d => `translate(${x(d)},${Y})`);
    yrs.append('line').attr('y1', -6).attr('y2', 6).attr('stroke', 'rgba(0,33,71,.6)');
    yrs.append('text').attr('y', 24).attr('text-anchor', 'middle').style('font-size', '12px').style('font-weight', 700).style('fill', 'rgba(0,33,71,.75)').text(d => d);
    // the period in which 40(4) was law but no request is known to have succeeded
    const gap = g.append('rect').attr('x', x(t(new Date(2024, 1, 17)))).attr('y', Y - 5).attr('height', 10).attr('width', 0).attr('fill', C.pink);
    const ev = [
      { d: new Date(2022, 10, 16), k: 'Nov 2022', l: ['DSA enters', 'into force'], up: 1, h: 70 },
      { d: new Date(2023, 7, 25), k: 'Aug 2023', l: ['Duties apply to the', 'largest platforms'], up: 0, h: 70 },
      { d: new Date(2024, 1, 17), k: 'Feb 2024', l: ['DSA fully', 'applicable'], up: 1, h: 150 },
      { d: new Date(2025, 6, 2), k: 'Jul 2025', l: ['Delegated Act', 'on data access'], up: 0, h: 150 },
      { d: new Date(2025, 9, 29), k: 'Oct 2025', l: ['Data access portal', 'opens'], up: 1, h: 70 },
      { d: new Date(2026, 4, 19), k: 'May 2026', l: ['49 applications', 'being assessed'], up: 0, h: 70 },
      { d: new Date(2026, 6, 15), k: 'Jul 2026', l: ['77 applications,', 'no known successes'], up: 1, h: 150, hot: 1 },
    ];
    const eg = g.selectAll('g.ev').data(ev).join('g').attr('class', 'ev').attr('transform', d => `translate(${x(t(d.d))},${Y})`);
    eg.append('line').attr('y1', 0).attr('y2', d => (d.up ? -d.h : d.h)).attr('stroke', d => (d.hot ? C.pink : 'rgba(0,33,71,.4)'));
    eg.append('circle').attr('r', 5).attr('fill', d => (d.hot ? C.pink : C.aqua));
    const lab = eg.append('g').attr('transform', d => `translate(0,${d.up ? -d.h - 46 : d.h + 18})`);
    lab.append('text').attr('text-anchor', 'middle').style('font-size', '12px').style('font-weight', 700).style('fill', d => (d.hot ? C.pink : AQT)).text(d => d.k);
    lab.each(function (d) { d.l.forEach((ln, i) => d3.select(this).append('text').attr('y', 17 + i * 15).attr('text-anchor', 'middle').style('font-size', '12px').style('fill', C.ink).text(ln)); });
    const zero = g.append('g').attr('transform', `translate(${x(2023.3)},${Y + 225})`).attr('opacity', 0);
    zero.append('text').attr('text-anchor', 'middle').attr('class', 'num').style('font-size', '44px').style('font-weight', 700).style('fill', C.pink).text('0');
    zero.append('text').attr('y', 24).attr('text-anchor', 'middle').style('font-size', '12px').style('fill', C.ink).text('known successful Article 40(4) requests');
    s.enter = () => {
      eg.interrupt().attr('opacity', 0).transition().delay((d, i) => D(150 + i * 180)).duration(D(350)).attr('opacity', 1);
      gap.interrupt().attr('width', 0).transition().delay(D(500)).duration(D(1800)).ease(d3.easeCubicInOut).attr('width', x(t(new Date(2026, 6, 15))) - x(t(new Date(2024, 1, 17))));
      zero.interrupt().attr('opacity', 0).transition().delay(D(1700)).duration(D(500)).attr('opacity', 1);
    };
    s.exit = () => { eg.interrupt(); gap.interrupt(); zero.interrupt(); };
  }

  /* ---------- Scene: the two gaps ---------- */
  {
    const s = make('gap'), g = s.g;
    const ttl = title(g, 'The techno-legal gap');
    const legal = g.append('g');
    person(legal, 110, 360, 'Computer scientist');
    person(legal, 530, 360, 'Legal expert');
    const bubble = (x, lines, mono) => {
      const b = legal.append('g').attr('transform', `translate(${x},120)`);
      b.append('rect').attr('width', 200).attr('height', 132).attr('fill', C.panel).attr('stroke', 'rgba(0,33,71,.6)');
      b.selectAll('text').data(lines).join('text').attr('x', 14).attr('y', (d, i) => 28 + i * 24).style('font-size', '13px').style('fill', mono ? AQT : OCT).text(d => d);
      return b;
    };
    const b1 = bubble(10, ['SELECT post_id, reach', 'FROM recommendations', 'WHERE country = "DE"', 'GROUP BY topic;']);
    const b2 = bubble(430, ['Art. 40(8)(a) DSA', 'Recital 13, Delegated Act', 'Art. 34(1) systemic risks', 'Directive 2019/790, Art. 2']);
    const chasm = legal.append('g');
    chasm.append('path').attr('d', 'M320,100 L306,170 L330,240 L304,310 L328,380 L310,450 L320,520').attr('fill', 'none').attr('stroke', C.pink).attr('stroke-width', 3);
    chasm.append('text').attr('x', 320).attr('y', 545).attr('text-anchor', 'middle').attr('class', 'num').style('fill', C.pink).style('font-size', '14px').style('letter-spacing', '0.1em').text('TECHNO-LEGAL GAP');
    const inter = g.append('g').attr('opacity', 0);
    const N = [{ k: 'Researchers', d: 'application form', x: 70, y: 150 }, { k: 'DSCs', d: 'regulator portal', x: 430, y: 150 }, { k: 'Platforms', d: 'data catalogue', x: 250, y: 380 }];
    const ed = [[0, 1], [1, 2], [2, 0]];
    const cen = n => [n.x + 70, n.y + 35];
    const edges = inter.selectAll('line').data(ed).join('line').attr('x1', d => cen(N[d[0]])[0]).attr('y1', d => cen(N[d[0]])[1]).attr('x2', d => cen(N[d[1]])[0]).attr('y2', d => cen(N[d[1]])[1])
      .attr('stroke', C.pink).attr('stroke-width', 2).attr('stroke-dasharray', '6 6');
    ed.forEach(([a, b]) => {
      const [x1, y1] = cen(N[a]), [x2, y2] = cen(N[b]);
      inter.append('circle').attr('cx', (x1 + x2) / 2).attr('cy', (y1 + y2) / 2).attr('r', 13).attr('fill', '#fff').attr('stroke', C.pink);
      inter.append('text').attr('x', (x1 + x2) / 2).attr('y', (y1 + y2) / 2 + 5).attr('text-anchor', 'middle').attr('class', 'num').style('fill', C.pink).text('?');
    });
    N.forEach(n => box(inter, n.x, n.y, 140, 70, n.k, { sub: n.d }));
    inter.append('text').attr('x', 320).attr('y', 520).attr('text-anchor', 'middle').attr('class', 'num').style('fill', C.pink).style('font-size', '14px').style('letter-spacing', '0.1em').text('NO SHARED, MACHINE-READABLE RECORD');
    s.enter = mode => {
      if (mode === 'legal') {
        ttl.text('The techno-legal gap');
        fade(inter, 0, 200); fade(legal, 1, 300);
        [b1, b2].forEach((b, i) => b.selectAll('text').attr('opacity', 0).transition().delay((d, j) => D(300 + i * 500 + j * 220)).duration(D(150)).attr('opacity', 1));
        drawIn(chasm.select('path'), 900, 1500);
      } else {
        ttl.text('The interoperability gap');
        fade(legal, 0, 300); fade(inter, 1, 400, 200);
        edges.attr('stroke-dashoffset', 0).transition().delay(D(400)).duration(D(4000)).ease(d3.easeLinear).attr('stroke-dashoffset', -60);
      }
    };
  }

  /* ---------- Scene: the RRF retriever, redrawn from Figure 4 of the paper ---------- */
  {
    const s = make('ret'), g = s.g;
    title(g, 'Graph RAG RRF Retriever');
    const FILL = '#BFEDF4', INK = C.ink;
    g.append('defs').append('marker').attr('id', 'retArr').attr('viewBox', '0 0 10 10').attr('refX', 9).attr('refY', 5)
      .attr('markerWidth', 7).attr('markerHeight', 7).attr('orient', 'auto-start-reverse')
      .append('path').attr('d', 'M0,0 L10,5 L0,10 z').attr('fill', INK);
    const icon = {
      search: (p, s = 1) => { const i = p.append('g').attr('transform', `scale(${s})`); i.append('circle').attr('r', 7).attr('fill', 'none').attr('stroke', INK).attr('stroke-width', 3.5); i.append('line').attr('x1', 5).attr('y1', 5).attr('x2', 11).attr('y2', 11).attr('stroke', INK).attr('stroke-width', 4).attr('stroke-linecap', 'round'); },
      llm: p => { p.append('path').attr('d', 'M0,-13 Q2,-2 13,0 Q2,2 0,13 Q-2,2 -13,0 Q-2,-2 0,-13 Z').attr('fill', '#fff').attr('stroke', INK).attr('stroke-width', 1.6); p.append('path').attr('d', 'M11,-14 Q12,-11 15,-10 Q12,-9 11,-6 Q10,-9 7,-10 Q10,-11 11,-14 Z').attr('fill', INK); },
      store: p => { p.append('path').attr('d', 'M-11,-12 V12 A11,4 0 0 0 11,12 V-12').attr('fill', '#1E8FA0').attr('stroke', INK).attr('stroke-width', 1.4); p.append('ellipse').attr('cy', -12).attr('rx', 11).attr('ry', 4).attr('fill', '#5CC3D1').attr('stroke', INK).attr('stroke-width', 1.4); },
      embed: p => [[-8, 4], [-2, -2], [4, -7], [6, 2], [-6, -8], [0, 6]].forEach(([x, y]) => p.append('circle').attr('cx', x).attr('cy', y).attr('r', 1.8).attr('fill', INK)),
      blend: p => { p.append('path').attr('d', 'M-9,-14 H9 L6,6 H-6 Z').attr('fill', '#fff').attr('stroke', INK).attr('stroke-width', 1.6); p.append('rect').attr('x', -8).attr('y', 6).attr('width', 16).attr('height', 8).attr('rx', 2).attr('fill', INK); },
      answer: p => p.append('path').attr('d', 'M-15,-12 H15 V10 H-4 L-12,18 V10 H-15 Z').attr('fill', INK),
      question: p => p.append('text').attr('y', 14).attr('text-anchor', 'middle').style('font-size', '40px').style('font-weight', 700).style('fill', INK).text('?'),
    };
    // nodes: [id, x, y, kind, label, stage]
    const N = [
      ['q', 20, 214, 'box', 'Question', 0, 'question'],
      ['kb', 240, 112, 'icon', 'KeyBERT', 1, 'search'],
      ['llm1', 175, 166, 'icon', 'LLM', 1, 'llm'],
      ['emb', 112, 410, 'icon', 'Embedding model', 1, 'embed'],
      ['terms', 300, 112, 'pill', 'Terms', 2],
      ['law', 222, 166, 'pill', 'Law Classifier', 2],
      ['vs', 128, 214, 'box', 'Vector Search', 2, 'search'],
      ['bm1', 420, 112, 'icon', 'BM25', 3, 'search'],
      ['rec', 448, 112, 'pill', 'Recitals', 3],
      ['bm2', 268, 236, 'icon', 'BM25', 3, 'search'],
      ['cvs', 268, 314, 'icon', 'Clause vector store', 3, 'store'],
      ['evs', 268, 400, 'icon', 'Entity vector store', 3, 'store'],
      ['rrf', 352, 214, 'box', 'RRF', 4, 'blend'],
      ['llm2', 490, 400, 'icon', 'LLM', 5, 'llm'],
      ['ans', 530, 214, 'box', 'Answer', 6, 'answer'],
    ];
    const BW = 94, BH = 104, PH = 24;
    const pw = l => l.length * 7 + 22;
    const nodes = g.selectAll('g.rn').data(N).join('g').attr('class', 'rn').attr('transform', d => `translate(${d[1]},${d[2]})`);
    nodes.each(function (d) {
      const n = d3.select(this);
      if (d[3] === 'box') {
        n.append('rect').attr('width', BW).attr('height', BH).attr('rx', 10).attr('fill', FILL);
        const ls = d[4].split(' ');
        ls.forEach((w, i) => n.append('text').attr('x', BW / 2).attr('y', 24 + i * 17).attr('text-anchor', 'middle').style('font-size', '15px').style('fill', INK).text(w));
        icon[d[6]](n.append('g').attr('transform', `translate(${BW / 2},${ls.length > 1 ? 74 : 64})`), 1.3);
      } else if (d[3] === 'pill') {
        n.append('rect').attr('y', -PH / 2).attr('width', pw(d[4])).attr('height', PH).attr('rx', 8).attr('fill', FILL);
        n.append('text').attr('x', pw(d[4]) / 2).attr('y', 4.5).attr('text-anchor', 'middle').style('font-size', '12px').style('fill', INK).text(d[4]);
      } else {
        icon[d[6]](n);
        d[4].split(' ').reduce((a, w) => { const L = a[a.length - 1]; (L && (L + ' ' + w).length <= 12) ? (a[a.length - 1] = L + ' ' + w) : a.push(w); return a; }, [])
          .forEach((t, i) => n.append('text').attr('y', 28 + i * 12).attr('text-anchor', 'middle').style('font-size', '10.5px').style('fill', INK).text(t));
      }
    });
    const P = Object.fromEntries(N.map(d => [d[0], d]));
    const qx = P.q[1] + BW / 2, vsx = P.vs[1] + BW / 2, rrfL = P.rrf[1], rrfB = P.rrf[2] + BH, ansx = P.ans[1] + BW / 2;
    // edges: [path, stage]
    const E = [
      [`M${qx - 20},${P.q[2]} V112 H${P.kb[1] - 14}`, 1],
      [`M${qx + 6},${P.q[2]} V166 H${P.llm1[1] - 16}`, 1],
      [`M${qx},${P.q[2] + BH} V410 H${P.emb[1] - 16}`, 1],
      [`M${P.kb[1] + 14},112 H${P.terms[1] - 4}`, 2],
      [`M${P.llm1[1] + 16},166 H${P.law[1] - 4}`, 2],
      [`M${P.emb[1] + 14},410 H${vsx} V${P.vs[2] + BH + 4}`, 2],
      [`M${P.terms[1] + pw('Terms') + 4},112 H${P.bm1[1] - 14}`, 3],
      [`M${P.vs[1] + BW + 4},236 H${P.bm2[1] - 16}`, 3],
      [`M${P.vs[1] + BW + 4},314 H${P.cvs[1] - 16}`, 3],
      [`M${vsx + 20},${P.vs[2] + BH} V400 H${P.evs[1] - 16}`, 3],
      [`M${P.law[1] + pw('Law Classifier') + 4},166 H${rrfL + 30} V${P.rrf[2] - 4}`, 4],
      [`M${P.bm2[1] + 16},240 C${rrfL - 30},240 ${rrfL - 30},264 ${rrfL - 4},264`, 4],
      [`M${P.cvs[1] + 16},310 C${rrfL - 30},310 ${rrfL - 30},266 ${rrfL - 4},266`, 4],
      [`M${P.evs[1] + 16},396 C${rrfL - 22},380 ${rrfL - 30},284 ${rrfL - 4},268`, 4],
      [`M${P.rrf[1] + BW / 2},${rrfB} V400 H${P.llm2[1] - 18}`, 5],
      [`M${P.rec[1] + pw('Recitals') / 2},124 V${P.llm2[2] - 18}`, 5],
      [`M${P.llm2[1] + 18},400 H${ansx} V${P.ans[2] + BH + 4}`, 6],
    ];
    const edges = g.insert('g', 'g.rn').selectAll('path').data(E).join('path').attr('d', d => d[0]).attr('fill', 'none')
      .attr('stroke', INK).attr('stroke-width', 1.3).attr('marker-end', 'url(#retArr)');
    const frame = g.insert('rect', ':first-child').attr('x', 6).attr('y', 84).attr('width', 626).attr('height', 372).attr('rx', 16).attr('fill', '#fff').attr('stroke', INK).attr('stroke-width', 1.3);
    const T = 450;
    s.enter = () => {
      nodes.interrupt().attr('opacity', 0).transition().delay(d => D(200 + d[5] * T)).duration(D(350)).attr('opacity', 1);
      edges.interrupt().each(function () { const L = this.getTotalLength(); d3.select(this).attr('stroke-dasharray', `${L} ${L}`).attr('stroke-dashoffset', L).attr('marker-end', null); })
        .transition().delay(d => D(200 + (d[1] - 0.6) * T)).duration(D(T * 0.6)).ease(d3.easeLinear).attr('stroke-dashoffset', 0)
        .on('end', function () { d3.select(this).attr('stroke-dasharray', null).attr('marker-end', 'url(#retArr)'); });
    };
    s.exit = () => { nodes.interrupt(); edges.interrupt().attr('stroke-dasharray', null).attr('stroke-dashoffset', 0).attr('marker-end', 'url(#retArr)'); };
  }

  /* ---------- Scene: the DSA Assistant app and ORDA ---------- */
  {
    const s = make('app'), g = s.g;
    const ttl = title(g, 'The DSA Assistant');
    const LIGHT = '#F1F4F9', DARK = '#1d2b3d';
    // wizard
    const wz = g.append('g');
    wz.append('rect').attr('x', 40).attr('y', 90).attr('width', 560).attr('height', 420).attr('rx', 10).attr('fill', LIGHT);
    wz.append('text').attr('x', 320).attr('y', 140).attr('text-anchor', 'middle').style('font-size', '11px').style('letter-spacing', '0.12em').style('fill', '#6b7a90').text('DSA ARTICLE 40 · RESEARCH DATA ACCESS');
    wz.append('text').attr('x', 320).attr('y', 178).attr('text-anchor', 'middle').style('font-size', '24px').style('font-weight', 700).style('fill', DARK).text('Who are you?');
    const opt = (gg, x, y, w, h, t, col) => { const o = gg.append('g').attr('transform', `translate(${x},${y})`); o.append('rect').attr('width', w).attr('height', h).attr('rx', 8).attr('fill', col);
      o.append('text').attr('x', w / 2).attr('y', h / 2 + 5).attr('text-anchor', 'middle').style('font-size', '15px').style('fill', DARK).text(t); return o; };
    const lvl1 = wz.append('g');
    const bR = opt(lvl1, 80, 220, 230, 190, 'Researcher', '#C5D9EF'); opt(lvl1, 330, 220, 230, 190, 'Someone else', '#E5D7EA');
    const lvl2 = wz.append('g').attr('opacity', 0);
    opt(lvl2, 80, 205, 480, 26, 'Researcher', '#C5D9EF');
    lvl2.append('text').attr('x', 135).attr('y', 262).attr('text-anchor', 'middle').style('font-size', '12px').style('fill', '#6b7a90').text('A student');
    ['Bachelor', 'Masters', 'PhD'].forEach((t, i) => opt(lvl2, 80, 274 + i * 64, 110, 54, t, '#C5D9EF'));
    opt(lvl2, 205, 246, 170, 236, 'Academic', '#C5D9EF'); opt(lvl2, 390, 246, 170, 236, 'Other researcher', '#C5D9EF');
    const cursor = wz.append('path').attr('d', 'M0,0 L0,18 L5,13 L9,22 L12,21 L8,12 L15,12 Z').attr('fill', DARK).attr('stroke', '#fff').attr('stroke-width', 1);
    // form + RDF
    const fr = g.append('g').attr('opacity', 0);
    fr.append('rect').attr('x', 20).attr('y', 90).attr('width', 260).attr('height', 430).attr('rx', 8).attr('fill', LIGHT);
    fr.append('rect').attr('x', 296).attr('y', 90).attr('width', 324).attr('height', 430).attr('rx', 8).attr('fill', '#0a1626').attr('stroke', 'rgba(0,33,71,.2)');
    fr.append('text').attr('x', 36).attr('y', 118).style('font-size', '12px').style('font-weight', 700).style('fill', DARK).text('Application form');
    fr.append('text').attr('x', 312).attr('y', 118).style('font-size', '12px').style('font-weight', 700).style('fill', C.aqua).text('application.ttl  (ORDA)');
    const fields = [
      { l: 'Applicant', v: 'Jane Doe' }, { l: 'Organisation', v: 'City University' },
      { l: 'Research question', v: 'How do recommender systems shape exposure to political content?' },
    ];
    const fv = fields.map((f, i) => {
      const y = 150 + i * 105;
      fr.append('text').attr('x', 36).attr('y', y).style('font-size', '11px').style('fill', '#6b7a90').text(f.l);
      fr.append('rect').attr('x', 36).attr('y', y + 8).attr('width', 228).attr('height', i === 2 ? 64 : 30).attr('rx', 4).attr('fill', '#fff').attr('stroke', '#c9d3e0');
      return fr.append('text').attr('x', 44).attr('y', y + 28).style('font-size', '12px').style('fill', DARK);
    });
    const ttlLines = [
      ['ex:applicant_1 a orda:ApplicantResearcher ;', 0], ['    foaf:name "Jane Doe" ;', 0], ['    frapo:isEmployedBy ex:org_1 .', 1],
      ['ex:org_1 a foaf:Organization ;', 1], ['    foaf:name "City University" .', 1],
      ['ex:project_1 a orda:ResearchProject ;', 2], ['    orda:hasResearchQuestion ex:rq_1 .', 2],
      ['ex:rq_1 a orda:ResearchQuestion ;', 2], ['    rdfs:label "How do recommender', 2], ['        systems shape exposure…" .', 2],
    ];
    const code = fr.selectAll('text.code').data(ttlLines).join('text').attr('class', 'code').attr('x', 312).attr('y', (d, i) => 150 + i * 24 + d[1] * 14)
      .attr('xml:space', 'preserve').style('white-space', 'pre').style('font-size', '11.5px')
      .style('fill', d => (d[0].trim().startsWith('ex:') ? C.ochre : '#d9e6f5')).text(d => d[0]);
    const typeInto = (sel, text, delay, ms) => sel.text('').transition().delay(D(delay)).duration(D(ms)).ease(d3.easeLinear)
      .tween('text', function () { return t => { const s2 = text.slice(0, Math.round(t * text.length)); const ws = wrap(s2, 210); d3.select(this).selectAll('tspan').remove(); this.textContent = '';
        ws.forEach((w, k) => d3.select(this).append('tspan').attr('x', 44).attr('dy', k ? 15 : 0).text(w)); }; });
    s.enter = mode => {
      if (mode === 'wizard') {
        ttl.text('The DSA Assistant: who are you?');
        fade(fr, 0, 200); fade(wz, 1, 300);
        lvl1.attr('opacity', 1); lvl2.attr('opacity', 0);
        bR.select('rect').attr('stroke', null);
        cursor.interrupt().attr('transform', 'translate(520,470)').transition().delay(D(500)).duration(D(1100)).ease(d3.easeCubicInOut).attr('transform', 'translate(200,320)')
          .on('end', () => { bR.select('rect').attr('stroke', DARK).attr('stroke-width', 2); fade(lvl1, 0, 250, 300); fade(lvl2, 1, 400, 500);
            cursor.transition().delay(D(900)).duration(D(800)).attr('transform', 'translate(290,360)'); });
      } else {
        ttl.text('Form answers written as ORDA RDF');
        fade(wz, 0, 200); fade(fr, 1, 400);
        code.attr('opacity', 0);
        let t = 300;
        fields.forEach((f, i) => {
          const ms = Math.min(1400, 40 * f.v.length);
          typeInto(fv[i], f.v, t, ms);
          code.filter(d => d[1] === i).transition().delay((d, j) => D(t + ms + j * 120)).duration(D(200)).attr('opacity', 1);
          t += ms + 600;
        });
      }
    };
  }

  /* ---------- Scene: Croissant as a precedent ---------- */
  {
    const s = make('croi'), g = s.g;
    title(g, 'A precedent: the Croissant metadata format');
    g.append('rect').attr('x', 20).attr('y', 90).attr('width', 300).attr('height', 430).attr('rx', 8).attr('fill', '#0a1626').attr('stroke', 'rgba(0,33,71,.2)');
    g.append('text').attr('x', 36).attr('y', 118).style('font-size', '12px').style('font-weight', 700).style('fill', C.aqua).text('croissant.json  (JSON-LD)');
    const js = [
      '{', '  "@type": "sc:Dataset",', '  "name": "example_dataset",', '  "distribution": [{', '    "@type": "cr:FileObject",', '    "encodingFormat": "text/csv"', '  }],',
      '  "recordSet": [{', '    "@type": "cr:RecordSet",', '    "field": [', '      { "@type": "cr:Field",', '        "name": "post_id",', '        "dataType": "sc:Text" },',
      '      { "@type": "cr:Field",', '        "name": "view_count",', '        "dataType": "sc:Integer" }', '    ]', '  }]', '}',
    ];
    const code = g.selectAll('text.cj').data(js).join('text').attr('class', 'cj').attr('x', 36).attr('y', (d, i) => 144 + i * 19.5).attr('xml:space', 'preserve').style('white-space', 'pre')
      .style('font-size', '11px').style('fill', d => (/"name"|dataType/.test(d) ? C.ochre : '#d9e6f5')).text(d => d);
    const X0 = 350, W = 270;
    const row = (y, label, items, col, hot) => {
      const r = g.append('g').attr('transform', `translate(${X0},${y})`);
      r.append('text').attr('y', 0).style('font-size', '11px').style('font-weight', 700).style('fill', 'rgba(0,33,71,.7)').text(label);
      let cx = 0, cy = 10;
      items.forEach(it => {
        const w = it.length * 7 + 18;
        if (cx + w > W) { cx = 0; cy += 32; }
        const c = r.append('g').attr('transform', `translate(${cx},${cy})`);
        c.append('rect').attr('width', w).attr('height', 24).attr('rx', 3).attr('fill', 'none').attr('stroke', hot && hot.includes(it) ? C.pink : col).attr('stroke-width', hot && hot.includes(it) ? 2 : 1);
        c.append('text').attr('x', w / 2).attr('y', 16).attr('text-anchor', 'middle').style('font-size', '12px').style('fill', C.ink).text(it);
        cx += w + 8;
      });
      return r;
    };
    const r1 = row(104, 'Developed with', ['Google', 'Meta', 'Hugging Face', 'NASA', 'Universities'], C.ochre, ['Google', 'Meta']);
    const hub = g.append('g').attr('transform', `translate(${X0},214)`);
    hub.append('rect').attr('width', W).attr('height', 62).attr('fill', C.pink);
    hub.append('text').attr('x', W / 2).attr('y', 27).attr('text-anchor', 'middle').style('font-size', '16px').style('font-weight', 700).style('fill', '#fff').text('Croissant 1.0');
    hub.append('text').attr('x', W / 2).attr('y', 47).attr('text-anchor', 'middle').style('font-size', '11.5px').style('fill', '#fff').text('Built on schema.org · MLCommons, 2024');
    const r2 = row(318, 'Published by', ['Hugging Face', 'Kaggle', 'OpenML'], C.aqua);
    const r3 = row(394, 'Loaded by', ['TensorFlow', 'PyTorch', 'JAX'], C.sky);
    const r4 = row(470, 'Recommended by', ['NeurIPS Datasets & Benchmarks'], C.lilac);
    const arr = g.append('g').attr('stroke', 'rgba(0,33,71,.5)');
    [[190, 210], [280, 304]].forEach(([a, b]) => arr.append('line').attr('x1', X0 + W / 2).attr('x2', X0 + W / 2).attr('y1', a).attr('y2', b));
    const parts = [r1, hub, r2, r3, r4];
    s.enter = () => {
      code.interrupt().attr('opacity', 0).transition().delay((d, i) => D(i * 50)).duration(D(150)).attr('opacity', 1);
      parts.forEach((p, i) => p.interrupt().attr('opacity', 0).transition().delay(D(300 + i * 300)).duration(D(400)).attr('opacity', 1));
      arr.interrupt().attr('opacity', 0).transition().delay(D(700)).duration(D(400)).attr('opacity', 1);
    };
    s.exit = () => { code.interrupt(); parts.forEach(p => p.interrupt()); arr.interrupt(); };
  }

  /* ---------- Scene: platform data catalogues and DSAR schemas ---------- */
  {
    const s = make('cats'), g = s.g;
    const ttl = title(g, 'DSA data catalogues');
    // Catalogue view: screenshots of the platforms' own DSA catalogue pages (captured 30 Nov 2026)
    const cv = g.append('g');
    const plats = [
      { k: 'Meta', img: 'meta', url: 'transparency.meta.com', notes: ['One DSA paragraph at the end of a general research page', 'No data fields or structure listed', 'Recommends its own virtual cleanrooms'] },
      { k: 'Google', img: 'google', url: 'transparency.google', notes: ['One prose paragraph per service', 'Structure left to public API documentation', 'Access modalities on a separate tab'] },
      { k: 'X', img: 'x', url: 'help.x.com', notes: ['A table of six data categories', 'Structure described as public X API objects', 'Points mostly to the X API, downloads and GitHub'] },
    ];
    const IW = 220, IH = 152;
    const AS = (document.querySelector('.logos img') || { getAttribute: () => 'assets/x' }).getAttribute('src').replace(/[^/]*$/, '');
    const cards = plats.map((p, i) => {
      const y = 70 + i * 162, c = cv.append('g').attr('transform', `translate(30,${y})`);
      c.append('clipPath').attr('id', 'clip-' + p.img).append('rect').attr('width', IW).attr('height', IH);
      c.append('image').attr('href', AS + 'cat/' + p.img + '.jpg').attr('width', IW).attr('height', IH).attr('preserveAspectRatio', 'xMidYMin slice').attr('clip-path', `url(#clip-${p.img})`);
      c.append('rect').attr('width', IW).attr('height', IH).attr('fill', 'none').attr('stroke', 'rgba(0,33,71,.45)');
      c.append('text').attr('x', IW + 22).attr('y', 22).style('font-size', '15px').style('font-weight', 700).style('fill', C.ink).text(p.k);
      c.append('text').attr('x', IW + 22).attr('y', 40).style('font-size', '11px').style('fill', C.muted).text(p.url);
      p.notes.forEach((n, j) => {
        c.append('rect').attr('x', IW + 22).attr('y', 58 + j * 26).attr('width', 6).attr('height', 6).attr('fill', j ? C.pink : C.aqua);
        c.append('text').attr('class', 'chk').attr('x', IW + 36).attr('y', 65 + j * 26).style('font-size', '12px').style('fill', C.ink).text(n);
      });
      return c;
    });
    // DSAR schema drift, from the Uber audit (FAccT 2025, §3.2 and §4.3)
    const uv = g.append('g').attr('opacity', 0);
    uv.append('text').attr('x', 30).attr('y', 92).style('font-size', '13px').style('fill', C.ink).text('One Uber data request: 40–45 files, around 35 of them CSVs');
    const tbl = (x, label, sub, rows) => {
      const t = uv.append('g').attr('transform', `translate(${x},120)`);
      t.append('text').attr('y', 0).style('font-size', '13px').style('font-weight', 700).style('fill', C.ink).text(label);
      t.append('text').attr('y', 16).attr('class', 'lbl-s').text(sub);
      const rs = t.selectAll('g.r').data(rows).join('g').attr('class', 'r').attr('transform', (d, i) => `translate(0,${34 + i * 34})`);
      rs.append('rect').attr('width', 260).attr('height', 28).attr('fill', d => (d.f ? 'rgba(230,0,126,.15)' : C.panel)).attr('stroke', d => (d.f ? C.pink : 'rgba(0,33,71,.35)'));
      rs.append('text').attr('x', 10).attr('y', 18).style('font-size', '12px').style('fill', d => (d.dead ? 'rgba(0,33,71,.4)' : C.ink)).text(d => d.k);
      rs.filter(d => d.note).append('text').attr('x', 250).attr('y', 18).attr('text-anchor', 'end').style('font-size', '10.5px').style('fill', C.pink).text(d => d.note);
      rs.filter(d => d.dead).append('line').attr('x1', 8).attr('x2', 120).attr('y1', 14).attr('y2', 14).attr('stroke', C.pink).attr('stroke-width', 2);
      return t;
    };
    const before = tbl(30, 'Before Feb 2022', 'Trips.csv / Payments.csv', [{ k: 'Trips.csv · trip times' }, { k: 'Trips.csv · distance, duration' }, { k: 'Trips.csv · original fare' }, { k: 'Payments.csv · driver payment' }, { k: 'Payments.csv · commission' }]);
    const after = tbl(340, 'After Feb 2022', 'same files, same platform', [{ k: 'Trips.csv · trip times' }, { k: 'Trips.csv · distance, duration' }, { k: 'Trips.csv · original fare', f: 1, note: 'no longer the customer fare' }, { k: 'Payments.csv · driver payment' }, { k: 'Payments.csv · commission', f: 1, dead: 1, note: 'removed' }]);
    uv.append('text').attr('x', 30).attr('y', 340).style('font-size', '12.5px').style('fill', 'rgba(0,33,71,.75)').text('No unique trip ID links the tables, so payments had to be matched to trips by timestamp.');
    s.enter = mode => {
      if (mode === 'catalogues') {
        ttl.text('What Meta, Google and X publish as DSA data catalogues');
        fade(uv, 0, 200); fade(cv, 1, 300);
        cards.forEach((c, i) => c.attr('opacity', 0).attr('transform', `translate(50,${70 + i * 162})`).transition().delay(D(i * 250)).duration(D(600)).attr('opacity', 1).attr('transform', `translate(30,${70 + i * 162})`));
        cv.selectAll('text.chk').attr('opacity', 0).transition().delay((d, j) => D(900 + j * 60)).duration(D(200)).attr('opacity', 1);
      } else {
        ttl.text('The same platform, a different schema');
        fade(cv, 0, 200); fade(uv, 1, 400, 150);
        after.selectAll('g.r').attr('opacity', 0.2).transition().delay((d, i) => D(500 + i * 160)).duration(D(300)).attr('opacity', 1);
      }
    };
  }

  /* ---------- Scene: ORDA class map ---------- */
  {
    const s = make('onto'), g = s.g;
    title(g, 'What ORDA describes');
    const VOC = { ORDA: C.pink, DPV: C.ochre, DCAT: C.aqua, AS2: C.lilac, FRAPO: C.grey };
    const cx = 320, cy = 300;
    const nodes = [
      { k: 'Research project', v: 'DPV', t: 'dpv:Process', a: -150 },
      { k: 'Applicant', v: 'ORDA', t: 'orda:ApplicantResearcher', a: -100 },
      { k: 'Funding & affiliation', v: 'FRAPO', t: 'frapo:isFundedBy', a: -40 },
      { k: 'Platform', v: 'DPV', t: 'orda:DataProvider', a: 20 },
      { k: 'Data requested', v: 'DCAT', t: 'dcat:Distribution', a: 80 },
      { k: 'Data fields', v: 'AS2', t: 'as:OrderedCollection', a: 130 },
      { k: 'Justification', v: 'DPV', t: 'orda:AccessJustification', a: 185 },
    ];
    nodes.forEach(n => { const r = (n.a * Math.PI) / 180; n.x = cx + Math.cos(r) * 215; n.y = cy + Math.sin(r) * 175; });
    const edges = g.append('g').selectAll('line').data(nodes).join('line').attr('x1', cx).attr('y1', cy).attr('x2', d => d.x).attr('y2', d => d.y).attr('stroke', 'rgba(185,214,242,.45)').attr('stroke-width', 1.5);
    const ng = g.append('g').selectAll('g').data(nodes).join('g').attr('transform', d => `translate(${d.x},${d.y})`);
    ng.append('rect').attr('x', -72).attr('y', -22).attr('width', 144).attr('height', 44).attr('fill', C.panel).attr('stroke', d => VOC[d.v]).attr('stroke-width', 2);
    ng.append('text').attr('y', -3).attr('text-anchor', 'middle').style('font-size', '12.5px').style('font-weight', 700).style('fill', C.ink).text(d => d.k);
    ng.append('text').attr('y', 13).attr('text-anchor', 'middle').style('font-size', '10.5px').style('fill', d => VOC[d.v]).text(d => d.t);
    const c = g.append('g').attr('transform', `translate(${cx},${cy})`);
    c.append('rect').attr('x', -90).attr('y', -28).attr('width', 180).attr('height', 56).attr('fill', C.pink);
    c.append('text').attr('y', -4).attr('text-anchor', 'middle').style('font-size', '14px').style('font-weight', 700).style('fill', '#fff').text('Data access request');
    c.append('text').attr('y', 14).attr('text-anchor', 'middle').style('font-size', '11px').style('fill', '#fff').text('orda:DataAccessRequest');
    const lg = g.append('g').attr('transform', 'translate(30,530)');
    Object.entries(VOC).forEach(([k, col], i) => { lg.append('rect').attr('x', i * 118).attr('y', -10).attr('width', 12).attr('height', 12).attr('fill', col); lg.append('text').attr('x', i * 118 + 18).attr('y', 1).style('font-size', '11.5px').style('fill', C.ink).text(k === 'AS2' ? 'ActivityStreams' : k); });
    s.enter = () => {
      c.attr('opacity', 0).transition().duration(D(400)).attr('opacity', 1);
      edges.attr('x2', cx).attr('y2', cy).transition().delay((d, i) => D(300 + i * 120)).duration(D(600)).attr('x2', d => d.x).attr('y2', d => d.y);
      ng.attr('opacity', 0).transition().delay((d, i) => D(500 + i * 120)).duration(D(400)).attr('opacity', 1);
    };
  }

  /* ---------- Scene: reviewing an ORDA application (DSC and platform views) ---------- */
  {
    const s = make('review'), g = s.g;
    const ttl = title(g, 'Reviewing an application');
    const LIGHT = '#F1F4F9', DARK = '#1d2b3d';
    const left = g.append('g'), right = g.append('g');
    left.append('rect').attr('x', 20).attr('y', 90).attr('width', 330).attr('height', 430).attr('rx', 8).attr('fill', LIGHT);
    right.append('rect').attr('x', 366).attr('y', 90).attr('width', 254).attr('height', 430).attr('rx', 8).attr('fill', '#E8EEF6').attr('stroke', 'rgba(0,33,71,.2)');
    const lh = left.append('text').attr('x', 36).attr('y', 118).style('font-size', '12.5px').style('font-weight', 700).style('fill', DARK);
    const ls = left.append('text').attr('x', 36).attr('y', 136).style('font-size', '10.5px').style('fill', '#6b7a90');
    const rh = right.append('text').attr('x', 382).attr('y', 118).style('font-size', '12px').style('font-weight', 700).style('fill', AQT);
    const rows = left.append('g'), graph = right.append('g');
    const views = {
      dsc: {
        h: 'DSC review · Application 0142', sub: 'Each answer is linked to the requirement it meets',
        r: [['Affiliated research organisation', 'Art. 40(8)(a)', 1], ['Independent of commercial interests', 'Art. 40(8)(b)', 1], ['Funding disclosed', 'Art. 40(8)(c)', 1], ['Data security & confidentiality', 'Art. 40(8)(d)', 1], ['Necessary & proportionate', 'Art. 40(8)(e)', 2], ['Research on systemic risks', 'Art. 34(1)', 1], ['Results published free of charge', 'Art. 40(8)(g)', 1]],
        rh: 'Related applications',
        nodes: [{ k: 'This application', x: 493, y: 300, c: C.pink, r: 12 }, { k: 'Same dataset', x: 420, y: 190, c: C.aqua }, { k: 'Same dataset', x: 575, y: 210, c: C.aqua }, { k: 'Same risk', x: 430, y: 420, c: C.ochre }, { k: 'Same applicant', x: 570, y: 410, c: C.grey }],
      },
      platform: {
        h: 'Platform view · Data requested', sub: 'Requested fields matched against the data catalogue',
        r: [['Recommendation impressions', 'in catalogue', 1], ['Ranking signals per item', 'in catalogue', 1], ['Content moderation actions', 'in catalogue', 1], ['A/B test assignments', 'not catalogued', 0], ['Ad targeting parameters', 'in catalogue', 1], ['Engagement by region', 'not catalogued', 0], ['Account age bands', 'in catalogue', 1]],
        rh: 'Matching catalogue entries',
        nodes: [{ k: 'Request', x: 430, y: 300, c: C.pink, r: 12 }, { k: 'dcat:Distribution', x: 560, y: 180, c: C.aqua }, { k: 'dcat:Distribution', x: 575, y: 300, c: C.aqua }, { k: 'dcat:Distribution', x: 560, y: 420, c: C.aqua }, { k: '? uncatalogued', x: 450, y: 450, c: C.pink }],
      },
    };
    s.enter = mode => {
      const v = views[mode];
      ttl.text(mode === 'dsc' ? 'What a Digital Services Coordinator could see' : 'What a platform operator could see');
      lh.text(v.h); ls.text(v.sub); rh.text(v.rh);
      rows.selectAll('*').remove(); graph.selectAll('*').remove();
      const rr = rows.selectAll('g').data(v.r).join('g').attr('transform', (d, i) => `translate(36,${160 + i * 48})`).attr('opacity', 0);
      rr.append('rect').attr('width', 298).attr('height', 40).attr('rx', 5).attr('fill', '#fff').attr('stroke', '#d6deea');
      rr.append('text').attr('x', 30).attr('y', 17).style('font-size', '12px').style('fill', DARK).text(d => d[0]);
      rr.append('text').attr('x', 30).attr('y', 32).style('font-size', '10.5px').style('fill', '#6b7a90').text(d => d[1]);
      rr.append('text').attr('x', 10).attr('y', 26).style('font-size', '15px').style('font-weight', 700).style('fill', d => (d[2] === 1 ? '#0a8f96' : d[2] === 2 ? '#b8860b' : C.pink)).text(d => (d[2] === 1 ? '✓' : d[2] === 2 ? '?' : '✗'));
      rr.transition().delay((d, i) => D(200 + i * 140)).duration(D(300)).attr('opacity', 1);
      const c0 = v.nodes[0];
      graph.selectAll('line').data(v.nodes.slice(1)).join('line').attr('x1', c0.x).attr('y1', c0.y).attr('x2', c0.x).attr('y2', c0.y).attr('stroke', d => d.c).attr('stroke-width', 1.5).attr('stroke-dasharray', d => (d.k.startsWith('?') ? '4 4' : null))
        .transition().delay((d, i) => D(700 + i * 150)).duration(D(500)).attr('x2', d => d.x).attr('y2', d => d.y);
      const gn = graph.selectAll('g').data(v.nodes).join('g').attr('transform', d => `translate(${d.x},${d.y})`).attr('opacity', 0);
      gn.append('circle').attr('r', d => d.r || 8).attr('fill', d => d.c);
      gn.append('text').attr('y', d => (d.r || 8) + 15).attr('text-anchor', 'middle').style('font-size', '10.5px').style('fill', C.ink).text(d => d.k);
      gn.transition().delay((d, i) => D(i ? 900 + i * 150 : 300)).duration(D(300)).attr('opacity', 1);
    };
  }

  /* ---------- Scene: SHACL completeness checks (proposed) ---------- */
  {
    const s = make('shacl'), g = s.g;
    title(g, 'Automated checks with SHACL');
    g.append('rect').attr('x', 20).attr('y', 90).attr('width', 320).attr('height', 430).attr('rx', 8).attr('fill', '#0a1626').attr('stroke', 'rgba(0,33,71,.2)');
    g.append('text').attr('x', 36).attr('y', 118).style('font-size', '12px').style('font-weight', 700).style('fill', C.aqua).text('request-shape.ttl  (SHACL)');
    const shape = [
      'ex:RequestShape a sh:NodeShape ;', '  sh:targetClass orda:Art40_4_DataAccessRequest ;', '',
      '  sh:property [ sh:path ( orda:isPartOf', '                orda:hasResearchQuestion ) ;', '    sh:minCount 1 ;', '    sh:message "Research question missing" ] ;', '',
      '  sh:property [ sh:path ( orda:isPartOf', '                frapo:isFundedBy ) ;', '    sh:minCount 1 ;', '    sh:message "Funding not disclosed" ] ;', '',
      '  sh:property [ sh:path orda:requestsData ;', '    sh:minCount 1 ;', '    sh:message "No data specified" ] .',
    ];
    const code = g.selectAll('text.sc').data(shape).join('text').attr('class', 'sc').attr('x', 36).attr('y', (d, i) => 146 + i * 19).attr('xml:space', 'preserve').style('white-space', 'pre')
      .style('font-size', '10.5px').style('fill', d => (d.includes('sh:message') ? C.ochre : '#d9e6f5')).text(d => d);
    const rep = g.append('g');
    rep.append('rect').attr('x', 356).attr('y', 90).attr('width', 264).attr('height', 430).attr('rx', 8).attr('fill', '#F1F4F9');
    rep.append('text').attr('x', 372).attr('y', 118).style('font-size', '12.5px').style('font-weight', 700).style('fill', '#1d2b3d').text('Validation report');
    const res = [['Research question', 1], ['Applicant & affiliation', 1], ['Funding disclosed', 0, 'Art. 40(8)(c)'], ['Data security measures', 1], ['Data requested', 1], ['Systemic risk named', 0, 'Art. 34(1)']];
    const rr = rep.selectAll('g.r').data(res).join('g').attr('class', 'r').attr('transform', (d, i) => `translate(372,${142 + i * 54})`);
    rr.append('rect').attr('width', 232).attr('height', 44).attr('rx', 5).attr('fill', '#fff').attr('stroke', d => (d[1] ? '#d6deea' : C.pink));
    rr.append('text').attr('x', 32).attr('y', d => (d[2] ? 19 : 27)).style('font-size', '12px').style('fill', '#1d2b3d').text(d => d[0]);
    rr.filter(d => d[2]).append('text').attr('x', 32).attr('y', 34).style('font-size', '10.5px').style('fill', C.pink).text(d => `Missing · ${d[2]}`);
    const mk = rr.append('text').attr('x', 10).attr('y', 28).style('font-size', '16px').style('font-weight', 700).style('fill', d => (d[1] ? '#0a8f96' : C.pink)).text(d => (d[1] ? '✓' : '✗'));
    const sum = rep.append('text').attr('x', 372).attr('y', 490).style('font-size', '12.5px').style('font-weight', 700).style('fill', C.pink).text('2 issues to fix before submitting');
    const scan = g.append('rect').attr('x', 356).attr('width', 264).attr('height', 3).attr('fill', C.aqua);
    s.enter = () => {
      code.attr('opacity', 0).transition().delay((d, i) => D(i * 70)).duration(D(150)).attr('opacity', 1);
      mk.attr('opacity', 0); rr.select('rect').attr('stroke', '#d6deea'); sum.attr('opacity', 0);
      scan.attr('opacity', 1).attr('y', 130).transition().delay(D(1100)).duration(D(1600)).ease(d3.easeLinear).attr('y', 470).transition().duration(D(200)).attr('opacity', 0);
      mk.transition().delay((d, i) => D(1300 + i * 260)).duration(D(150)).attr('opacity', 1);
      rr.select('rect').transition().delay((d, i) => D(1300 + i * 260)).duration(D(150)).attr('stroke', d => (d[1] ? '#d6deea' : C.pink));
      sum.transition().delay(D(3000)).duration(D(300)).attr('opacity', 1);
    };
  }

  /* ---------- Scene: open texture and boundary work ---------- */
  {
    const s = make('bound'), g = s.g;
    const ttl = title(g, 'Open-textured terms');
    const terms = ['necessary', 'proportionate', 'systemic risk', 'independent', 'appropriate security', 'research organisation'];
    const fuzzy = terms.map((t, i) => ({ t, x: 110 + (i % 3) * 210, y: 170 + Math.floor(i / 3) * 120 }));
    const slots = terms.map((t, i) => ({ x: 185 + (i % 2) * 270, y: 250 + Math.floor(i / 2) * 70 }));
    const tg = g.selectAll('g.t').data(fuzzy).join('g').attr('class', 't');
    tg.append('rect').attr('x', -92).attr('y', -34).attr('width', 184).attr('height', 68).attr('fill', 'rgba(226,192,68,.08)').attr('stroke', C.ochre).attr('stroke-dasharray', '2 5').attr('stroke-width', 2);
    tg.append('text').attr('text-anchor', 'middle').attr('y', 5).style('font-size', '13.5px').style('fill', C.ink).text(d => d.t);
    const std = g.append('g').attr('opacity', 0);
    std.append('rect').attr('x', 50).attr('y', 205).attr('width', 540).attr('height', 230).attr('fill', 'none').attr('stroke', C.aqua).attr('stroke-width', 2);
    std.append('text').attr('x', 320).attr('y', 196).attr('text-anchor', 'middle').style('font-size', '13px').style('font-weight', 700).style('fill', AQT).text('Shared standard (e.g. ORDA)');
    const who = [['Researchers', 90], ['DSCs', 320], ['Platforms', 550]];
    const pushers = std.selectAll('g.w').data(who).join('g').attr('class', 'w').attr('transform', d => `translate(${d[1]},${500})`);
    pushers.append('rect').attr('x', -56).attr('y', -16).attr('width', 112).attr('height', 32).attr('fill', C.panel).attr('stroke', (d, i) => (i ? 'rgba(0,33,71,.5)' : C.pink));
    pushers.append('text').attr('text-anchor', 'middle').attr('y', 5).style('font-size', '12px').style('font-weight', 700).style('fill', C.ink).text(d => d[0]);
    pushers.append('line').attr('x1', 0).attr('x2', 0).attr('y1', -18).attr('y2', -62).attr('stroke', (d, i) => (i ? 'rgba(0,33,71,.5)' : C.pink)).attr('stroke-width', (d, i) => (i ? 1.5 : 3));
    s.enter = mode => {
      if (mode === 'open') {
        ttl.text('Open-textured terms in the DSA');
        fade(std, 0, 300);
        tg.interrupt().attr('transform', d => `translate(${d.x},${d.y})`);
        tg.select('rect').transition().duration(D(400)).attr('x', -92).attr('y', -34).attr('width', 184).attr('height', 68).attr('stroke-dasharray', '2 5').attr('stroke', C.ochre);
        if (!reduce) tg.each(function (d, i) { const el = d3.select(this); (function wob() { el.transition().duration(1800 + i * 200).ease(d3.easeSinInOut).attr('transform', `translate(${d.x + (rng() - 0.5) * 14},${d.y + (rng() - 0.5) * 10})`).on('end', wob); })(); });
      } else {
        ttl.text('Standards as a site of boundary work');
        tg.interrupt().transition().duration(D(900)).ease(d3.easeCubicInOut).attr('transform', (d, i) => `translate(${slots[i].x},${slots[i].y})`);
        tg.select('rect').transition().duration(D(900)).attr('x', -115).attr('y', -22).attr('width', 230).attr('height', 44).attr('stroke-dasharray', null).attr('stroke', C.aqua);
        fade(std, 1, 500, 500);
      }
    };
    s.exit = () => tg.interrupt();
  }

  /* ---------- Scroll wiring ---------- */
  // the single graphic moves into whichever section is being read
  function dock(el) {
    const fig = el.closest('.scrolly').querySelector('figure.graphic');
    if (svg.node().parentNode !== fig) { fig.appendChild(cap); fig.appendChild(svg.node()); }
  }
  // Boxes carry over between scenes: Researchers -> Researcher, Reddit + Twitter -> Platform
  const morphLayer = svg.append('g').attr('class', 'morph').style('pointer-events', 'none');
  const MORPHS = {
    'apis>dsa': [['twitter', 'platform'], ['reddit', 'platform'], ['researchers', 'researcher']],
    'dsa>apis': [['platform', 'twitter'], ['platform', 'reddit'], ['researcher', 'researchers']]
  };
  let morphT = null;
  function morph(from, to) {
    if (morphT) morphT.stop();
    morphLayer.interrupt().attr('opacity', 1).selectAll('*').interrupt().remove();
    Object.values(scenes).forEach(sc => sc.boxes && Object.values(sc.boxes).forEach(b => b.interrupt().attr('opacity', 1)));
    const pairs = MORPHS[from + '>' + to];
    if (!pairs || reduce) return;
    const A = scenes[from].boxes, B = scenes[to].boxes, targets = new Set(pairs.map(p => p[1])), ms = 1000;
    targets.forEach(k => B[k].attr('opacity', 0));
    pairs.forEach(p => A[p[0]].attr('opacity', 0));
    const ly = m => (m.sub ? m.h / 2 - 2 : m.h / 2 + 5);
    pairs.forEach(([a, b], i) => {
      const s = A[a].meta, t = B[b].meta, dl = i * 80;
      const gg = morphLayer.append('g').attr('transform', `translate(${s.x},${s.y})`);
      const r = gg.append('rect').attr('width', s.w).attr('height', s.h).attr('fill', C.panel).attr('stroke', 'rgba(0,33,71,.7)').attr('stroke-width', 1.5);
      const lbl = (txt, op) => gg.append('text').attr('x', s.w / 2).attr('y', ly(s)).attr('text-anchor', 'middle').attr('class', 'lbl').attr('opacity', op)
        .style('font-weight', 700).style('font-size', '14px').style('fill', C.ink).text(txt);
      const t1 = lbl(s.label, 1), t2 = lbl(t.label, 0);
      const tr = sel => sel.transition().delay(dl).duration(ms).ease(d3.easeCubicInOut);
      tr(gg).attr('transform', `translate(${t.x},${t.y})`);
      tr(r).attr('width', t.w).attr('height', t.h);
      tr(t1).attr('x', t.w / 2).attr('y', ly(t)).attr('opacity', 0);
      tr(t2).attr('x', t.w / 2).attr('y', ly(t)).attr('opacity', 1);
    });
    morphT = d3.timeout(() => {
      targets.forEach(k => B[k].transition().duration(250).attr('opacity', 1));
      morphLayer.transition().delay(200).duration(250).attr('opacity', 0).on('end', () => morphLayer.selectAll('*').remove());
    }, ms + pairs.length * 80);
  }
  function show(id, mode) {
    const prev = current;
    if (current && current !== id) {
      scenes[current].g.classed('on', false);
      scenes[current].exit && scenes[current].exit();
    }
    scenes[id].g.classed('on', true);
    current = id;
    scenes[id].enter && scenes[id].enter(mode);
    cap.textContent = scenes[id].title || '';
    if (prev !== id) morph(prev, id);
  }

  const steps = d3.selectAll('.step');
  const scroller = scrollama();
  scroller.setup({ step: '.step', offset: window.innerWidth < 820 ? 0.85 : 0.6 })
    .onStepEnter(({ element }) => {
      steps.classed('is-active', function () { return this === element; });
      dock(element);
      show(element.dataset.scene, element.dataset.mode);
    });
  window.addEventListener('resize', () => scroller.resize());
  // chapter headings fade up as they enter
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }), { threshold: 0.35 });
  document.querySelectorAll('.chapter').forEach(c => io.observe(c));
  // Page background follows the section in view
  const bgEls = [...document.querySelectorAll('[data-bg]')];
  const bgObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) document.body.style.backgroundColor = e.target.dataset.bg; }), { rootMargin: '-45% 0px -45% 0px' });
  bgEls.forEach(el => bgObs.observe(el));
  // Background section titles: start at the top of each section, then drift up slowly behind the content
  const bgts = [...document.querySelectorAll('.bgt')];
  const parallax = () => {
    const vh = window.innerHeight;
    bgts.forEach(b => {
      const r = b.parentElement.getBoundingClientRect();
      if (r.bottom < -vh || r.top > 2 * vh) return;
      const top0 = 0.1 * vh;
      let y = r.top + top0;                       // rides with the section until it reaches the top
      if (r.top < 0) { const p = Math.min(1, -r.top / Math.max(1, r.height - vh)); y = top0 - p * 1.15 * vh; }
      b.style.transform = `translateY(${y - r.top}px)`;
    });
  };
  if (!reduce) { window.addEventListener('scroll', () => requestAnimationFrame(parallax), { passive: true }); window.addEventListener('resize', parallax); }
  parallax();
  show('apis');
})();
