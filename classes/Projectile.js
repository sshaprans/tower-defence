//for bullet
export default class Projectile {
    constructor(x, y, target, damage, owner, ctx, color = '#f1c40f', size = 4) {
        this.x = x;
        this.y = y;
        this.target = target;
        this.damage = damage;
        this.speed = 10;
        this.owner = owner;
        this.ctx = ctx;
        this.color = color;
        this.size = size;
    }

    move() {
        if (!this.target || this.target.hp <= 0) return false;
        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const distance = Math.hypot(dx, dy);

        if (distance < this.speed) {
            this.x = this.target.x;
            this.y = this.target.y;
            return true;
        } else {
            this.x += (dx / distance) * this.speed;
            this.y += (dy / distance) * this.speed;
            return false;
        }
    }

    draw() {
        this.ctx.fillStyle = this.color;
        this.ctx.beginPath();
        this.ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        this.ctx.fill();
    }
}
