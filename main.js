// main.js
import { BASE_LOCATION, PATHS, ENEMY_TYPES, WAVES, TURRET_STATS, TRAP_STATS, MAX_TURRETS } from './config.js';
import { loadImages, getMousePos } from './utils.js';
import { setupUI, updateUI, showSplashScreen, showGameOverScreen, showWaveSummary, setupEventListeners, updateBuildButtons } from './ui.js';
import Enemy from './classes/Enemy.js';
import Boss from './classes/Boss.js';
import Turret from './classes/Turret.js';
import Trap from './classes/Trap.js';
import DeathEffect from './classes/Effect.js';

// --- НАЛАШТУВАННЯ ГРИ ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const DEBUG_MODE = false;

let gameState;
let images = {};
let lastTime;
let lastMousePos = { x: 0, y: 0 };
let animationFrameId;

/**
 * Скидає стан гри до початкового.
 */
function resetGameState() {
    gameState = {
        gold: 40,
        castleHP: 100,
        currentWave: 0,
        enemies: [],
        turrets: [],
        traps: [],
        projectiles: [],
        effects: [],
        isPaused: false,
        isGameOver: false,
        buildMode: null,
        waveState: 'waiting',
        waveTimer: 15,
        spawnQueues: PATHS.map(() => ({ enemies: [], timer: 0 })),
        baseSpawnInterval: 0.7,
        bossAppearances: 0,
        stats: { totalKills: 0, totalGoldEarned: 40, totalGoldSpent: 0, gameTime: 0 },
        waveStats: {
            startTime: 0,
            kills: 0,
            leaks: 0,
        },
        waveRecords: {},
        perfectWaveStreak: 0,
        basePerfectWaveBonus: 20,
        activeUpgradeMenu: null,
        activeSpecializationMenu: null,
        hoveredInfoStructure: null,
        nextTurretCost: TURRET_STATS.cost,
        nextTrapCost: TRAP_STATS.cost,
    };
}

/**
 * Головний ігровий цикл.
 * @param {number} timestamp - Час, наданий requestAnimationFrame.
 */
function gameLoop(timestamp) {
    if (gameState.isGameOver) {
        cancelAnimationFrame(animationFrameId);
        return;
    }
    if (!gameState.isPaused) {
        if (lastTime === undefined) lastTime = timestamp;
        const deltaTime = (timestamp - lastTime) / 1000;
        lastTime = timestamp;
        update(deltaTime);
    }
    draw();
    animationFrameId = requestAnimationFrame(gameLoop);
}

/**
 * Оновлює стан всіх ігрових об'єктів.
 * @param {number} deltaTime - Час, що минув з останнього кадру.
 */
