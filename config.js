export const BASE_LOCATION = { x: 60, y: 300 };

export const PATHS = [
    [ { x: 992, y: 91 }, { x: 824, y: 93 }, { x: 749, y: 166 }, { x: 586, y: 147 }, { x: 492, y: 97 }, { x: 265, y: 94 }, { x: 233, y: 203 }, { x: 58, y: 206 }, { x: 50, y: 280 }, BASE_LOCATION ],
    [ { x: 989, y: 587 }, { x: 899, y: 470 }, { x: 755, y: 510 }, { x: 564, y: 495 }, { x: 478, y: 403 }, { x: 359, y: 457 }, { x: 31, y: 496 }, { x: 27, y: 481 }, { x: 120, y: 369 }, { x: 68, y: 310 }, BASE_LOCATION ],
    [ { x: 990, y: 305 }, { x: 895, y: 308 }, { x: 845, y: 367 }, { x: 699, y: 373 }, { x: 585, y: 263 }, { x: 462, y: 264 }, { x: 328, y: 376 }, { x: 200, y: 326 }, { x: 79, y: 305 }, BASE_LOCATION ]
];

export const ENEMY_TYPES = {
    blue:   { image: 'enemy_blue',   size: 20, hp: 3,  speed: 0.6,  gold: 15,  xp: 10 },
    red:    { image: 'enemy_red',    size: 30, hp: 3,  speed: 1.6, gold: 20,  xp: 17 },
    orange: { image: 'enemy_orange', size: 40, hp: 18, speed: 0.3,  gold: 50,  xp: 30 },
    devil:  { image: 'enemy_devil',  size: 65, hp: 30, speed: 0.5,  gold: 150, xp: 100, damage: 10, fireRate: 0.3, range: 90  },
};

export const TURRET_STATS = { cost: 7, range: 140, damage: 1.1, fireRate: 1.2, hp: 150 };

export const TRAP_STATS = { cost: 3, slowFactor: 0.75, maxUses: 15, radius: 30 };

export const WAVES = [
    { blue: 4 },
    { blue: 7 },
    { blue: 11, red: 2 },
    { blue: 14, red: 3 },
    { blue: 17, red: 6, orange: 2 },
    { blue: 24, red: 9, orange: 4 },
];

export const MAX_TURRETS = 12;
export const MAX_LEVEL = 10;

export const LEVEL_COLORS = {
    1: '#FFFFFF', 2: '#D3D3D3', 3: '#808080', 4: '#90EE90', 5: '#008000',
    6: '#ADD8E6', 7: '#0000FF', 8: '#FFD700', 9: '#BF00FF', 10: '#FF0000'
};
