// for dead

export default class DeathEffect {
    constructor(x, y, size, ctx) {
        this.x = x;
        this.y = y;
        this.initialSize = size;
        this.maxSize = size * 1.8;
        this.duration = 250; // ms
        this.startTime = Date.now();
        this.ctx = ctx;
    }

    /**
     * @returns {boolean} - true, if active
     */
    update() {
        return Date.now() - this.startTime < this.duration;
    }

    /**
     * draw on canvas.
     */
    draw() {
        const progress = (Date.now() - this.startTime) / this.duration;
        const currentSize = this.initialSize + (this.maxSize - this.initialSize) * progress;
        const alpha = 1 - progress;

        this.ctx.beginPath();
        this.ctx.arc(this.x, this.y, currentSize / 2, 0, Math.PI * 2);
        this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.7})`;
        this.ctx.fill();
    }
}