function update(deltaTime) {
    if(!gameState.isPaused) gameState.stats.gameTime += deltaTime;

    if (gameState.waveState === 'waiting') {
        gameState.waveTimer -= deltaTime;
        if (gameState.waveTimer <= 0) {
            startNextWave();
        }
    }
    else if (gameState.waveState === 'spawning') {
        gameState.spawnQueues.forEach((queue, index) => {
            if (queue.enemies.length > 0) {
                queue.timer -= deltaTime;
                if (queue.timer <= 0) {
                    spawnEnemy(index);
                    queue.timer = gameState.baseSpawnInterval;
                }
            }
        });
        const allSpawned = gameState.spawnQueues.every(q => q.enemies.length === 0);
        if (allSpawned) {
            gameState.waveState = 'active';
        }
    }

    gameState.turrets.forEach(t => t.update(deltaTime, gameState.enemies));
    gameState.projectiles = gameState.projectiles.filter(p => {
        const hit = p.move();
        if (hit) {
            if (p.target) p.target.takeDamage(p.damage, p.owner);
            return false;
        }
        return !(!p.target || p.target.hp <= 0);
    });

    gameState.enemies.forEach(enemy => {
        if (enemy instanceof Boss) {
            enemy.update(deltaTime, gameState.turrets);
        } else {
            enemy.move();
        }
        gameState.traps.forEach(trap => {
            if (Math.hypot(enemy.x - trap.x, enemy.y - trap.y) < trap.size / 2) {
                trap.applyEffect(enemy);
            }
        });
        if (enemy.pathIndex >= enemy.path.length) {
            gameState.castleHP -= enemy.hp;
            enemy.hp = 0;
            gameState.waveStats.leaks++;
            if (gameState.castleHP <= 0) {
                gameState.castleHP = 0;
                gameOver();
            }
        }
    });

    const killedEnemies = gameState.enemies.filter(e => e.hp <= 0);
    killedEnemies.forEach(e => {
        if (e.pathIndex < e.path.length) {
            gameState.gold += Math.round(e.gold);
            gameState.stats.totalGoldEarned += Math.round(e.gold);
            gameState.stats.totalKills++;
            gameState.waveStats.kills++;
            gameState.effects.push(new DeathEffect(e.x, e.y, e.size, ctx));

            // MODIFIED: Нова логіка розподілу досвіду 60/40
            const allStructures = [...gameState.turrets, ...gameState.traps];
            const attackers = [...e.damagers];
            const bystanders = allStructures.filter(s => !e.damagers.has(s));

            // Розподіл 60% досвіду між атакуючими
            if (attackers.length > 0) {
                const xpForAttackers = (e.xp * 0.6) / attackers.length;
                attackers.forEach(attacker => {
                    if (attacker.addXp) {
                        attacker.addXp(xpForAttackers);
                    }
                });
            }

            // Розподіл 40% досвіду між спостерігачами
            if (bystanders.length > 0) {
                const xpForBystanders = (e.xp * 0.4) / bystanders.length;
                bystanders.forEach(bystander => {
                    if (bystander.addXp) {
                        bystander.addXp(xpForBystanders);
                    }
                });
            }
        }
    });

    gameState.enemies = gameState.enemies.filter(e => e.hp > 0);
    gameState.turrets = gameState.turrets.filter(t => t.hp > 0);
    gameState.traps = gameState.traps.filter(t => t.usesLeft > 0);
    gameState.effects = gameState.effects.filter(effect => effect.update());

    if (gameState.waveState === 'active' && gameState.enemies.length === 0) {
        endWave();
    }

    updateUI(gameState);
    updateHoverInfoState();
}

/**
 * Малює всі ігрові об'єкти на canvas.
 */
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (images.background) ctx.drawImage(images.background, 0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.lineWidth = 40;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const path of PATHS) {
        ctx.beginPath();
        ctx.moveTo(path[0].x, path[0].y);
        for (let i = 1; i < path.length; i++) {
            ctx.lineTo(path[i].x, path[i].y);
        }
        ctx.stroke();
    }

    const baseSize = 100;
    if (images.base) ctx.drawImage(images.base, BASE_LOCATION.x - baseSize / 2, BASE_LOCATION.y - baseSize / 2, baseSize, baseSize);
    gameState.traps.forEach(t => t.draw());
    gameState.turrets.forEach(t => t.draw());
    gameState.enemies.forEach(e => e.draw());
    gameState.projectiles.forEach(p => p.draw());
    gameState.effects.forEach(effect => effect.draw());

    if (gameState.buildMode) drawBuildPreview();
    drawStructureInfo();
    drawUpgradeUI();
    drawSpecializationUI();
}

// --- ЛОГІКА ХВИЛЬ ---

