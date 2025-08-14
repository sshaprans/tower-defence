import { TRAP_STATS, MAX_LEVEL, LEVEL_COLORS } from '../config.js';

export default class Trap {
    constructor(x, y, cost, images, ctx) {
        this.x = x;
        this.y = y;
        this.size = 40;
        this.maxUses = TRAP_STATS.maxUses;
        this.usesLeft = TRAP_STATS.maxUses;
        this.slowFactor = TRAP_STATS.slowFactor;
        this.radius = TRAP_STATS.radius;
        this.dotDamage = 0;
        this.xp = 0;
        this.level = 1;
        this.xpToNextLevel = 110;
        this.canLevelUp = false;
        this.currentCost = cost;
        this.upgradeCost = Math.ceil(this.currentCost / 2);
        this.specialization = null; // 'durability' or 'effect'
        this.images = images;
        this.ctx = ctx;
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
    }

    upgradeMaxUses() {
        this.maxUses = Math.round(this.maxUses * 1.30);
        this.usesLeft = this.maxUses;
        this.levelUp();
    }

    upgradeSlowFactor() {
        const currentSlowEffect = 1 - this.slowFactor;
        const newSlowEffect = currentSlowEffect * 1.20;
        this.slowFactor = 1 - newSlowEffect;
        this.levelUp();
    }

    upgradeRadius() { this.radius *= 1.2; this.levelUp(); }
    upgradeDotDamage() {
        if (this.dotDamage === 0) this.dotDamage = 0.5;
        else this.dotDamage *= 1.2;
        this.levelUp();
    }

    draw() {
        this.ctx.globalAlpha = 0.8 + (this.usesLeft / this.maxUses) * 0.2;
        this.ctx.drawImage(this.images.trap, this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        this.ctx.globalAlpha = 1.0;

        if (this.canLevelUp) {
            this.ctx.beginPath();
            this.ctx.arc(this.x, this.y, this.size / 2 + 5, 0, Math.PI * 2);
            this.ctx.strokeStyle = 'yellow';
            this.ctx.lineWidth = 3;
            this.ctx.stroke();
        }

        if (this.level > 0) {
            this.ctx.font = 'bold 18px Segoe UI';
            this.ctx.fillStyle = LEVEL_COLORS[this.level] || '#FFFFFF';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.shadowColor = 'black';
            this.ctx.shadowBlur = 5;
            this.ctx.fillText(this.level, this.x, this.y);
            this.ctx.shadowBlur = 0;
        }
    }

    applyEffect(enemy) {
        if (enemy.slowFactor === 1) { // Застосовуємо ефект, тільки якщо ворог не сповільнений
            enemy.slowFactor = this.slowFactor;
            enemy.damagers.add(this);
            this.usesLeft--;
            setTimeout(() => {
                // Перевіряємо, чи ворог ще існує
                if (enemy) {
                    enemy.slowFactor = 1;
                }
            }, 1500);
        }
    }
}
