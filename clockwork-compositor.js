/* One document-space chamber, visible through the union of the removed panels. */
const ART = new URL('./assets/clockwork/', import.meta.url);
const SPEED = .77;
const PITCH = 2.3;
const GALLERIES = [
  { image: 'flywheel-gallery', drive: [.68, .438, -.23], transfer: [.22, .74, .38], steam: [.51, .31] },
  { image: 'pump-gallery', drive: [.43, .439, .28], transfer: [.73, .77, -.36], steam: [.105, .42] }
];

function element(tag, className, parent) {
  const node = document.createElement(tag);
  node.className = className;
  if (parent) parent.append(node);
  return node;
}

function place(node, x, y) {
  node.style.left = x + 'px';
  node.style.top = y + 'px';
  return node;
}

function image(parent, className, file, artworkWidth = 0) {
  const node = element('img', className, parent);
  node.alt = '';
  node.draggable = false;
  node.decoding = 'async';
  const src = new URL(file + '.webp', ART).href;
  if (artworkWidth) {
    node.sizes = artworkWidth + 'px';
    node.srcset = new URL(file + '-small.webp', ART).href + ' 768w, ' + src + ' 1536w';
  }
  node.src = src;
  return node;
}

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ seed >>> 15, seed | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

function rotation(node, phase, seconds) {
  node.style.setProperty('--phase', phase + 'deg');
  node.style.animationDuration = Math.abs(seconds) + 's';
  node.style.animationDirection = seconds < 0 ? 'reverse' : 'normal';
  node.classList.add('clockwork-rotor');
}

function mountDrive(bay, x, y, angle, scale, phase, period) {
  const frame = place(element('div', 'clockwork-transmission clockwork-motor', bay), x, y);
  frame.style.transform = 'rotate(' + angle + 'rad) scale(' + scale + ',' + (scale * .82) + ')';
  // Matched pitch radii and opposite angular velocities. The second wheel
  // presents a tooth gap where the first presents a tooth.
  const wheels = [
    { file: 'drive-wheel', teeth: 42, size: 213, x: 0, phase, seconds: period },
    { file: 'drive-pinion', teeth: 24, size: 130, x: (42 + 24) * PITCH,
      phase: 180 - 180 / 24 - phase * 42 / 24, seconds: -period * 24 / 42 },
    { file: 'drive-pinion', teeth: 24, size: 130, x: -(42 + 24) * PITCH,
      phase: 180 * 42 / 24 - 180 / 24 - phase * 42 / 24, seconds: -period * 24 / 42 }
  ];
  const support = element('div', 'clockwork-bedplate', frame);
  support.style.width = (wheels[1].x * 2 + 56) + 'px';
  for (const wheel of wheels) {
    const bearing = place(element('i', 'clockwork-bearing', frame), wheel.x, 0);
    bearing.style.width = (wheel.teeth * 1.08) + 'px';
    const anchor = place(element('div', 'clockwork-wheel', frame), wheel.x, 0);
    anchor.style.width = wheel.size + 'px';
    const rotor = image(anchor, '', wheel.file);
    rotation(rotor, wheel.phase, wheel.seconds);
  }
  return frame;
}

function mountChainDrive(bay, x, y, angle, scale, phase) {
  const frame = place(element('div', 'clockwork-transmission clockwork-transfer clockwork-motor', bay), x, y);
  frame.style.transform = 'rotate(' + angle + 'rad) scale(' + scale + ',' + scale * .82 + ')';
  element('div', 'clockwork-chain-loop', frame);
  for (const position of [-98, 98]) {
    const pulley = place(element('div', 'clockwork-wheel clockwork-sprocket', frame), position, 0);
    rotation(image(pulley, '', 'drive-pinion'), phase, 17.34);
  }
  for (const edge of ['top', 'bottom']) {
    const rail = element('div', 'clockwork-chain-track clockwork-chain-' + edge, frame);
    element('i', 'clockwork-chain-links', rail);
  }
  return frame;
}

