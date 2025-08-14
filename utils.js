/**
 * @param {number} width - Ширина.
 * @param {number} height - Висота.
 * @param {string} color - Колір фону.
 * @param {string} text - Текст на заповнювачі.
 * @returns {Image} - Об'єкт зображення.
 */
function createImagePlaceholder(width, height, color, text = '') {
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    tempCanvas.width = width;
    tempCanvas.height = height;
    tempCtx.fillStyle = color;
    tempCtx.fillRect(0, 0, width, height);
    if (text) {
        tempCtx.fillStyle = 'white';
        tempCtx.font = 'bold 14px Segoe UI';
        tempCtx.textAlign = 'center';
        tempCtx.textBaseline = 'middle';
        tempCtx.fillText(text, width / 2, height / 2);
    }
    const img = new Image();
    img.src = tempCanvas.toDataURL();
    return img;
}

/**
 * @param {object} imageSources - Об'єкт з назвами та шляхами до зображень.
 * @param {function} callback - Функція, що викликається після завантаження всіх зображень.
 * @returns {object} - Об'єкт із завантаженими зображеннями.
 */
export function loadImages(imageSources, callback) {
    const images = {};
    let imagesLoaded = 0;
    const numImages = Object.keys(imageSources).length;

    if (numImages === 0) {
        callback();
        return;
    }

    for (const key in imageSources) {
        images[key] = new Image();
        images[key].src = imageSources[key];
        images[key].onload = () => {
            imagesLoaded++;
            if (imagesLoaded === numImages) {
                callback(images);
            }
        };
        images[key].onerror = () => {
            console.error(`Не вдалося завантажити зображення: ${imageSources[key]}. Створюється заповнювач.`);
            let w = 50, h = 50, c = '#ff00ff', t = '?';
            if (key.includes('enemy')) { w = 40; h = 40; t = 'В'; }
            else if (key === 'turret') { w = 50; h = 50; t = 'Т'; }
            else if (key === 'trap') { w = 40; h = 40; t = 'П'; }
            else if (key === 'base') { w = 120; h = 120; t = 'База'; }
            else { w = 1000; h = 600; c = '#5b8e44'; t = ''; }

            if (key === 'enemy_blue') c = '#3498db'; else if (key === 'enemy_red') c = '#e74c3c';
            else if (key === 'enemy_orange') c = '#f39c12'; else if (key === 'enemy_devil') c = '#8e44ad';
            else if (key === 'turret') c = '#c0c0c0'; else if (key === 'trap') c = '#654321';
            else if (key === 'base') c = '#8B4513';

            images[key] = createImagePlaceholder(w, h, c, t);
            imagesLoaded++;
            if (imagesLoaded === numImages) {
                callback(images);
            }
        };
    }
}

/**
 * @param {MouseEvent} event - Подія миші.
 * @param {HTMLCanvasElement} canvas - Елемент canvas.
 * @returns {{x: number, y: number}} - Координати миші.
 */
export function getMousePos(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY
    };
}
