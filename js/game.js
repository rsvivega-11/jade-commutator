// G0622: Jade Commutator — Core Game Engine
(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI Elements
  const overlay = document.getElementById('overlay');
  const modalTitle = document.getElementById('modal-title');
  const modalSubtitle = document.getElementById('modal-subtitle');
  const modalBody = document.getElementById('modal-body');
  const btnPrimary = document.getElementById('btn-primary');
  const btnSecondary = document.getElementById('btn-secondary');
  const btnRestart = document.getElementById('btn-restart');
  const btnSound = document.getElementById('btn-sound');

  const LOGICAL_W = 1200;
  const LOGICAL_H = 750;

  // Centralized Game State
  const gameState = {
    mode: 'title', // 'title' | 'playing' | 'won_level' | 'won_game' | 'lost'
    levelIndex: 0,
    elapsed: 0,
    dcActive: false,
    prevDcActive: false,
    chargeTime: 0,
    targetCharge: 8,
    rotorSpeedMultiplier: 0,
    player: {
      x: 220,
      y: 540,
      radius: 18,
      speed: 245,
      vx: 0,
      vy: 0,
      facing: 0,
      animTime: 0
    },
    nodes: [],
    rotors: [],
    obstacles: [],
    counterweights: [],
    bounds: { x: 70, y: 110, w: 1060, h: 570 },
    pathHistory: [],
    shadow: {
      active: false,
      x: 0,
      y: 0,
      radius: 17,
      distanceToPlayer: Infinity,
      warning: false
    },
    particles: [],
    keys: {},
    hoveredNodeId: null
  };

  // --- Initialization & Level Loading ---
  function loadLevel(index) {
    const lvl = LEVELS[index];
    gameState.levelIndex = index;
    gameState.elapsed = 0;
    gameState.dcActive = false;
    gameState.prevDcActive = false;
    gameState.chargeTime = 0;
    gameState.targetCharge = lvl.targetChargeSeconds;
    gameState.rotorSpeedMultiplier = 0;

    gameState.player.x = lvl.playerStart.x;
    gameState.player.y = lvl.playerStart.y;
    gameState.player.vx = 0;
    gameState.player.vy = 0;
    gameState.player.animTime = 0;

    gameState.bounds = { ...lvl.bounds };
    gameState.obstacles = lvl.obstacles.map(o => ({ ...o }));
    gameState.nodes = lvl.nodes.map(n => ({
      ...n,
      flipAnim: 0
    }));
    gameState.rotors = lvl.rotors.map(r => ({
      ...r,
      angle: 0
    }));
    gameState.counterweights = lvl.counterweights.map(cw => ({
      ...cw,
      timer: cw.phaseOffset,
      state: 'idle', // 'idle' | 'cracking' | 'fallen'
      crackedSoundPlayed: false
    }));

    gameState.pathHistory = [];
    gameState.shadow = {
      active: false,
      x: lvl.playerStart.x,
      y: lvl.playerStart.y,
      radius: 17,
      distanceToPlayer: Infinity,
      warning: false
    };
    gameState.particles = [];
    evaluateCircuit();
  }

  function startLevel(index) {
    loadLevel(index);
    gameState.mode = 'playing';
    overlay.classList.remove('visible');
  }

  function showModal(mode, title, subtitle, bodyHtml, primaryText, secondaryText = null) {
    gameState.mode = mode;
    modalTitle.textContent = title;
    modalSubtitle.textContent = subtitle;
    modalBody.innerHTML = bodyHtml;
    btnPrimary.textContent = primaryText;

    if (secondaryText) {
      btnSecondary.textContent = secondaryText;
      btnSecondary.classList.remove('hidden');
    } else {
      btnSecondary.classList.add('hidden');
    }
    overlay.classList.add('visible');
  }

  // --- Circuit & Interaction ---
  function evaluateCircuit() {
    const allAligned = gameState.nodes.every(n => n.position === n.targetPosition);
    gameState.dcActive = allAligned;
    if (gameState.dcActive !== gameState.prevDcActive) {
      if (gameState.dcActive) {
        SoundFX.circuitOn();
      } else {
        SoundFX.circuitOff();
      }
      gameState.prevDcActive = gameState.dcActive;
    }
  }

  function flipNode(node) {
    if (!node || gameState.mode !== 'playing') return;
    node.position = node.position === 0 ? 1 : 0;
    node.flipAnim = 1.0;
    SoundFX.flip();
    spawnParticles(node.x, node.y, node.position === node.targetPosition ? '#69f0ae' : '#ffd54f', 14);
    evaluateCircuit();
  }

  function findNearestNode(maxDist = 80) {
    let best = null;
    let bestDist = maxDist;
    for (const n of gameState.nodes) {
      const d = Math.hypot(gameState.player.x - n.x, gameState.player.y - n.y);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  }

  function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 50 + Math.random() * 110;
      gameState.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        color,
        size: 2.5 + Math.random() * 2.5
      });
    }
  }

  // --- Input Handling ---
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    gameState.keys[key] = true;

    if (key === 'r') {
      if (gameState.mode !== 'title') {
        startLevel(gameState.levelIndex);
      }
      return;
    }
    if (key === 'm') {
      const on = SoundFX.toggle();
      btnSound.textContent = on ? '🔊 Sound: ON' : '🔇 Sound: OFF';
      return;
    }

    if ((key === ' ' || key === 'e') && gameState.mode === 'playing') {
      e.preventDefault();
      const nearest = findNearestNode(88);
      if (nearest) flipNode(nearest);
    }
  });

  window.addEventListener('keyup', (e) => {
    gameState.keys[e.key.toLowerCase()] = false;
  });

  function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((clientY - rect.top) / rect.height) * LOGICAL_H
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const pos = getCanvasCoords(e.clientX, e.clientY);
    let hovered = null;
    for (const n of gameState.nodes) {
      if (Math.hypot(pos.x - n.x, pos.y - n.y) <= n.radius + 12) {
        hovered = n.id;
        break;
      }
    }
    gameState.hoveredNodeId = hovered;
  });

  canvas.addEventListener('click', (e) => {
    if (gameState.mode !== 'playing') return;
    const pos = getCanvasCoords(e.clientX, e.clientY);
    for (const n of gameState.nodes) {
      if (Math.hypot(pos.x - n.x, pos.y - n.y) <= n.radius + 14) {
        flipNode(n);
        break;
      }
    }
  });

  btnRestart.addEventListener('click', () => {
    if (gameState.mode !== 'title') {
      startLevel(gameState.levelIndex);
    }
  });

  btnSound.addEventListener('click', () => {
    const on = SoundFX.toggle();
    btnSound.textContent = on ? '🔊 Sound: ON' : '🔇 Sound: OFF';
  });

  btnPrimary.addEventListener('click', () => {
    if (gameState.mode === 'title') {
      startLevel(0);
    } else if (gameState.mode === 'won_level') {
      startLevel(1);
    } else if (gameState.mode === 'won_game') {
      startLevel(0);
    } else if (gameState.mode === 'lost') {
      startLevel(gameState.levelIndex);
    }
  });

  btnSecondary.addEventListener('click', () => {
    startLevel(0);
  });

  // --- Collision Helpers ---
  function resolveCircleRect(cx, cy, r, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq < r * r && distSq > 0.0001) {
      const dist = Math.sqrt(distSq);
      const overlap = r - dist;
      return { x: cx + (dx / dist) * overlap, y: cy + (dy / dist) * overlap };
    }
    return { x: cx, y: cy };
  }

  function resolveCircleCircle(cx, cy, r, ox, oy, or) {
    const dx = cx - ox;
    const dy = cy - oy;
    const dist = Math.hypot(dx, dy);
    const minDist = r + or;
    if (dist < minDist && dist > 0.0001) {
      const overlap = minDist - dist;
      return { x: cx + (dx / dist) * overlap, y: cy + (dy / dist) * overlap };
    }
    return { x: cx, y: cy };
  }

  // --- Update Loop ---
  function update(dt) {
    if (gameState.mode !== 'playing') return;

    const lvl = LEVELS[gameState.levelIndex];
    gameState.elapsed += dt;

    // 1. Player Movement
    let ix = 0;
    let iy = 0;
    if (gameState.keys['w'] || gameState.keys['arrowup']) iy -= 1;
    if (gameState.keys['s'] || gameState.keys['arrowdown']) iy += 1;
    if (gameState.keys['a'] || gameState.keys['arrowleft']) ix -= 1;
    if (gameState.keys['d'] || gameState.keys['arrowright']) ix += 1;

    if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      ix /= len;
      iy /= len;
      gameState.player.facing = Math.atan2(iy, ix);
    }

    gameState.player.vx = ix * gameState.player.speed;
    gameState.player.vy = iy * gameState.player.speed;
    gameState.player.x += gameState.player.vx * dt;
    gameState.player.y += gameState.player.vy * dt;
    gameState.player.animTime += dt * (ix !== 0 || iy !== 0 ? 8 : 2.5);

    // Bounds collision
    const b = gameState.bounds;
    const pr = gameState.player.radius;
    gameState.player.x = Math.max(b.x + pr, Math.min(b.x + b.w - pr, gameState.player.x));
    gameState.player.y = Math.max(b.y + pr, Math.min(b.y + b.h - pr, gameState.player.y));

    // Obstacles collision
    for (const obs of gameState.obstacles) {
      const res = resolveCircleRect(gameState.player.x, gameState.player.y, pr, obs);
      gameState.player.x = res.x;
      gameState.player.y = res.y;
    }

    // Rotors collision
    for (const rot of gameState.rotors) {
      const res = resolveCircleCircle(gameState.player.x, gameState.player.y, pr, rot.x, rot.y, rot.radius * 0.75);
      gameState.player.x = res.x;
      gameState.player.y = res.y;
    }

    // 2. Node Flip Animations
    for (const n of gameState.nodes) {
      if (n.flipAnim > 0) {
        n.flipAnim = Math.max(0, n.flipAnim - dt * 3.5);
      }
    }

    // 3. Rotor & Direct Current Simulation
    const targetMult = gameState.dcActive ? 1.0 : 0.0;
    gameState.rotorSpeedMultiplier += (targetMult - gameState.rotorSpeedMultiplier) * Math.min(1, dt * 4.5);

    for (const rot of gameState.rotors) {
      rot.angle += rot.speed * gameState.rotorSpeedMultiplier * dt;
    }

    if (gameState.dcActive) {
      gameState.chargeTime += dt;
      if (gameState.chargeTime >= gameState.targetCharge) {
        SoundFX.win();
        if (gameState.levelIndex === 0) {
          showModal(
            'won_level',
            'TERRACE POWERED',
            'Level 1 Complete',
            '<p>Direct current is flowing smoothly through the Outer Jade Terrace.</p><p>Prepare for the Inner Imperial Sanctum, where a 3-second trailing shadow and cracking stone counterweights await.</p>',
            'Proceed to Level 2',
            'Replay Level 1'
          );
        } else {
          showModal(
            'won_game',
            'IMPERIAL VICTORY',
            'All Levels Complete',
            '<p>You mastered the Jade Commutator, sustained direct current across all nodes, and outmaneuvered the sanctum hazards!</p>',
            'Play Again from Level 1'
          );
        }
        return;
      }
    }

    // 4. Trailing Shadow Hazard (Level 2)
    if (lvl.hasShadow) {
      gameState.pathHistory.push({
        x: gameState.player.x,
        y: gameState.player.y,
        t: gameState.elapsed
      });

      const targetTime = gameState.elapsed - lvl.shadowDelay;
      if (targetTime >= 0) {
        gameState.shadow.active = true;
        // Advance history to match targetTime
        while (gameState.pathHistory.length > 1 && gameState.pathHistory[1].t <= targetTime) {
          gameState.pathHistory.shift();
        }
        const pt = gameState.pathHistory[0];
        if (pt) {
          gameState.shadow.x = pt.x;
          gameState.shadow.y = pt.y;
        }

        const dist = Math.hypot(gameState.player.x - gameState.shadow.x, gameState.player.y - gameState.shadow.y);
        gameState.shadow.distanceToPlayer = dist;
        const wasWarning = gameState.shadow.warning;
        gameState.shadow.warning = dist < 130;
        if (gameState.shadow.warning && !wasWarning) {
          SoundFX.shadowWarn();
        }

        if (dist < gameState.player.radius + gameState.shadow.radius - 4) {
          SoundFX.lose();
          showModal(
            'lost',
            'CONSUMED BY SHADOW',
            'Level 2 Defeat',
            '<p>The 3-second trailing shadow caught up to you! Keep moving and avoid retracing your own steps.</p>',
            'Instant Retry (R)'
          );
          return;
        }
      }
    }

    // 5. Cracking Stone Counterweights (Level 2)
    for (const cw of gameState.counterweights) {
      cw.timer = (cw.timer + dt) % cw.cycleDuration;
      const ratio = cw.timer / cw.cycleDuration;
      if (ratio < 0.55) {
        cw.state = 'idle';
        cw.crackedSoundPlayed = false;
      } else if (ratio < 0.80) {
        cw.state = 'cracking';
        if (!cw.crackedSoundPlayed) {
          SoundFX.stoneCrack();
          cw.crackedSoundPlayed = true;
        }
      } else {
        cw.state = 'fallen';
        const dist = Math.hypot(gameState.player.x - cw.x, gameState.player.y - cw.y);
        if (dist < gameState.player.radius + cw.radius - 6) {
          SoundFX.lose();
          showModal(
            'lost',
            'CRUSHED BY COUNTERWEIGHT',
            'Level 2 Defeat',
            '<p>A cracking stone counterweight fell on you! Watch for the amber warning cracks and reposition quickly.</p>',
            'Instant Retry (R)'
          );
          return;
        }
      }
    }

    // 6. Particles
    for (let i = gameState.particles.length - 1; i >= 0; i--) {
      const p = gameState.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) gameState.particles.splice(i, 1);
    }
  }

  // --- Rendering ---
  function drawBackground() {
    // Outer garden backdrop
    ctx.fillStyle = '#091913';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle garden foliage clusters outside walls
    ctx.fillStyle = '#113024';
    for (let i = 0; i < 16; i++) {
      const gx = (i * 83) % LOGICAL_W;
      const gy = i % 2 === 0 ? 45 : LOGICAL_H - 35;
      ctx.beginPath();
      ctx.arc(gx, gy, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    const b = gameState.bounds;
    // Ancient stone terrace floor
    ctx.fillStyle = '#162922';
    ctx.fillRect(b.x, b.y, b.w, b.h);

    // Stone tile grid
    ctx.strokeStyle = 'rgba(129, 199, 132, 0.07)';
    ctx.lineWidth = 1;
    const tile = 50;
    for (let x = b.x; x <= b.x + b.w; x += tile) {
      ctx.beginPath();
      ctx.moveTo(x, b.y);
      ctx.lineTo(x, b.y + b.h);
      ctx.stroke();
    }
    for (let y = b.y; y <= b.y + b.h; y += tile) {
      ctx.beginPath();
      ctx.moveTo(b.x, y);
      ctx.lineTo(b.x + b.w, y);
      ctx.stroke();
    }

    // Ancient terrace border walls
    ctx.strokeStyle = '#3b6e57';
    ctx.lineWidth = 8;
    ctx.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
    ctx.strokeStyle = '#81c784';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
  }

  function drawElectricalPaths() {
    const nodes = gameState.nodes;
    const rotors = gameState.rotors;
    if (nodes.length === 0) return;

    ctx.save();
    // Connect nodes in sequence and to rotors
    const points = [...nodes, ...rotors];
    ctx.lineWidth = gameState.dcActive ? 5 : 3;
    ctx.strokeStyle = gameState.dcActive ? '#00e676' : 'rgba(120, 144, 156, 0.35)';

    if (gameState.dcActive) {
      ctx.shadowColor = '#00e676';
      ctx.shadowBlur = 14;
    }

    for (let i = 0; i < nodes.length - 1; i++) {
      ctx.beginPath();
      ctx.moveTo(nodes[i].x, nodes[i].y);
      ctx.lineTo(nodes[i + 1].x, nodes[i + 1].y);
      ctx.stroke();
    }
    // Connect first/last node to rotors
    for (const rot of rotors) {
      const nearest = nodes.reduce((best, n) =>
        Math.hypot(n.x - rot.x, n.y - rot.y) < Math.hypot(best.x - rot.x, best.y - rot.y) ? n : best
      );
      ctx.beginPath();
      ctx.moveTo(nearest.x, nearest.y);
      ctx.lineTo(rot.x, rot.y);
      ctx.stroke();
    }

    // Animated current pulses when DC is active
    if (gameState.dcActive) {
      const pulse = (gameState.elapsed * 2.2) % 1;
      ctx.fillStyle = '#b9f6ca';
      for (let i = 0; i < nodes.length - 1; i++) {
        const px = nodes[i].x + (nodes[i + 1].x - nodes[i].x) * pulse;
        const py = nodes[i].y + (nodes[i + 1].y - nodes[i].y) * pulse;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawObstacles() {
    for (const obs of gameState.obstacles) {
      ctx.save();
      ctx.fillStyle = obs.type === 'pedestal' ? '#1f3d32' : '#263832';
      ctx.strokeStyle = '#558b73';
      ctx.lineWidth = 2;
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

      // Decorative inner jade trim
      ctx.strokeStyle = 'rgba(129, 199, 132, 0.35)';
      ctx.strokeRect(obs.x + 6, obs.y + 6, obs.w - 12, obs.h - 12);
      ctx.restore();
    }
  }

  function drawCounterweights() {
    for (const cw of gameState.counterweights) {
      ctx.save();
      ctx.translate(cw.x, cw.y);

      if (cw.state === 'idle') {
        ctx.fillStyle = 'rgba(84, 110, 122, 0.25)';
        ctx.strokeStyle = 'rgba(144, 164, 174, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, cw.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (cw.state === 'cracking') {
        const pulse = 0.5 + 0.5 * Math.sin(gameState.elapsed * 18);
        ctx.fillStyle = `rgba(255, 179, 0, ${0.2 + pulse * 0.25})`;
        ctx.strokeStyle = '#ffb300';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, cw.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Warning cracks
        ctx.beginPath();
        ctx.moveTo(-18, -12);
        ctx.lineTo(0, 2);
        ctx.lineTo(16, -14);
        ctx.moveTo(0, 2);
        ctx.lineTo(-6, 20);
        ctx.stroke();
      } else {
        // Fallen stone counterweight
        ctx.fillStyle = '#455a64';
        ctx.strokeStyle = '#ff5252';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, cw.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffcdd2';
        ctx.font = 'bold 12px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('CRUSH', 0, 4);
      }
      ctx.restore();
    }
  }

  function drawNodes() {
    for (const n of gameState.nodes) {
      const aligned = n.position === n.targetPosition;
      const isHovered = gameState.hoveredNodeId === n.id;
      const nearPlayer = Math.hypot(gameState.player.x - n.x, gameState.player.y - n.y) < 88;

      ctx.save();
      ctx.translate(n.x, n.y);

      // Outer jade platform
      ctx.fillStyle = aligned ? 'rgba(0, 230, 118, 0.16)' : 'rgba(255, 213, 79, 0.12)';
      ctx.strokeStyle = aligned ? '#00e676' : isHovered || nearPlayer ? '#ffd54f' : '#4db6ac';
      ctx.lineWidth = isHovered || nearPlayer ? 3.5 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, n.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Brush contact arm (flips between A and B)
      const angle = n.position === 0 ? -Math.PI / 4 : Math.PI / 4;
      ctx.rotate(angle + n.flipAnim * 0.4);
      ctx.fillStyle = aligned ? '#69f0ae' : '#ffd54f';
      ctx.fillRect(-6, -n.radius + 6, 12, n.radius * 1.4);

      ctx.restore();

      // Labels (A / B)
      ctx.fillStyle = '#e0f2f1';
      ctx.font = 'bold 12px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText(`${n.id}: ${n.position === 0 ? 'A' : 'B'}`, n.x, n.y + n.radius + 16);

      if (nearPlayer && gameState.mode === 'playing') {
        ctx.fillStyle = '#ffd54f';
        ctx.font = 'bold 11px Segoe UI';
        ctx.fillText('[SPACE / CLICK]', n.x, n.y - n.radius - 10);
      }
    }
  }

  function drawRotors() {
    for (const rot of gameState.rotors) {
      ctx.save();
      ctx.translate(rot.x, rot.y);
      ctx.rotate(rot.angle);

      // Outer ring
      ctx.fillStyle = '#1b332b';
      ctx.strokeStyle = gameState.dcActive ? '#69f0ae' : '#78909c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, rot.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Mechanical spokes
      ctx.strokeStyle = gameState.dcActive ? '#00e676' : '#546e7a';
      ctx.lineWidth = 5;
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (rot.radius - 6), Math.sin(a) * (rot.radius - 6));
        ctx.stroke();
      }

      // Center hub
      ctx.fillStyle = gameState.dcActive ? '#b9f6ca' : '#90a4ae';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawShadow() {
    if (!gameState.shadow.active) return;
    const s = gameState.shadow;
    ctx.save();
    ctx.translate(s.x, s.y);

    if (s.warning) {
      ctx.strokeStyle = '#ff5252';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius + 10 + Math.sin(gameState.elapsed * 14) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(18, 12, 28, 0.88)';
    ctx.strokeStyle = '#ab47bc';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing eyes
    ctx.fillStyle = '#ff5252';
    ctx.beginPath();
    ctx.arc(-5, -3, 2.5, 0, Math.PI * 2);
    ctx.arc(5, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawPlayer() {
    const p = gameState.player;
    const bob = Math.sin(p.animTime) * 2.2;

    ctx.save();
    ctx.translate(p.x, p.y + bob);

    // Shadow under player
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, p.radius - 2 - bob, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jade robe body
    ctx.fillStyle = '#2e7d32';
    ctx.strokeStyle = '#a5d6a7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Facing indicator (jade talisman)
    const fx = Math.cos(p.facing) * 11;
    const fy = Math.sin(p.facing) * 11;
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawParticles() {
    for (const p of gameState.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHUD() {
    const lvl = LEVELS[gameState.levelIndex];

    // Top HUD bar
    ctx.fillStyle = 'rgba(8, 22, 17, 0.88)';
    ctx.fillRect(0, 0, LOGICAL_W, 88);
    ctx.strokeStyle = '#2e6f56';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 88);
    ctx.lineTo(LOGICAL_W, 88);
    ctx.stroke();

    // Level Title
    ctx.fillStyle = '#a5d6a7';
    ctx.font = 'bold 18px Segoe UI';
    ctx.textAlign = 'left';
    ctx.fillText(lvl.name, 22, 30);

    // Commutator Connection Status
    const alignedCount = gameState.nodes.filter(n => n.position === n.targetPosition).length;
    ctx.fillStyle = '#cfd8dc';
    ctx.font = '14px Segoe UI';
    ctx.fillText(`Commutator: ${alignedCount}/${gameState.nodes.length} Aligned`, 22, 56);

    // Direct Current Status
    ctx.fillStyle = gameState.dcActive ? '#00e676' : '#ffab40';
    ctx.font = 'bold 15px Segoe UI';
    ctx.fillText(`DC Flow: ${gameState.dcActive ? 'ACTIVE' : 'INTERRUPTED'}`, 260, 30);

    // Rotor Status
    const rotorPct = Math.round(gameState.rotorSpeedMultiplier * 100);
    ctx.fillStyle = rotorPct > 50 ? '#80cbc4' : '#90a4ae';
    ctx.font = '14px Segoe UI';
    ctx.fillText(`Rotors: ${rotorPct}% Speed`, 260, 56);

    // Objective Progress Bar
    const progress = Math.min(1, gameState.chargeTime / gameState.targetCharge);
    const barX = 480;
    const barY = 22;
    const barW = 300;
    const barH = 20;

    ctx.fillStyle = '#0d1f18';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = gameState.dcActive ? '#00e676' : '#4db6ac';
    ctx.fillRect(barX, barY, barW * progress, barH);
    ctx.strokeStyle = '#66bb6a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, barY, barW, barH);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(`Objective Charge: ${Math.floor(progress * 100)}%`, barX + barW / 2, barY + 14);

    // Shadow Hazard Warning (Level 2)
    if (lvl.hasShadow) {
      ctx.textAlign = 'left';
      if (!gameState.shadow.active) {
        ctx.fillStyle = '#ce93d8';
        ctx.font = '13px Segoe UI';
        const rem = Math.max(0, lvl.shadowDelay - gameState.elapsed).toFixed(1);
        ctx.fillText(`Shadow Spawning in ${rem}s`, 480, 66);
      } else if (gameState.shadow.warning) {
        ctx.fillStyle = '#ff5252';
        ctx.font = 'bold 14px Segoe UI';
        ctx.fillText('⚠ SHADOW APPROACHING!', 480, 66);
      } else {
        ctx.fillStyle = '#b39ddb';
        ctx.font = '13px Segoe UI';
        ctx.fillText('Shadow Active (3s Delay)', 480, 66);
      }
    }

    // Bottom Tutorial Banner
    if (lvl.tutorial && lvl.tutorial.length > 0) {
      ctx.fillStyle = 'rgba(8, 22, 17, 0.85)';
      ctx.fillRect(0, LOGICAL_H - 46, LOGICAL_W, 46);
      ctx.fillStyle = '#c8e6c9';
      ctx.font = '13.5px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText(lvl.tutorial.join('  •  '), LOGICAL_W / 2, LOGICAL_H - 18);
    }
  }

  function render() {
    drawBackground();
    drawElectricalPaths();
    drawObstacles();
    drawCounterweights();
    drawNodes();
    drawRotors();
    drawShadow();
    drawPlayer();
    drawParticles();
    drawHUD();
  }

  // --- Main Loop ---
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Initialize Level 1 in background behind title modal
  loadLevel(0);
  requestAnimationFrame(loop);
})();
