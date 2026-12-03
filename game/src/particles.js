// Dust, tyre smoke, sparks and the floating messages over the track. Pools the
// world owns; nothing allocates while racing.
export function spawnDust(pool, x, y, color, count, speed, size) {
  for (let i = 0; i < count; i += 1) {
    if (pool.length >= 240) return;
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    pool.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.4 + Math.random() * 0.5,
      maxLife: 0.9,
      size: (size || 4) + Math.random() * 4,
      color,
    });
  }
}

export function stepParticles(pool, dt) {
  for (let i = pool.length - 1; i >= 0; i -= 1) {
    const p = pool[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-2.2 * dt);
    p.vy *= Math.exp(-2.2 * dt);
    p.life -= dt;
    if (p.life <= 0) {
      pool[i] = pool[pool.length - 1];
      pool.pop();
    }
  }
}

export function addText(texts, x, y, text, color, size) {
  if (texts.length >= 24) texts.shift();
  texts.push({ x, y, vy: -34, life: 1.1, text, color, size: size || 18 });
}

export function stepTexts(texts, dt) {
  for (let i = texts.length - 1; i >= 0; i -= 1) {
    const t = texts[i];
    t.y += t.vy * dt;
    t.life -= dt;
    if (t.life <= 0) {
      texts[i] = texts[texts.length - 1];
      texts.pop();
    }
  }
}