function getScaledStats(type) {
    const baseStats = { ...ENEMY_TYPES[type], type: type };
    const wave = gameState.currentWave;

    const scalingCycles = Math.floor((wave - 1) / 12);
    if (scalingCycles > 0) {
        for (let i = 0; i < scalingCycles; i++) {
            baseStats.hp = Math.max(baseStats.hp + 1, baseStats.hp * 1.05);
            baseStats.gold = Math.max(baseStats.gold + 1, baseStats.gold * 1.05);
            baseStats.speed = Math.max(baseStats.speed + 0.1, baseStats.speed * 1.05);
            baseStats.xp = Math.max(baseStats.xp + 1, baseStats.xp * 1.05);
        }
    }

    if (type === 'devil' && gameState.bossAppearances > 1) {
        const bossScalingCycles = gameState.bossAppearances - 1;
        for (let i = 0; i < bossScalingCycles; i++) {
            baseStats.hp = Math.max(baseStats.hp + 1, baseStats.hp * 1.15);
            baseStats.gold = Math.max(baseStats.gold + 1, baseStats.gold * 1.15);
            baseStats.damage = Math.max(baseStats.damage + 1, baseStats.damage * 1.15);
        }
    }

    baseStats.hp = Math.round(baseStats.hp);
    baseStats.gold = Math.round(baseStats.gold);
    baseStats.xp = Math.round(baseStats.xp);
    baseStats.damage = Math.round(baseStats.damage);

    return baseStats;
}

function spawnEnemy(pathIndex) {
    const type = gameState.spawnQueues[pathIndex].enemies.shift();
    if (!type) return;

    const path = PATHS[pathIndex];
    const stats = getScaledStats(type);

    if (type === 'devil') {
        gameState.enemies.push(new Boss(stats, path, images, ctx, gameState));
    } else {
        gameState.enemies.push(new Enemy(stats, path, images, ctx));
    }
}

function startNextWave() {
    document.getElementById('start-wave-btn').classList.add('hidden');
    gameState.currentWave++;
    gameState.waveState = 'spawning';
    gameState.waveStats = { startTime: gameState.stats.gameTime, kills: 0, leaks: 0 };

    if (gameState.currentWave > 1 && (gameState.currentWave - 1) % 12 === 0) {
        gameState.baseSpawnInterval = Math.max(0.2, gameState.baseSpawnInterval - 0.03);
    }
    if (gameState.currentWave > 0 && gameState.currentWave % 8 === 0) {
        gameState.bossAppearances++;
    }

    const enemiesToSpawnList = generateWaveEnemies();

    let pathCount = 1;
    if (gameState.currentWave >= 7) pathCount = 3;
    else if (gameState.currentWave >= 4) pathCount = 2;

    for (let i = 0; i < enemiesToSpawnList.length; i++) {
        const pathIndex = i % pathCount;
        gameState.spawnQueues[pathIndex].enemies.push(enemiesToSpawnList[i]);
    }

    for (let i = 0; i < pathCount; i++) {
        gameState.spawnQueues[i].timer = Math.random() * gameState.baseSpawnInterval;
    }
}

function generateWaveEnemies() {
    const waveDefIndex = (gameState.currentWave - 1) % WAVES.length;
    const cycle = Math.floor((gameState.currentWave - 1) / WAVES.length);
    const waveConfig = {};
    const currentWaveDef = WAVES[waveDefIndex];
    for (const type in currentWaveDef) {
        waveConfig[type] = (waveConfig[type] || 0) + currentWaveDef[type];
    }
    if (cycle > 0) {
        const cycleBonusDef = WAVES[WAVES.length - 1];
        for (const type in cycleBonusDef) {
            waveConfig[type] = (waveConfig[type] || 0) + cycleBonusDef[type] * cycle;
        }
    }
    if (gameState.currentWave > 0 && gameState.currentWave % 8 === 0) {
        waveConfig['devil'] = (waveConfig['devil'] || 0) + 1;
    }
    const enemies = [];
    for (const type in waveConfig) {
        for (let i = 0; i < waveConfig[type]; i++) enemies.push(type);
    }
    return enemies.sort(() => Math.random() - 0.5);
}

