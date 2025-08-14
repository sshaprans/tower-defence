import Enemy from './Enemy.js';
import Projectile from './Projectile.js';

export default class Boss extends Enemy {
    constructor(stats, path, images, ctx, gameState) {
        super(stats, path, images, ctx);
        this.attackRange = this.stats.range;
        this.attackDamage = this.stats.damage;
        this.attackRate = this.stats.fireRate;
        this.attackCooldown = 0;
        this.targetTurret = null;
        this.animationFrame = 0;
        this.isAttacking = false;
        this.gameState = gameState;
    }

    update(deltaTime, turrets) {
        this.attackCooldown -= deltaTime;
        this.animationFrame += deltaTime * 10;

        if (this.targetTurret && (this.targetTurret.hp <= 0 || Math.hypot(this.x - this.targetTurret.x, this.y - this.targetTurret.y) > this.attackRange)) {
            this.targetTurret = null;
            this.isAttacking = false;
        }
        if (!this.targetTurret) {
            let closestTurret = null;
            let minDistance = Infinity;
            for (const turret of turrets) {
                const distance = Math.hypot(this.x - turret.x, this.y - turret.y);
                if (distance <= this.attackRange && distance < minDistance) {
                    minDistance = distance;
                    closestTurret = turret;
                }
            }
            this.targetTurret = closestTurret;
        }

        if (this.targetTurret) {
            this.isAttacking = true;
            if (this.attackCooldown <= 0) {
                this.targetTurret.takeDamage(this.attackDamage);
                this.gameState.projectiles.push(new Projectile(this.x, this.y, this.targetTurret, this.attackDamage, this, this.ctx, '#8e44ad', 8));
                this.attackCooldown = 1 / this.attackRate;
            }
        } else {
            this.isAttacking = false;
            super.move();
        }
    }

    draw() {
        this.ctx.save();
        this.ctx.translate(this.x, this.y);
        this.ctx.rotate(this.angle + Math.PI);
        this.ctx.drawImage(this.images[this.stats.image], -this.size / 2, -this.size / 2, this.size, this.size);
        this.ctx.restore();

        this.ctx.fillStyle = '#c0392b';
        this.ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2 - 10, this.size, 5);
        this.ctx.fillStyle = '#2ecc71';
        this.ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2 - 10, this.size * (this.hp / this.maxHp), 5);
    }
}
