export default class Enemy {
    constructor(stats, path, images, ctx) {
        this.type = stats.type;
        this.stats = stats;
        this.path = path;
        this.x = path[0].x;
        this.y = path[0].y;
        this.size = this.stats.size;
        this.hp = this.stats.hp;
        this.maxHp = this.stats.hp;
        this.speed = this.stats.speed;
        this.gold = this.stats.gold;
        this.xp = this.stats.xp;
        this.pathIndex = 1;
        this.slowFactor = 1;
        this.angle = 0;
        this.damagers = new Set();
        this.dot = { active: false, damage: 0, interval: 0, timer: 0, duration: 0, endTime: 0 };
        this.images = images;
        this.ctx = ctx;
    }

    draw() {
        this.ctx.save();
        this.ctx.translate(this.x, this.y);

        if (this.slowFactor < 1) {
            this.ctx.globalAlpha = 0.6 + Math.sin(Date.now() / 100) * 0.2;
        }
        if (this.dot.active) {
            if (Math.floor(Date.now() / 100) % 2 === 0) {
                this.ctx.filter = 'brightness(1.5) saturate(2)';
            }
        }

        this.ctx.rotate(this.angle + Math.PI);
        this.ctx.drawImage(this.images[this.stats.image], -this.size / 2, -this.size / 2, this.size, this.size);
        this.ctx.restore();

        if (this.dot.active) {
            this.ctx.font = '20px Segoe UI Emoji';
            this.ctx.fillText('🔥', this.x, this.y - this.size);
        }

        this.ctx.fillStyle = '#c0392b';
        this.ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2 - 10, this.size, 5);
        this.ctx.fillStyle = '#2ecc71';
        this.ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2 - 10, this.size * (this.hp / this.maxHp), 5);
    }

    move() {
        if (this.pathIndex >= this.path.length) return;

        const target = this.path[this.pathIndex];
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        const distance = Math.hypot(dx, dy);
        const currentSpeed = this.speed * this.slowFactor;

        this.angle = Math.atan2(dy, dx);

        if (distance < currentSpeed) {
            this.x = target.x;
            this.y = target.y;
            this.pathIndex++;
        } else {
            this.x += (dx / distance) * currentSpeed;
            this.y += (dy / distance) * currentSpeed;
        }
    }

    takeDamage(amount, damager) {
        this.hp -= amount;
        if (damager) {
            this.damagers.add(damager);
        }
    }
}