function endWave() {
    gameState.waveState = 'waiting';
    gameState.waveTimer = 15;
    let bonus = 0;

    if (gameState.waveStats.leaks === 0) {
        gameState.perfectWaveStreak++;
        bonus = Math.round(gameState.basePerfectWaveBonus * Math.pow(2, gameState.perfectWaveStreak - 1));
        gameState.gold += bonus;
        gameState.stats.totalGoldEarned += bonus;
    } else {
        gameState.perfectWaveStreak = 0;
        gameState.basePerfectWaveBonus += 5;
    }

    const waveTime = gameState.stats.gameTime - gameState.waveStats.startTime;
    let records = gameState.waveRecords[gameState.currentWave] || [];
    records.push(waveTime);
    records.sort((a, b) => a - b);
    gameState.waveRecords[gameState.currentWave] = records.slice(0, 3);

    showWaveSummary(
        gameState.currentWave,
        gameState.waveStats.kills,
        gameState.waveStats.leaks,
        waveTime,
        gameState.waveRecords[gameState.currentWave],
        bonus
    );
}

// --- ЛОГІКА БУДІВНИЦТВА, ПОКРАЩЕНЬ ТА UI НА CANVAS ---

function handleCanvasClick(event) {
    const mousePos = getMousePos(event, canvas);

    if (gameState.activeSpecializationMenu) {
        const structure = gameState.activeSpecializationMenu;
        const cost = (structure instanceof Turret) ? Math.ceil(gameState.nextTurretCost / 2) : Math.ceil(gameState.nextTrapCost / 2);
        const specButtons = getSpecializationButtons(structure);

        for (const btn of specButtons) {
            if (mousePos.x > btn.x && mousePos.x < btn.x + btn.w && mousePos.y > btn.y && mousePos.y < btn.y + btn.h) {
                if (gameState.gold >= cost) {
                    gameState.gold -= cost;
                    gameState.stats.totalGoldSpent += cost;
                    btn.action();
                }
                gameState.activeSpecializationMenu = null;
                return;
            }
        }
    }

    if (gameState.activeUpgradeMenu) {
        const structure = gameState.activeUpgradeMenu;
        const cost = (structure instanceof Turret) ? Math.ceil(gameState.nextTurretCost / 3) : Math.ceil(gameState.nextTrapCost / 3);
        const upgradeButtons = getUpgradeButtons(structure);

        for (const btn of upgradeButtons) {
            if (mousePos.x > btn.x && mousePos.x < btn.x + btn.w && mousePos.y > btn.y && mousePos.y < btn.y + btn.h) {
                if (gameState.gold >= cost) {
                    gameState.gold -= cost;
                    gameState.stats.totalGoldSpent += cost;
                    btn.action();
                }
                gameState.activeUpgradeMenu = null;
                return;
            }
        }
    }

    if (gameState.buildMode) {
        if (isValidPlacement(mousePos.x, mousePos.y)) {
            if (gameState.buildMode === 'turret' && gameState.gold >= gameState.nextTurretCost) {
                if (gameState.turrets.length < MAX_TURRETS) {
                    const cost = gameState.nextTurretCost;
                    gameState.gold -= cost;
                    gameState.stats.totalGoldSpent += cost;
                    gameState.turrets.push(new Turret(mousePos.x, mousePos.y, cost, images, ctx, gameState));
                    const increase = Math.round(cost * 0.4);
                    gameState.nextTurretCost += Math.max(1, increase);
                }
            } else if (gameState.buildMode === 'trap' && gameState.gold >= gameState.nextTrapCost) {
                const cost = gameState.nextTrapCost;
                gameState.gold -= cost;
                gameState.stats.totalGoldSpent += cost;
                gameState.traps.push(new Trap(mousePos.x, mousePos.y, cost, images, ctx));
                const increase = Math.round(cost * 0.4);
                gameState.nextTrapCost += Math.max(1, increase);
            } else if (gameState.buildMode === 'remove') {
                const turretIndex = gameState.turrets.findIndex(t => Math.hypot(t.x - mousePos.x, t.y - mousePos.y) < t.size / 2);
                if (turretIndex > -1) {
                    gameState.gold += Math.floor(gameState.turrets[turretIndex].currentCost / 2);
                    gameState.turrets.splice(turretIndex, 1);
                }
                const trapIndex = gameState.traps.findIndex(t => Math.hypot(t.x - mousePos.x, t.y - mousePos.y) < t.size / 2);
                if (trapIndex > -1) {
                    gameState.gold += Math.floor(gameState.traps[trapIndex].currentCost / 2);
                    gameState.traps.splice(trapIndex, 1);
                }
            }
        }
        return;
    }

    let clickedOnStructure = null;
    for (const s of [...gameState.turrets, ...gameState.traps]) {
        if (Math.hypot(s.x - mousePos.x, s.y - mousePos.y) < s.size / 2) {
            clickedOnStructure = s;
            break;
        }
    }

    gameState.activeUpgradeMenu = null;
    gameState.activeSpecializationMenu = null;

    if (clickedOnStructure && clickedOnStructure.canLevelUp) {
        if (clickedOnStructure.level === 1) {
            gameState.activeSpecializationMenu = clickedOnStructure;
        } else {
            gameState.activeUpgradeMenu = clickedOnStructure;
        }
    }
}

