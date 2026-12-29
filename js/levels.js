// Level definitions for G0622: Jade Commutator
// Canvas logical dimensions: 1200 x 750

const LEVELS = [
  {
    id: 1,
    name: 'Level 1: Outer Jade Terrace',
    subtitle: 'Establish Direct Current',
    playerStart: { x: 220, y: 540 },
    targetChargeSeconds: 8,
    hasShadow: false,
    shadowDelay: 3.0,
    tutorial: [
      'Move with WASD or Arrow Keys. Approach a Jade Node or click it directly.',
      'Press SPACE / E (or Click) to flip the brush contact between positions A and B.',
      'Align both nodes to complete the Direct Current circuit and power the rotors!'
    ],
    // Playable terrace bounds (inside ancient walls)
    bounds: { x: 70, y: 110, w: 1060, h: 570 },
    // Decorative & solid pillars / stone blocks
    obstacles: [
      { x: 140, y: 180, w: 56, h: 56, type: 'pillar' },
      { x: 1004, y: 180, w: 56, h: 56, type: 'pillar' },
      { x: 140, y: 570, w: 56, h: 56, type: 'pillar' },
      { x: 1004, y: 570, w: 56, h: 56, type: 'pillar' },
      { x: 560, y: 365, w: 80, h: 80, type: 'pedestal' }
    ],
    // Jade Commutator Nodes (2-node assembly)
    nodes: [
      {
        id: 'N1',
        label: 'West Jade Node',
        x: 360,
        y: 390,
        radius: 34,
        position: 0,      // 0 = A, 1 = B
        targetPosition: 1 // Needs to be flipped to B
      },
      {
        id: 'N2',
        label: 'East Jade Node',
        x: 840,
        y: 390,
        radius: 34,
        position: 0,
        targetPosition: 1
      }
    ],
    // Rotating mechanical rotors
    rotors: [
      { x: 600, y: 210, radius: 46, speed: 2.2 },
      { x: 600, y: 575, radius: 40, speed: -2.6 }
    ],
    // No counterweights in Level 1
    counterweights: []
  },
  {
    id: 2,
    name: 'Level 2: Inner Imperial Sanctum',
    subtitle: 'Multi-Node Circuit, Shadow & Counterweights',
    playerStart: { x: 170, y: 600 },
    targetChargeSeconds: 12,
    hasShadow: true,
    shadowDelay: 3.0,
    tutorial: [
      'Align all 4 Jade Nodes to sustain Direct Current.',
      'Avoid the 3-second Trailing Shadow and Cracking Stone Counterweights!'
    ],
    bounds: { x: 70, y: 110, w: 1060, h: 570 },
    obstacles: [
      { x: 130, y: 165, w: 52, h: 52, type: 'pillar' },
      { x: 1018, y: 165, w: 52, h: 52, type: 'pillar' },
      { x: 574, y: 374, w: 52, h: 52, type: 'pedestal' },
      { x: 350, y: 374, w: 46, h: 46, type: 'pillar' },
      { x: 804, y: 374, w: 46, h: 46, type: 'pillar' }
    ],
    // 4-node multi-node commutator
    nodes: [
      {
        id: 'N1',
        label: 'NW Node',
        x: 270,
        y: 235,
        radius: 32,
        position: 0,
        targetPosition: 1
      },
      {
        id: 'N2',
        label: 'NE Node',
        x: 930,
        y: 235,
        radius: 32,
        position: 1,
        targetPosition: 0
      },
      {
        id: 'N3',
        label: 'SW Node',
        x: 270,
        y: 555,
        radius: 32,
        position: 0,
        targetPosition: 1
      },
      {
        id: 'N4',
        label: 'SE Node',
        x: 930,
        y: 555,
        radius: 32,
        position: 1,
        targetPosition: 0
      }
    ],
    rotors: [
      { x: 600, y: 195, radius: 44, speed: 2.8 },
      { x: 600, y: 595, radius: 44, speed: -2.8 },
      { x: 150, y: 395, radius: 34, speed: 3.4 },
      { x: 1050, y: 395, radius: 34, speed: -3.4 }
    ],
    // Cracking stone counterweights that cycle: idle -> cracking (warning) -> fallen (hazard) -> reset
    counterweights: [
      { x: 470, y: 270, radius: 42, cycleDuration: 6.5, phaseOffset: 0.5 },
      { x: 730, y: 270, radius: 42, cycleDuration: 6.5, phaseOffset: 3.5 },
      { x: 470, y: 520, radius: 42, cycleDuration: 7.0, phaseOffset: 2.0 },
      { x: 730, y: 520, radius: 42, cycleDuration: 7.0, phaseOffset: 5.0 }
    ]
  }
];
