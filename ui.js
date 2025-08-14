// ui.js

// --- UI ЕЛЕМЕНТИ ---
const goldCounter = document.getElementById('gold-counter');
const enemyCounter = document.getElementById('enemy-counter');
const waveTimerEl = document.getElementById('wave-timer');
const startWaveBtn = document.getElementById('start-wave-btn');
const buildTurretBtn = document.getElementById('build-turret-btn');
const buildTrapBtn = document.getElementById('build-trap-btn');
const removeBtn = document.getElementById('remove-btn');
const pauseBtn = document.getElementById('pause-btn');
const restartBtn = document.getElementById('restart-btn');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const baseHpBar = document.getElementById('base-hp-bar');
const baseHpText = document.getElementById('base-hp-text');
const modalBackdrop = document.getElementById('modal-backdrop');
const splashScreen = document.getElementById('splash-screen');
const playScreen = document.getElementById('play-screen');
const rulesScreen = document.getElementById('rules-screen');
const closeRulesBtn = document.getElementById('close-rules-btn');
const playBtn = document.getElementById('play-btn');
const waveSummaryScreen = document.getElementById('wave-summary-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const restartGameOverBtn = document.getElementById('restart-game-over-btn');
const closeWaveSummaryBtn = document.getElementById('close-wave-summary-btn');
const summaryTitle = document.getElementById('wave-summary-title');
const summaryTime = document.getElementById('summary-time');
const summaryKills = document.getElementById('summary-kills');
const summaryLeaks = document.getElementById('summary-leaks');
const summaryBonus = document.getElementById('summary-bonus'); // NEW
const summaryRecordsList = document.getElementById('summary-records-list');


/**
 * Ініціалізує початкові тексти в UI.
 */
export function setupUI() {
    splashScreen.innerHTML = `<h1>Сильна Земля</h1><p style="font-size: 1.5em;">Ґрунтовий Дозор</p>`;
    document.getElementById('rules-title').textContent = "Охорона Рідної Землі";
    document.getElementById('rules-p1').textContent = "Ваша мета - захистити родючі ґрунти України від загарбників.";
    document.getElementById('rules-p2').textContent = "Будуйте очисні установки та сповільнюючі пастки з чорнозему.";
    document.getElementById('rules-p3').textContent = "Установки знешкоджують ворожу техніку, а чорнозем її сповільнює.";
    document.getElementById('rules-p4').textContent = "За знищення ворогів ви отримуєте ресурси для посилення захисту.";
}

/**
 * Оновлює всі динамічні елементи UI.
 * @param {object} gameState - Поточний стан гри.
 */
export function updateUI(gameState) {
    goldCounter.textContent = `Ресурси: ${gameState.gold} ⚡`;
    const enemiesToSpawnCount = gameState.spawnQueues.reduce((sum, q) => sum + q.enemies.length, 0);
    enemyCounter.textContent = `Загарбники: ${gameState.enemies.length + enemiesToSpawnCount}`;

    if (gameState.waveState === 'waiting') {
        waveTimerEl.textContent = `Наступна хвиля за: ${gameState.waveTimer.toFixed(1)}с`;
        startWaveBtn.classList.remove('hidden');
        if (gameState.waveTimer <= 5) {
            waveTimerEl.classList.add('pulsing-timer');
        } else {
            waveTimerEl.classList.remove('pulsing-timer');
        }
    } else {
        waveTimerEl.textContent = `Хвиля ${gameState.currentWave}`;
        startWaveBtn.classList.add('hidden');
        waveTimerEl.classList.remove('pulsing-timer');
    }

    const hpPercentage = Math.max(0, (gameState.castleHP / 100) * 100);
    baseHpBar.style.width = `${hpPercentage}%`;
    baseHpText.textContent = `${Math.round(gameState.castleHP)} / 100`;

    buildTurretBtn.textContent = `Установка (${gameState.nextTurretCost}⚡)`;
    buildTrapBtn.textContent = `Чорнозем (${gameState.nextTrapCost}⚡)`;
    buildTurretBtn.disabled = gameState.turrets.length >= 12; // MAX_TURRETS
}

/**
 * Показує стартові екрани.
 * @param {function} onPlayCallback - Функція, що викликається після натискання "Зрозуміло!".
 */
export function showSplashScreen(onPlayCallback) {
    modalBackdrop.classList.remove('hidden');
    splashScreen.classList.remove('hidden');
    playScreen.classList.add('hidden');
    rulesScreen.classList.add('hidden');

    setTimeout(() => {
        splashScreen.classList.add('hidden');
        playScreen.classList.remove('hidden');
    }, 2000);

    playBtn.onclick = () => {
        playScreen.classList.add('hidden');
        rulesScreen.classList.remove('hidden');
    };

    closeRulesBtn.onclick = () => {
        rulesScreen.classList.add('hidden');
        modalBackdrop.classList.add('hidden');
        onPlayCallback();
    };
}

/**
 * Показує екран завершення гри.
 * @param {object} gameState - Поточний стан гри.
 */
export function showGameOverScreen(gameState) {
    modalBackdrop.classList.remove('hidden');
    gameOverScreen.classList.remove('hidden');
    document.getElementById('final-waves').textContent = `Відбито хвиль: ${Math.max(0, gameState.currentWave - 1)}`;
    document.getElementById('final-kills').textContent = `Знешкоджено ворогів: ${gameState.stats.totalKills}`;
    document.getElementById('final-time').textContent = `Час гри: ${Math.floor(gameState.stats.gameTime / 60)}хв ${Math.floor(gameState.stats.gameTime % 60)}с`;
    document.getElementById('final-gold-earned').textContent = `Отримано ресурсів: ${gameState.stats.totalGoldEarned} ⚡`;
    document.getElementById('final-gold-spent').textContent = `Витрачено ресурсів: ${gameState.stats.totalGoldSpent} ⚡`;
}

/**
 * MODIFIED: Показує розширене повідомлення про завершення хвилі.
 */
export function showWaveSummary(waveNumber, kills, leaks, time, records, bonus) {
    modalBackdrop.classList.remove('hidden');
    waveSummaryScreen.classList.remove('hidden');

    summaryTitle.textContent = `Хвилю ${waveNumber} відбито!`;
    summaryTime.textContent = `Час: ${time.toFixed(2)}с`;
    summaryKills.textContent = `Знешкоджено: ${kills} ворогів`;
    summaryLeaks.textContent = `Пропущено: ${leaks} ворогів`;

    // NEW: Відображення бонусу
    if (bonus > 0) {
        summaryBonus.textContent = `Бонус за чисту хвилю: +${bonus} ⚡`;
        summaryBonus.classList.remove('hidden');
    } else {
        summaryBonus.classList.add('hidden');
    }

    summaryRecordsList.innerHTML = ''; // Очищуємо старий список
    if (records.length > 0) {
        records.forEach(recordTime => {
            const li = document.createElement('li');
            li.textContent = `${recordTime.toFixed(2)}с`;
            // Якщо поточний час є в списку рекордів, підсвічуємо його
            if (recordTime === time) {
                li.classList.add('new-record');
            }
            summaryRecordsList.appendChild(li);
        });
    } else {
        summaryRecordsList.innerHTML = '<li>Ще немає рекордів.</li>';
    }
}

/**
 * Встановлює обробники подій для всіх кнопок UI.
 * @param {object} callbacks - Об'єкт з функціями-обробниками з main.js.
 */
export function setupEventListeners(callbacks) {
    pauseBtn.addEventListener('click', callbacks.onPause);
    restartBtn.addEventListener('click', callbacks.onRestart);
    restartGameOverBtn.addEventListener('click', callbacks.onRestart);
    buildTurretBtn.addEventListener('click', () => callbacks.onSetBuildMode('turret'));
    buildTrapBtn.addEventListener('click', () => callbacks.onSetBuildMode('trap'));
    removeBtn.addEventListener('click', () => callbacks.onSetBuildMode('remove'));
    startWaveBtn.addEventListener('click', callbacks.onStartWaveEarly);

    closeWaveSummaryBtn.addEventListener('click', () => {
        waveSummaryScreen.classList.add('hidden');
        if (gameOverScreen.classList.contains('hidden')) {
            modalBackdrop.classList.add('hidden');
        }
    });

    fullscreenBtn.addEventListener('click', () => {
        const gameContainer = document.getElementById('game-container');
        if (!document.fullscreenElement) {
            gameContainer.requestFullscreen().catch(err => {
                alert(`Помилка повноекранного режиму: ${err.message}`);
            });
        } else {
            document.exitFullscreen();
        }
    });
}

/**
 * Оновлює візуальний стан кнопок будівництва.
 * @param {string|null} buildMode - Поточний режим будівництва.
 */
export function updateBuildButtons(buildMode) {
    const activeBorderStyle = '3px solid #f1c40f';
    const defaultBorderStyle = '2px solid #5a4d41';
    buildTurretBtn.style.border = (buildMode === 'turret') ? activeBorderStyle : defaultBorderStyle;
    buildTrapBtn.style.border = (buildMode === 'trap') ? activeBorderStyle : defaultBorderStyle;
    removeBtn.style.border = (buildMode === 'remove') ? activeBorderStyle : defaultBorderStyle;
}