function isValidPlacement(x, y) {
    const size = 30;
    if (x < size || x > canvas.width - size || y < size || y > canvas.height - size) return false;
    if (Math.hypot(x - BASE_LOCATION.x, y - BASE_LOCATION.y) < 100) return false;
    for (const obj of [...gameState.turrets, ...gameState.traps]) {
        if (Math.hypot(x - obj.x, y - obj.y) < size) return false;
    }
    if (gameState.buildMode === 'turret') {
        if (gameState.turrets.length >= MAX_TURRETS) return false;
        for (const path of PATHS) {
            for (let i = 0; i < path.length - 1; i++) {
                const p1 = path[i]; const p2 = path[i+1];
                let dx = p2.x - p1.x; let dy = p2.y - p1.y;
                if (dx === 0 && dy === 0) continue;
                let t = ((x - p1.x) * dx + (y - p1.y) * dy) / (dx*dx + dy*dy);
                t = Math.max(0, Math.min(1, t));
                let nearX = p1.x + t * dx; let nearY = p1.y + t * dy;
                if(Math.hypot(x - nearX, y - nearY) < 35) return false;
            }
        }
    }
    return true;
}

function drawBuildPreview() {
    const mousePos = lastMousePos;
    if (!mousePos) return;
    ctx.globalAlpha = 0.6;
    const canPlace = isValidPlacement(mousePos.x, mousePos.y);
    const color = canPlace ? 'white' : 'red';
    if (gameState.buildMode === 'turret') {
        ctx.drawImage(images.turret, mousePos.x - 25, mousePos.y - 25, 50, 50);
        ctx.beginPath(); ctx.arc(mousePos.x, mousePos.y, TURRET_STATS.range, 0, Math.PI * 2);
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);
    } else if (gameState.buildMode === 'trap') {
        ctx.drawImage(images.trap, mousePos.x - 20, mousePos.y - 20, 40, 40);
        if (!canPlace) {
            ctx.fillStyle = 'rgba(255, 0, 0, 0.4)';
            ctx.fillRect(mousePos.x - 20, mousePos.y - 20, 40, 40);
        }
    } else if (gameState.buildMode === 'remove') {
        ctx.fillStyle = 'rgba(255, 0, 0, 0.4)';
        ctx.beginPath(); ctx.arc(mousePos.x, mousePos.y, 25, 0, Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha = 1.0;
}

function updateHoverInfoState() {
    gameState.hoveredInfoStructure = null;
    if (gameState.activeUpgradeMenu || gameState.activeSpecializationMenu || gameState.buildMode) return;

    for (const s of [...gameState.turrets, ...gameState.traps]) {
        if (Math.hypot(s.x - lastMousePos.x, s.y - lastMousePos.y) < s.size / 2) {
            gameState.hoveredInfoStructure = s;
            break;
        }
    }
}

function getSpecializationButtons(structure) {
    const buttons = [];
    const btnWidth = 100, btnHeight = 40;
    const startX = structure.x - btnWidth - 5;
    const y = structure.y - structure.size / 2 - 50;
    const cost = (structure instanceof Turret) ? Math.ceil(gameState.nextTurretCost / 2) : Math.ceil(gameState.nextTrapCost / 2);

    if (structure instanceof Turret) {
        buttons.push({
            x: startX, y, w: btnWidth, h: btnHeight, text: 'Швидкість',
            tooltip: `+10% Швидкість та Радіус (${cost}⚡)`,
            action: () => {
                structure.specialization = 'speed';
                structure.fireRate *= 1.10;
                structure.range *= 1.10;
                structure.levelUp();
                const increase = Math.round(gameState.nextTurretCost * 0.05);
                gameState.nextTurretCost += Math.max(1, increase);
            }
        });
        buttons.push({
            x: startX + btnWidth + 10, y, w: btnWidth, h: btnHeight, text: 'Сила',
            tooltip: `+10% Сила та Здоров'я (${cost}⚡)`,
            action: () => {
                structure.specialization = 'damage';
                structure.damage *= 1.10;
                structure.maxHp = Math.round(structure.maxHp * 1.10);
                structure.hp = Math.round(structure.hp * 1.10);
                structure.levelUp();
                const increase = Math.round(gameState.nextTurretCost * 0.03);
                gameState.nextTurretCost += Math.max(1, increase);
            }
        });
    } else if (structure instanceof Trap) {
        buttons.push({
            x: startX, y, w: btnWidth, h: btnHeight, text: 'Міцність',
            tooltip: `+10% Міцність та Сповільнення (${cost}⚡)`,
            action: () => {
                structure.specialization = 'durability';
                structure.maxUses = Math.round(structure.maxUses * 1.10);
                structure.usesLeft = structure.maxUses;
                const currentSlowEffect = 1 - structure.slowFactor;
                const newSlowEffect = currentSlowEffect * 1.10;
                structure.slowFactor = 1 - Math.min(0.9, newSlowEffect);
                structure.levelUp();
                const increase = Math.round(gameState.nextTrapCost * 0.03);
                gameState.nextTrapCost += Math.max(1, increase);
            }
        });
        buttons.push({
            x: startX + btnWidth + 10, y, w: btnWidth, h: btnHeight, text: 'Ефективність',
            tooltip: `+10% Радіус та Шкода (${cost}⚡)`,
            action: () => {
                structure.specialization = 'effect';
                structure.radius *= 1.10;
                if (structure.dotDamage === 0) structure.dotDamage = 0.5;
                else structure.dotDamage *= 1.10;
                structure.levelUp();
                const increase = Math.round(gameState.nextTrapCost * 0.03);
                gameState.nextTrapCost += Math.max(1, increase);
            }
        });
    }
    return buttons;
}

function getUpgradeButtons(structure) {
    const buttons = [];
    const btnSize = 30;
    let startX = structure.x;
    const y = structure.y - structure.size / 2 - 40;
    const cost = (structure instanceof Turret) ? Math.ceil(gameState.nextTurretCost / 3) : Math.ceil(gameState.nextTrapCost / 3);

    if (structure.specialization === 'speed') {
        startX = structure.x - (btnSize * 2 + 5) / 2;
        buttons.push({ x: startX, y, w: btnSize, h: btnSize, text: '🚀', tooltip: `Швидкість +20% (${cost}⚡)`, action: () => {
                structure.upgradeFireRate();
                const increase = Math.round(gameState.nextTurretCost * 0.1);
                gameState.nextTurretCost += Math.max(1, increase);
            }});
        buttons.push({ x: startX + btnSize + 5, y, w: btnSize, h: btnSize, text: '🔍', tooltip: `Радіус +15% (${cost}⚡)`, action: () => {
                structure.upgradeRange();
                const increase = Math.round(gameState.nextTurretCost * 0.1);
                gameState.nextTurretCost += Math.max(1, increase);
            }});
    } else if (structure.specialization === 'damage') {
        startX = structure.x - (btnSize * 2 + 5) / 2;
        buttons.push({ x: startX, y, w: btnSize, h: btnSize, text: '💥', tooltip: `Сила +15% (${cost}⚡)`, action: () => {
                structure.upgradeDamage();
                const increase = Math.round(gameState.nextTurretCost * 0.1);
                gameState.nextTurretCost += Math.max(1, increase);
            }});
        buttons.push({ x: startX + btnSize + 5, y, w: btnSize, h: btnSize, text: '❤️', tooltip: `Здоров'я +15HP (${cost}⚡)`, action: () => {
                structure.upgradeHealth();
                const increase = Math.round(gameState.nextTurretCost * 0.1);
                gameState.nextTurretCost += Math.max(1, increase);
            }});
    } else if (structure.specialization === 'durability') {
        startX = structure.x - (btnSize * 2 + 5) / 2;
        buttons.push({ x: startX, y, w: btnSize, h: btnSize, text: '➕', tooltip: `Міцність +30% (${cost}⚡)`, action: () => {
                structure.upgradeMaxUses();
                const increase = Math.round(gameState.nextTrapCost * 0.1);
                gameState.nextTrapCost += Math.max(1, increase);
            }});
        buttons.push({ x: startX + btnSize + 5, y, w: btnSize, h: btnSize, text: '❄️', tooltip: `Сповільнення +20% (${cost}⚡)`, action: () => {
                structure.upgradeSlowFactor();
                const increase = Math.round(gameState.nextTrapCost * 0.1);
                gameState.nextTrapCost += Math.max(1, increase);
            }});
    } else if (structure.specialization === 'effect') {
        startX = structure.x - (btnSize * 2 + 5) / 2;
        buttons.push({ x: startX, y, w: btnSize, h: btnSize, text: '🌐', tooltip: `Радіус +20% (${cost}⚡)`, action: () => {
                structure.upgradeRadius();
                const increase = Math.round(gameState.nextTrapCost * 0.1);
                gameState.nextTrapCost += Math.max(1, increase);
            }});
        buttons.push({ x: startX + btnSize + 5, y, w: btnSize, h: btnSize, text: '☣️', tooltip: `Періодична шкода (${cost}⚡)`, action: () => {
                structure.upgradeDotDamage();
                const increase = Math.round(gameState.nextTrapCost * 0.1);
                gameState.nextTrapCost += Math.max(1, increase);
            }});
    }
    return buttons;
}

function drawMenuUI(buttons) {
    let hoveredButton = null;
    buttons.forEach(btn => {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
        ctx.strokeStyle = '#f1c40f';
        ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
        ctx.fillStyle = 'white';
        ctx.font = btn.text.length > 2 ? '14px Segoe UI' : '20px Segoe UI Emoji';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(btn.text, btn.x + btn.w / 2, btn.y + btn.h / 2);

        if (lastMousePos.x > btn.x && lastMousePos.x < btn.x + btn.w && lastMousePos.y > btn.y && lastMousePos.y < btn.y + btn.h) {
            hoveredButton = btn;
        }
    });

    if (hoveredButton && hoveredButton.tooltip) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.font = '14px Segoe UI';
        const textWidth = ctx.measureText(hoveredButton.tooltip).width;
        const tooltipX = lastMousePos.x + 15;
        const tooltipY = lastMousePos.y;
        ctx.fillRect(tooltipX, tooltipY, textWidth + 10, 20);
        ctx.fillStyle = 'white';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(hoveredButton.tooltip, tooltipX + 5, tooltipY + 3);
    }
}