function mountVent(bay, x, y, size, phase) {
  const vent = place(element('div', 'clockwork-vent clockwork-motor', bay), x, y);
  vent.style.width = size + 'px';
  rotation(image(vent, 'clockwork-impeller', 'exhaust-rotor'), phase, 5);
  element('div', 'clockwork-grille', vent);
  return vent;
}

function mountReduction(bay, width, height, rng) {
  const diameter = Math.max(1970, width * 1.42);
  const radius = diameter / 2;
  const mirrored = rng() < .5;
  const center = mirrored ? width + radius - width * .135 : width * .135 - radius;
  const housing = place(element('div', 'clockwork-reduction clockwork-motor', bay), center, height * .48);
  if (mirrored) housing.style.scale = '-1 1';
  const rim = image(housing, 'clockwork-rim', 'reduction-rim');
  const size = diameter * 682 / 662.4;
  const unit = size / 3274;
  Object.assign(rim.style, {
    width: 854 * unit + 'px',
    left: (2420 - 1637) * unit + 'px',
    top: (340 - 1637) * unit + 'px',
    transformOrigin: (1637 - 2420) * unit + 'px ' + (1637 - 340) * unit + 'px',
    animationDelay: -rng() * (600 / 144) + 's'
  });
  return housing;
}

function cutout(items) {
  return items.map(({left, top, width, height}) => {
    const right = left + width, bottom = top + height, k = Math.min(10, width / 2, height / 2);
    return `M${left+k} ${top} H${right-k} Q${right} ${top} ${right} ${top+k}
      V${bottom-k} Q${right} ${bottom} ${right-k} ${bottom} H${left+k}
      Q${left} ${bottom} ${left} ${bottom-k} V${top+k} Q${left} ${top} ${left+k} ${top} Z`;
  }).join(' ').replace(/\s+/g, ' ');
}

