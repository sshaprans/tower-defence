import Projectile from './Projectile.js';
import { TURRET_STATS, MAX_LEVEL, LEVEL_COLORS } from '../config.js';


export default class Turret {
    constructor(x, y, cost, images, ctx, gameState) {
        this.x = x;
        this.y = y;
        this.size = 50;
        this.range = TURRET_STATS.range;
        this.damage = TURRET_STATS.damage;
        this.fireRate = TURRET_STATS.fireRate;
        this.hp = TURRET_STATS.hp;
        this.maxHp = TURRET_STATS.hp;
        this.cooldown = 0;
        this.target = null;
        this.xp = 0;
        this.level = 1;
        this.xpToNextLevel = 110;
        this.canLevelUp = false;
        this.currentCost = cost;
        this.upgradeCost = Math.ceil(this.currentCost / 2);
        this.specialization = null;  //speed or power
        this.isShaking = false;
        this.shakeDuration = 200;
        this.shakeStartTime = 0;
        this.images = images;
        this.ctx = ctx;
        this.gameState = gameState;
    }

    addXp(amount) {
        if (this.level >= MAX_LEVEL || this.canLevelUp) return;
        this.xp += amount;
        if (this.xp >= this.xpToNextLevel) {
            this.canLevelUp = true;
        }
    }

    levelUp() {
        if (this.level >= MAX_LEVEL) return;
        this.level++;
        this.xp = 0;
        this.xpToNextLevel = Math.floor(this.xpToNextLevel * 1.5);
        this.canLevelUp = false;
        const increase = Math.round(this.currentCost * 0.2);
        this.currentCost += Math.max(1, increase);
        this.upgradeCost = Math.ceil(this.currentCost / 2);
    }

    upgradeFireRate() { this.fireRate *= 1.20; this.levelUp(); }
    upgradeRange() { this.range *= 1.15; this.levelUp(); }
    upgradeDamage() { this.damage *= 1.15; this.levelUp(); }
    upgradeHealth() { this.maxHp += 15; this.hp += 15; this.levelUp(); }

    takeDamage(amount) {
        this.hp -= amount;
        this.isShaking = true;
        this.shakeStartTime = Date.now();
    }

    draw() {
        this.ctx.save();
        if (this.isShaking) {
            const elapsed = Date.now() - this.shakeStartTime;
            if (elapsed < this.shakeDuration) {
                const shakeX = (Math.random() - 0.5) * 4;
                const shakeY = (Math.random() - 0.5) * 4;
                this.ctx.translate(shakeX, shakeY);
                if (Math.floor(elapsed / 50) % 2 === 0) {
                    this.ctx.globalAlpha = 0.5;
                }
            } else {
                this.isShaking = false;
            }
        }
        this.ctx.drawImage(this.images.turret, this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        this.ctx.restore();

        if (this.canLevelUp) {
            this.ctx.beginPath();
            this.ctx.arc(this.x, this.y, this.size / 2 + 5, 0, Math.PI * 2);
            this.ctx.strokeStyle = 'yellow';
            this.ctx.lineWidth = 3;
            this.ctx.stroke();
        }
        if (this.hp < this.maxHp) {
            this.ctx.fillStyle = '#c0392b';
            this.ctx.fillRect(this.x - this.size / 2, this.y + this.size / 2 + 4, this.size, 5);
            this.ctx.fillStyle = '#2ecc71';
            this.ctx.fillRect(this.x - this.size / 2, this.y + this.size / 2 + 4, this.size * (this.hp / this.maxHp), 5);
        }
        if (this.level > 0) {
            this.ctx.font = 'bold 20px Segoe UI';
            this.ctx.fillStyle = LEVEL_COLORS[this.level] || '#FFFFFF';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.shadowColor = 'black';
            this.ctx.shadowBlur = 5;
            this.ctx.fillText(this.level, this.x, this.y);
            this.ctx.shadowBlur = 0;
        }
    }

    update(deltaTime, enemies) {
        this.cooldown -= deltaTime;
        if (this.target && (Math.hypot(this.x - this.target.x, this.y - this.target.y) > this.range || this.target.hp <= 0)) {
            this.target = null;
        }
        if (!this.target) {
            let weakestEnemy = null;
            let minHp = Infinity;
            for (const enemy of enemies) {
                if (Math.hypot(this.x - enemy.x, this.y - enemy.y) <= this.range && enemy.hp < minHp) {
                    weakestEnemy = enemy;
                    minHp = enemy.hp;
                }
            }
            this.target = weakestEnemy;
        }
        if (this.target && this.cooldown <= 0) {
            this.shoot();
            this.cooldown = 1 / this.fireRate;
        }
    }

    shoot() {
        this.gameState.projectiles.push(new Projectile(this.x, this.y, this.target, this.damage, this, this.ctx));
    }
}