function drawSpecializationUI() {
    if (!gameState.activeSpecializationMenu) return;
    const buttons = getSpecializationButtons(gameState.activeSpecializationMenu);
    drawMenuUI(buttons);
}

function drawUpgradeUI() {
    if (!gameState.activeUpgradeMenu) return;
    const buttons = getUpgradeButtons(gameState.activeUpgradeMenu);
    drawMenuUI(buttons);
}

function drawStructureInfo() {
    const s = gameState.hoveredInfoStructure;
    if (!s) return;

    if (s instanceof Turret) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.range, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.font = '14px Segoe UI';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const info = [];
    if (s instanceof Turret) {
        info.push(`Урон: ${s.damage.toFixed(2)}`);
        info.push(`Швидкість: ${(s.fireRate).toFixed(2)}/с`);
        info.push(`Здоров'я: ${s.hp}/${s.maxHp}`);
    } else {
        info.push(`Міцність: ${s.usesLeft}/${s.maxUses}`);
        info.push(`Сповільнення: ${((1 - s.slowFactor) * 100).toFixed(0)}%`);
    }

    const boxWidth = 140;
    const boxHeight = info.length * 20 + 10;
    const boxX = s.x + s.size / 2 + 10;
    const boxY = s.y - boxHeight / 2;

    ctx.fillRect(boxX, boxY, boxWidth, boxHeight);
    ctx.fillStyle = 'white';
    info.forEach((line, index) => {
        ctx.fillText(line, boxX + 10, boxY + 5 + index * 20);
    });
}