export function createClockworkCompositor() {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const nativeScroll = CSS.supports('animation-timeline: scroll(root block)');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const bays = new Map();
  const origin = random(seed)() * 45 - 22;
  let root, plane, apertures = [], warm = [], viewportWidth = 0, width = 0, height = 0;
  let mask = '', layoutTimer = 0, scrollFrame = 0;

  const reduced = () => media.matches || document.documentElement.dataset.motion === 'reduce';
  const offsetAt = y => reduced() ? 0 : (1 - SPEED) * y;
  const positive = item => item.width > 0 && item.height > 0;

  function showSparks(bay, part) {
    if (part.timer || part.effects) return;
    part.timer = setTimeout(() => {
      part.timer = 0;
      if (!part.active || reduced()) return;
      const burst = element('div', 'clockwork-spark-burst', part.node);
      part.effects = burst;
      for (let i = 0; i < 5; i++) {
        const spark = element('i', 'clockwork-spark', burst);
        spark.style.setProperty('--dx', (-9 + i * 10) + 'px');
        spark.style.setProperty('--dy', (40 + i * 12) + 'px');
        spark.style.animationDelay = (i * 30) + 'ms';
      }
      part.timer = setTimeout(() => {
        burst.remove();
        part.effects = null;
        part.timer = 0;
        if (part.active) showSparks(bay, part);
      }, 690);
    }, 9500 + bay.rng() * 11500);
  }

  function setActive(bay, part, active) {
    if (part.active === active) return;
    part.active = active;
    part.node.classList.toggle('is-running', active);
    if (part.spark && active) showSparks(bay, part);
    if (!active) {
      clearTimeout(part.timer);
      part.timer = 0;
      part.effects?.remove();
      part.effects = null;
    }
  }

  function unmount(index) {
    const bay = bays.get(index);
    for (const part of bay.parts) setActive(bay, part, false);
    bay.node.remove();
    bays.delete(index);
  }

  function mount(index) {
    const rng = random(seed ^ Math.imul(index + 633, 0x6d2b79f5));
    const gallery = GALLERIES[(index + (seed & 1)) & 1];
    const bay = {node: element('div', 'clockwork-bay', plane), rng, parts: [], ready: false};
    bays.set(index, bay);
    bay.node.style.top = (index * height + origin) + 'px';
    const artwork = image(bay.node, 'clockwork-artwork', gallery.image, width);
    const assets = [artwork.decode().catch(() => {})];
    const add = (node, x, y, rx, ry, spark = false) => {
      bay.parts.push({node, x, y, rx, ry, spark});
      for (const img of node.querySelectorAll('img')) assets.push(img.decode().catch(() => {}));
    };
    if (rng() < .13 && viewportWidth > 900) {
      const reduction = mountReduction(bay.node, width, height, rng);
      const rimX = Number.parseFloat(reduction.style.left) < 0 ? 0 : width;
      add(reduction, rimX, height / 2, width * .17, height / 2);
    }
    // The fan occupies the far service tunnel on the pump gallery artwork.
    if (gallery === GALLERIES[1] && rng() < .30 && viewportWidth > 640) {
      const x = .135 * width, y = .325 * height, size = Math.min(width * .12, 174);
      add(mountVent(bay.node, x, y, size, rng() * 360), x, y, size / 2, size / 2);
    }
    const size = Math.min(1.32, Math.max(.72, width / 1160));
    for (const [position, factor] of [[gallery.drive, 1], [gallery.transfer, .53]]) {
      const [u, v, angle] = position, x = wpos(u);
      const level = viewportWidth > 640 ? v : factor === 1 ? .75 : .37;
      const y = level * height;
      const scale = size * factor * (.93 + rng() * .14);
      const phase = rng() * 360;
      const frame = factor === 1 ? mountDrive(bay.node, x, y, angle, scale, phase, 35 + rng() * 24)
        : mountChainDrive(bay.node, x, y, angle, scale, phase);
      add(frame, x, y, 220 * scale, 110 * scale);
      if (factor === 1 && rng() < .72) {
        const dx = Math.cos(angle) * 42 * PITCH * scale, dy = Math.sin(angle) * 42 * PITCH * scale;
        const emitter = place(element('div', 'clockwork-spark-source clockwork-motor', bay.node), x + dx, y + dy);
        add(emitter, x + dx, y + dy + 35, 18, 48, true);
      }
    }
    const [u,v] = gallery.steam, x = u * width, y = v * height;
    const ventSteam = place(element('div', 'clockwork-vapor clockwork-motor', bay.node), x, y);
    for (let i = 0; i < 2; i++) {
      const puff = element('i', 'clockwork-puff', ventSteam);
      puff.style.animationDelay = -(rng() * 2 + i * 2.8) + 's';
    }
    add(ventSteam, x, y - 34, 72, 84);
    if (gallery === GALLERIES[1]) {
      const gaugeX = .704 * width, gaugeY = .350 * height;
      const needle = place(element('i', 'clockwork-needle clockwork-motor', bay.node), gaugeX, gaugeY);
      needle.style.width = width * .018 + 'px';
      add(needle, gaugeX, gaugeY, 24, 24);
    }
    Promise.all(assets).then(() => { bay.ready = true; });

    // Keep the working assemblies inside the narrower center crop on phones.
    function wpos(fraction) {
      return width / 2 + (fraction - .5) * Math.min(width, viewportWidth * 1.2);
    }
  }

  function move() {
    scrollFrame = 0;
    if (plane && !nativeScroll) plane.style.transform = `translateY(${offsetAt(scrollY)}px)`;
  }

  function clear() {
    for (const index of bays.keys()) unmount(index);
    root?.remove();
    root = plane = null;
    mask = '';
  }

  function layout() {
    layoutTimer = 0;
    if (!apertures.length && !warm.length) {
      clear();
      return;
    }
    const nextWidth = document.documentElement.clientWidth;
    const viewHeight = innerHeight, y = scrollY, offset = offsetAt(y);
    if (!root || viewportWidth !== nextWidth) {
      clear();
      viewportWidth = nextWidth;
      width = Math.max(768, viewportWidth);
      height = width * 2 / 3;
      root = element('div', 'clockwork-shared-world', document.body);
      root.setAttribute('aria-hidden', 'true');
      plane = element('div', 'clockwork-scene-plane', root);
      plane.classList.toggle('clockwork-native-scroll', nativeScroll);
      plane.style.width = width + 'px';
      plane.style.setProperty('--bay-height', height + 'px');
      plane.style.left = (viewportWidth - width) / 2 + 'px';
    }
    const documentHeight = Math.max(viewHeight, Math.ceil(document.body.getBoundingClientRect().bottom + y));
    if (root.clientHeight !== documentHeight) root.style.height = documentHeight + 'px';
    root.classList.toggle('clockwork-still', reduced());
    plane.style.setProperty('--clockwork-travel', offsetAt(Math.max(0, documentHeight - viewHeight)) + 'px');
    const path = cutout(apertures);
    if (path !== mask || !root.style.clipPath) {
      mask = path;
      root.style.clipPath = path ? `path("${path}")` : 'inset(100%)';
    }
    const nearby = [...apertures, ...warm].filter(item => item.top < y + viewHeight * 1.4 && item.top + item.height > y - viewHeight * .4);
    const wanted = new Set();
    for (const item of nearby) {
      const top = Math.max(item.top, y - viewHeight * .4);
      const bottom = Math.min(item.top + item.height, y + viewHeight * 1.4);
      const first = Math.floor((top - offset - origin) / height);
      const last = Math.floor((bottom - offset - origin) / height);
      for (let i = first; i <= last; i++) wanted.add(i);
    }
    const visible = apertures.filter(item => item.top < y + viewHeight && item.top + item.height > y);
    const allowMotion = !reduced() && !document.hidden;
    for (const i of wanted) {
      if (!bays.has(i)) mount(i);
      const bay = bays.get(i), bayTop = i * height + origin + offset;
      for (const part of bay.parts) {
        const x = part.x + (viewportWidth - width) / 2, top = bayTop + part.y;
        setActive(bay, part, allowMotion && visible.some(item =>
          x + part.rx > item.left && x - part.rx < item.left + item.width &&
          top + part.ry > Math.max(item.top, y) && top - part.ry < Math.min(item.top + item.height, y + viewHeight)));
      }
    }
    for (const i of bays.keys()) if (!wanted.has(i)) unmount(i);
    move();
  }

  function schedule() {
    if (!root) return;
    if (!nativeScroll && !scrollFrame) scrollFrame = requestAnimationFrame(move);
    if (!layoutTimer) layoutTimer = setTimeout(layout, 85);
  }

  function refresh() {
    clearTimeout(layoutTimer);
    layout();
  }

  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', refresh, {passive: true});
  document.addEventListener('visibilitychange', refresh);
  media.addEventListener('change', refresh);
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, {attributes: true, attributeFilter: ['data-motion']});

  function sync(items, warming = []) {
    apertures = items.filter(positive);
    warm = warming.filter(positive);
    refresh();
  }

  function prepared(rect) {
    if (!rect || !plane) return false;
    const y = scrollY, offset = offsetAt(y);
    const top = Math.max(rect.top, y), bottom = Math.min(rect.top + rect.height, y + innerHeight);
    const first = Math.floor((top - offset - origin) / height);
    const last = Math.floor((bottom - offset - origin) / height);
    for (let i = first; i <= last && top < bottom; i++) {
      if (!bays.get(i)?.ready) return false;
    }
    return true;
  }

  return {sync, prepared};
}