// --- КЕРУВАННЯ ГРОЮ ---

function gameOver() {
    gameState.isGameOver = true;
    showGameOverScreen(gameState);
}

function restartGame() {
    if (animationFrameId) cancelAnimationFrame(animationFrameId);

    document.getElementById('game-over-screen').classList.add('hidden');

    init();
}

function togglePause() {
    gameState.isPaused = !gameState.isPaused;
    document.getElementById('pause-btn').textContent = gameState.isPaused ? 'Продовжити' : 'Пауза';
    if (!gameState.isPaused) {
        lastTime = undefined;
        animationFrameId = requestAnimationFrame(gameLoop);
    } else {
        cancelAnimationFrame(animationFrameId);
    }
}

function setBuildMode(mode) {
    gameState.buildMode = (gameState.buildMode === mode) ? null : mode;
    updateBuildButtons(gameState.buildMode);
}

/**
 * Ініціалізація гри.
 */
function init() {
    setupUI();
    resetGameState();

    const imageSources = {
        background: './img/background.png',
        base: './img/base.png',
        turret: './img/turret.png',
        trap: './img/trap.png',
        enemy_blue: './img/enemy_blue.png',
        enemy_red: './img/enemy_red.png',
        enemy_orange: './img/enemy_orange.png',
        enemy_devil: './img/enemy_devil.png'
    };

    loadImages(imageSources, (loadedImages) => {
        images = loadedImages;
        if (DEBUG_MODE) {
            animationFrameId = requestAnimationFrame(gameLoop);
        } else {
            showSplashScreen(() => {
                lastTime = undefined;
                animationFrameId = requestAnimationFrame(gameLoop);
            });
        }
    });

    canvas.addEventListener('click', handleCanvasClick);
    canvas.addEventListener('mousemove', (e) => {
        lastMousePos = getMousePos(e, canvas);
    });

    document.addEventListener('keydown', (event) => {
        if (event.code === 'Space') {
            event.preventDefault();
            togglePause();
        }
        if (event.key === 'Escape') {
            setBuildMode(null);
        }
    });

    setupEventListeners({
        onPause: togglePause,
        onRestart: restartGame,
        onSetBuildMode: setBuildMode,
        onStartWaveEarly: () => {
            if (gameState.waveState === 'waiting') gameState.waveTimer = 0;
        }
    });

    updateUI(gameState);
}

// Запуск гри
init();
