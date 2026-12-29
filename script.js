// ==========================================
// 1. НАСТРОЙКИ TELEGRAM БОТА И FIREBASE
// ==========================================
const TG_TOKEN = "9003538266:AAGZSePecRgHoK66Qvv1Xslj8nokzj-32eE"; 
const ADMIN_ID = "5332300801";   

const FIREBASE_CONFIG = {
    apiKey: "AIzaSyAafGjQZNOt-LloQ_rzdpJPa_4NnIQJDoE",
    authDomain: "https://firebaseapp.com",
    databaseURL: "https://firebasedatabase.app",
    projectId: "standdrop-8e2c2",
    storageBucket: "standdrop-8e2c2.firebasestorage.app",
    messagingSenderId: "530527035545",
    appId: "1:530527035545:web:2adc8fde5f400f8a069808"
};

setTimeout(() => {
    const splash = document.getElementById("splashScreen");
    if (splash) {
        splash.classList.add("splash-hide");
        setTimeout(() => { splash.style.display = "none"; }, 450);
    }
}, 2600);

// ==========================================
// 2. СОСТОЯНИЕ ИГРОКА И ЭКОНОМИКА
// ==========================================
let balance = parseInt(localStorage.getItem('sd2_balance')) || 0;
let userXP = parseInt(localStorage.getItem('sd2_xp')) || 0;
let currentTgUser = { id: "000000000", username: "PLAYER" };

const dailyRewards = new Array(15, 25, 40, 60, 85, 120, 200);

const promoCodesDatabase = {
    "CYBER2026": 300,
    "STANDDROP": 100,
    "START": 50
};

// ==========================================
// 3. ИНИЦИАЛИЗАЦИЯ ПРИ ЗАГРУЗКЕ
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    updateAllDisplays();
    initTelegramProfile();
    initRealtimeOnline();
    renderDailyStreak();
    startGiveawayTimers();

    const neonCoin = document.getElementById("neonCoin");
    if (neonCoin) {
        neonCoin.addEventListener("click", handleCoinClick);
    }
});

function initTelegramProfile() {
    const tg = window.Telegram && window.Telegram.WebApp;
    const tgUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;

    if (tg) {
        tg.ready();
        tg.expand();
    }

    if (tgUser) {
        currentTgUser.id = tgUser.id;
        currentTgUser.username = tgUser.username 
            ? `@${tgUser.username}` 
            : `${tgUser.first_name || ''} ${tgUser.last_name || ''}`.trim() || 'PLAYER';

        if (tgUser.photo_url) {
            const imgTag = `<img src="${tgUser.photo_url}" alt="Avatar">`;
            document.getElementById('top-avatar').innerHTML = imgTag;
            document.getElementById('profile-avatar-box').innerHTML = imgTag;
        }
    } else {
        const fakeId = localStorage.getItem('sd2_fake_id') || Math.floor(100000000 + Math.random() * 900000000);
        localStorage.setItem('sd2_fake_id', fakeId);
        currentTgUser.id = fakeId;
        currentTgUser.username = "STANDDROP PLAYER";
    }

    document.getElementById('top-tg-id').innerText = currentTgUser.id;
    document.getElementById('top-username').innerText = currentTgUser.username;
    document.getElementById('profile-tg-display').innerText = currentTgUser.id;
    document.querySelector('.profile-name').innerText = currentTgUser.username;
}

// ==========================================
// 4. УРОВНИ, ОПЫТ И ОБНОВЛЕНИЕ БАЛАНСА
// ==========================================
function addXP(amount) {
    const oldLevel = Math.floor(userXP / 100) + 1;
    userXP += amount;
    localStorage.setItem('sd2_xp', userXP);
    const newLevel = Math.floor(userXP / 100) + 1;

    if (newLevel > oldLevel) {
        const lvlBonus = newLevel * 20;
        animateBalanceGain(lvlBonus);
        showToast(`Новый уровень ${newLevel}! Бонус: +${lvlBonus} 🪙`, 'success', '🆙');
    }
    updateAllDisplays();
}

function getRankName(level) {
    if (level >= 15) return "Легенда Standoff";
    if (level >= 10) return "Мастер дропа";
    if (level >= 5) return "Охотник за голдой";
    if (level >= 2) return "Продвинутый";
    return "Новичок";
}

function updateAllDisplays() {
    document.getElementById('balance').innerText = balance;
    document.getElementById('profile-balance-text').innerText = balance;

    const level = Math.floor(userXP / 100) + 1;
    const currentLevelXP = userXP % 100;

    document.getElementById('top-lvl').innerText = level;
    document.getElementById('profile-lvl-num').innerText = level;
    document.getElementById('profile-xp-text').innerText = `${currentLevelXP} / 100 XP`;
    document.getElementById('profileXpBar').style.width = `${currentLevelXP}%`;
    document.getElementById('profile-rank-title').innerText = `Ранг: ${getRankName(level)}`;
}

// ==========================================
// 5. ЕЖЕДНЕВНЫЙ БОНУС (7 ДНЕЙ)
// ==========================================
function renderDailyStreak() {
    const container = document.getElementById('streak-days-container');
    const btn = document.getElementById('btnClaimDaily');
    const statusText = document.getElementById('daily-status-text');
    if (!container) return;

    const streakDay = parseInt(localStorage.getItem('sd2_streak_day')) || 0;
    const lastClaimDate = localStorage.getItem('sd2_last_claim') || "";
    const todayStr = new Date().toDateString();
    const isClaimedToday = (lastClaimDate === todayStr);

    container.innerHTML = '';
    dailyRewards.forEach((reward, idx) => {
        const box = document.createElement('div');
        box.className = 'streak-day-box';
        if (idx < streakDay) box.classList.add('claimed');
        if (idx === streakDay && !isClaimedToday) box.classList.add('current');

        box.innerHTML = `<span class="s-day-num">Д${idx + 1}</span><span class="s-day-val">+${reward}</span>`;
        container.appendChild(box);
    });

    if (isClaimedToday) {
        btn.disabled = true;
        btn.innerText = "Получено сегодня ✓";
        statusText.innerText = "Приходи завтра";
        statusText.style.color = "#858595";
    } else {
        btn.disabled = false;
        btn.innerText = `Забрать +${dailyRewards[streakDay]} 🪙`;
        statusText.innerText = "Доступно!";
        statusText.style.color = "#2ed573";
    }
}

function claimDailyBonus() {
    const todayStr = new Date().toDateString();
    if (localStorage.getItem('sd2_last_claim') === todayStr) return;

    let streakDay = parseInt(localStorage.getItem('sd2_streak_day')) || 0;
    const reward = dailyRewards[streakDay];

    animateBalanceGain(reward);
    addXP(25);
    showToast(`Ежедневный бонус: +${reward} 🪙 и +25 XP`, 'success', '🔥');

    streakDay = (streakDay + 1) % 7;
    localStorage.setItem('sd2_streak_day', streakDay);
    localStorage.setItem('sd2_last_claim', todayStr);
    renderDailyStreak();
}
// ==========================================
// 6. НАВИГАЦИЯ ПО ВКЛАДКАМ И ИГРАМ
// ==========================================
function switchTab(tabName, element) {
    if (tabName !== 'games') {
        exitGame();
    }

    if (element) {
        const ripple = document.createElement('div');
        ripple.classList.add('nav-ripple');
        element.appendChild(ripple);
        setTimeout(() => ripple.remove(), 350);

        document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active-nav'));
        element.classList.add('active-nav');
    }

    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active-tab'));
    const targetTab = document.getElementById('tab-' + tabName);
    if (targetTab) targetTab.classList.add('active-tab');
}

function enterGame(gameId) {
    document.getElementById('games-list-view').style.display = 'none';
    if (gameId === 'clicker') {
        document.getElementById('game-clicker-screen').style.display = 'flex';
        clickerProgress = 0;
        updateClickerUI();
    } else if (gameId === 'wheel') {
        document.getElementById('game-wheel-screen').style.display = 'flex';
    }
}

function exitGame() {
    document.getElementById('games-list-view').style.display = 'block';
    document.getElementById('game-clicker-screen').style.display = 'none';
    document.getElementById('game-wheel-screen').style.display = 'none';
}

// ==========================================
// 7. КИБЕР-КЛИКЕР 2.0 (КОМБО x2 И КРИТЫ)
// ==========================================
let clickerProgress = 0;
const maxClicks = 500;
const clickerReward = 15;
let lastClickTime = 0;
let comboStreak = 0;

function updateClickerUI() {
    document.getElementById('clicker-counter-text').innerText = `${clickerProgress} / ${maxClicks}`;
    const pct = Math.min(100, (clickerProgress / maxClicks) * 100);
    document.getElementById('clickerProgressBar').style.width = `${pct}%`;
}

function handleCoinClick(event) {
    if (clickerProgress >= maxClicks) return;

    const now = Date.now();
    if (now - lastClickTime < 280) {
        comboStreak++;
    } else {
        comboStreak = 1;
    }
    lastClickTime = now;

    const isCombo = comboStreak >= 8;
    const isCrit = Math.random() < 0.08;

    let gain = isCombo ? 2 : 1;
    if (isCrit) gain += 4;

    const comboBadge = document.getElementById('comboIndicator');
    if (comboBadge) {
        comboBadge.innerText = isCombo ? "КОМБО x2 🔥" : "КОМБО x1";
        comboBadge.style.color = isCombo ? "#ffb834" : "#00fff2";
    }

    clickerProgress = Math.min(maxClicks, clickerProgress + gain);
    updateClickerUI();
    createClickParticle(event, gain, isCrit);

    if (clickerProgress >= maxClicks) {
        animateBalanceGain(clickerReward);
        addXP(30);
        showToast(`Заряд полон! Награда: +${clickerReward} 🪙 и +30 XP`, 'success', '⚡');
        setTimeout(() => exitGame(), 400);
    }
}

function createClickParticle(event, amount, isCrit) {
    const container = document.getElementById("click-particles-container");
    if (!container) return;

    const particle = document.createElement("div");
    particle.className = isCrit ? "particle-plus crit" : "particle-plus";
    particle.innerText = isCrit ? `CRIT +${amount}!` : `+${amount}`;

    const rect = container.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    particle.style.left = `${x - 15}px`;
    particle.style.top = `${y - 20}px`;
    container.appendChild(particle);

    setTimeout(() => particle.remove(), 450);
}

// ==========================================
// 8. КОЛЕСО ФОРТУНЫ (ФИЗИКА ВРАЩЕНИЯ)
// ==========================================
let wheelCurrentDeg = 0;
let isWheelSpinning = false;
const wheelPrizes = new Array(5, 50, 10, 150, 0, 35);

function spinFortuneWheel() {
    if (isWheelSpinning) return;
    const spinCost = 25;

    if (balance < spinCost) {
        showToast(`Нужно ${spinCost} 🪙 для вращения колеса`, 'error', '🎡');
        return;
    }

    balance -= spinCost;
    localStorage.setItem('sd2_balance', balance);
    updateAllDisplays();

    isWheelSpinning = true;
    const btn = document.getElementById('btnSpinWheel');
    btn.disabled = true;

    const randomIndex = Math.floor(Math.random() * wheelPrizes.length);
    const prize = wheelPrizes[randomIndex];

    const segmentAngle = 60;
    const targetOffset = 360 - (randomIndex * segmentAngle + 30);
    const extraSpins = 360 * 5;
    wheelCurrentDeg += extraSpins + (targetOffset - (wheelCurrentDeg % 360) + 360) % 360;

    const disc = document.getElementById('fortuneWheel');
    disc.style.transform = `rotate(${wheelCurrentDeg}deg)`;

    setTimeout(() => {
        isWheelSpinning = false;
        btn.disabled = false;
        addXP(15);

        if (prize > 0) {
            animateBalanceGain(prize);
            showToast(`Выигрыш в колесе: +${prize} 🪙!`, 'success', '🎉');
        } else {
            showToast('В этот раз выпал 0 🪙. Попробуй ещё!', 'info', '🎲');
        }
    }, 4300);
}
// ==========================================
// 9. МАГАЗИН КЕЙСОВ (С ТОЧНОЙ ЦЕНТРОВКОЙ)
// ==========================================
let isCaseOpening = false;

const caseLootTables = {
    starter: new Array(10, 15, 20, 25, 35, 45, 60),
    cyber: new Array(40, 55, 70, 90, 120, 150, 200),
    gold: new Array(120, 160, 220, 280, 380, 500, 600)
};

function openCase(tier, cost) {
    if (isCaseOpening) return;

    if (balance < cost) {
        showToast(`Не хватает монет! Нужно ${cost} 🪙`, 'error', '📦');
        return;
    }

    balance -= cost;
    localStorage.setItem('sd2_balance', balance);
    updateAllDisplays();

    isCaseOpening = true;
    const box = document.getElementById('caseRouletteBox');
    const track = document.getElementById('rouletteTrack');
    box.style.display = 'block';

    const pool = caseLootTables[tier];
    const totalSlots = 35;
    const winIndex = 28;
    const winAmount = pool[Math.floor(Math.random() * pool.length)];

    track.style.transition = 'none';
    track.style.transform = 'translateX(0px)';
    track.innerHTML = '';

    for (let i = 0; i < totalSlots; i++) {
        const val = (i === winIndex) ? winAmount : pool[Math.floor(Math.random() * pool.length)];
        const slot = document.createElement('div');
        slot.className = 'roulette-slot';
        if (i === winIndex) slot.id = 'winningRouletteSlot';
        slot.innerHTML = `<span>🪙</span><b>${val}</b>`;
        track.appendChild(slot);
    }

    const boxCenter = box.clientWidth / 2;
    const slotWidth = 74;
    const slotGap = 8;
    const winSlotCenter = (winIndex * (slotWidth + slotGap)) + (slotWidth / 2);

    const safeJitter = Math.floor(Math.random() * 36) - 18;
    const targetX = -(winSlotCenter - boxCenter + safeJitter);

    track.getBoundingClientRect();

    setTimeout(() => {
        track.style.transition = 'transform 3.6s cubic-bezier(0.12, 0.85, 0.18, 1)';
        track.style.transform = `translateX(${targetX}px)`;
    }, 30);

    setTimeout(() => {
        isCaseOpening = false;
        const winSlotEl = document.getElementById('winningRouletteSlot');
        if (winSlotEl) winSlotEl.classList.add('winner-slot');

        animateBalanceGain(winAmount);
        addXP(40);
        showToast(`Из кейса выпало: +${winAmount} 🪙!`, 'success', '🎁');
    }, 3700);
}

// ==========================================
// 10. ЖИВЫЕ РОЗЫГРЫШИ И ТАЙМЕРЫ
// ==========================================
function joinGiveaway(gwId, entryCost) {
    const key = `sd2_gw_joined_${gwId}`;
    if (localStorage.getItem(key)) {
        showToast('Ты уже участвуешь в этом розыгрыше!', 'info', '✅');
        return;
    }

    if (entryCost > 0) {
        if (balance < entryCost) {
            showToast(`Для VIP-входа нужно ${entryCost} 🪙`, 'error', '💎');
            return;
        }
        balance -= entryCost;
        localStorage.setItem('sd2_balance', balance);
        updateAllDisplays();
    }

    localStorage.setItem(key, 'true');
    addXP(20);

    const btn = document.getElementById(`btnGw${gwId}`);
    if (btn) {
        btn.innerText = 'Вы участвуете ✓';
        btn.classList.add('joined');
    }

    const countEl = document.getElementById(`gwCount${gwId}`);
    if (countEl) {
        const num = parseInt(countEl.innerText.replace(/\s/g, '')) + 1;
        countEl.innerText = num.toLocaleString('ru-RU');
    }

    showToast('Заявка на розыгрыш принята! Удачи!', 'success', '🎉');
}

function startGiveawayTimers() {
    [1, 2].forEach(id => {
        if (localStorage.getItem(`sd2_gw_joined_${id}`)) {
            const btn = document.getElementById(`btnGw${id}`);
            if (btn) {
                btn.innerText = 'Вы участвуете ✓';
                btn.classList.add('joined');
            }
        }
    });

    let sec1 = 9919;
    let sec2 = 40805;

    setInterval(() => {
        if (sec1 > 0) sec1--;
        if (sec2 > 0) sec2--;

        const t1 = document.getElementById('gwTimer1');
        const t2 = document.getElementById('gwTimer2');
        if (t1) t1.innerText = formatTime(sec1);
        if (t2) t2.innerText = formatTime(sec2);
    }, 1000);
}

function formatTime(totalSec) {
    const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
}
// ==========================================
// 11. РЕКЛАМА И БУСТЕРЫ
// ==========================================
let activeBoostCallback = null;

function triggerClickerBoost() {
    if (clickerProgress >= maxClicks) return;

    activeBoostCallback = function() {
        const bonusClicks = Math.floor(maxClicks * 0.25);
        clickerProgress = Math.min(maxClicks, clickerProgress + bonusClicks);
        updateClickerUI();

        if (clickerProgress >= maxClicks) {
            animateBalanceGain(clickerReward);
            addXP(30);
            showToast(`Заряд полон! Награда: +${clickerReward} 🪙`, 'success', '🎉');
            exitGame();
        } else {
            showToast(`Буст +25% (+${bonusClicks} энергии)!`, 'info', '⚡️');
        }
    };

    startAdSimulation("Рекламный буст +25% энергии...");
}

function startAd() {
    activeBoostCallback = function() {
        animateBalanceGain(15);
        addXP(20);
        showToast('Награда за просмотр: +15 🪙 и +20 XP', 'success', '🎬');
    };
    startAdSimulation("Спонсорский ролик...");
}

function startAdSimulation(titleText) {
    const adModal = document.getElementById("adModal");
    const progressBar = document.getElementById("progressBar");
    const timerText = document.getElementById("timer");
    const titleElement = document.getElementById("adModalTitle");

    if (titleElement) titleElement.innerText = titleText;
    adModal.style.display = "flex";
    
    let timeLeft = 5;
    timerText.innerText = `${timeLeft} сек.`;
    
    progressBar.style.transition = "none";
    progressBar.style.transform = "scaleX(0)";
    
    setTimeout(() => {
        progressBar.style.transition = "transform 5s linear";
        progressBar.style.transform = "scaleX(1)";
    }, 50);

    const interval = setInterval(() => {
        timeLeft--;
        timerText.innerText = `${timeLeft} сек.`;
        
        if (timeLeft <= 0) {
            clearInterval(interval);
            adModal.style.display = "none";
            if (typeof activeBoostCallback === "function") {
                activeBoostCallback();
                activeBoostCallback = null;
            }
        }
    }, 1000);
}

// ==========================================
// 12. ПРОМОКОДЫ И АНИМАЦИЯ БАЛАНСА
// ==========================================
function activatePromoCode() {
    const promoInput = document.getElementById('promoInput');
    if (!promoInput) return;

    const enteredCode = promoInput.value.trim().toUpperCase();
    if (!enteredCode) {
        showToast('Введите промокод в поле!', 'error', '⚠️');
        return;
    }

    const activatedKey = `sd2_promo_${enteredCode}`;
    if (localStorage.getItem(activatedKey)) {
        showToast('Этот промокод уже активирован', 'error', '❌');
        return;
    }

    if (enteredCode in promoCodesDatabase) {
        const prizeCoins = promoCodesDatabase[enteredCode];
        localStorage.setItem(activatedKey, "true");
        animateBalanceGain(prizeCoins);
        addXP(35);
        showToast(`Промокод принят: +${prizeCoins} 🪙 и +35 XP`, 'success', '🎁');
        promoInput.value = "";
    } else {
        showToast('Неверный или истёкший промокод', 'error', '❌');
    }
}

function animateBalanceGain(amountToGive) {
    const balanceBox = document.querySelector('.top-balance-box');
    const balanceText = document.getElementById('balance');
    const profileBalanceText = document.getElementById('profile-balance-text');
    
    if (!balanceText || !balanceBox) return;

    balanceBox.classList.add('pulse-glow');
    let startValue = balance;
    balance += amountToGive;
    localStorage.setItem('sd2_balance', balance);

    const duration = 300;
    const startTime = performance.now();

    function step(currentTime) {
        const elapsedTime = currentTime - startTime;
        if (elapsedTime < duration) {
            const val = Math.floor(startValue + (amountToGive * (elapsedTime / duration)));
            balanceText.innerText = val;
            if (profileBalanceText) profileBalanceText.innerText = val;
            requestAnimationFrame(step);
        } else {
            updateAllDisplays();
            setTimeout(() => balanceBox.classList.remove('pulse-glow'), 50);
        }
    }
    requestAnimationFrame(step);
}

// ==========================================
// 13. МАГАЗИН И ВЫВОД ГОЛДЫ В TELEGRAM
// ==========================================
function selectGoldPack(amount) {
    const tariffSelect = document.getElementById('tariff');
    if (tariffSelect) tariffSelect.value = amount;
    openWithdrawModal();
}

function openWithdrawModal() { document.getElementById('withdrawModal').style.display = 'flex'; }
function closeWithdrawModal() { document.getElementById('withdrawModal').style.display = 'none'; }

function processWithdraw() {
    const tariffGold = parseInt(document.getElementById('tariff').value);
    const costInCoins = tariffGold * 10;
    const standoffId = document.getElementById('userId').value.trim();

    if (!standoffId || standoffId.length < 5) {
        showToast('Введите корректный игровой ID (минимум 5 цифр)', 'error', '⚠️');
        return;
    }

    if (balance < costInCoins) {
        showToast(`Недостаточно монет! Нужно ${costInCoins} 🪙`, 'error', '💸');
        return;
    }

    const submitBtn = document.querySelector('.btn-submit');
    submitBtn.disabled = true;
    submitBtn.innerText = 'Отправка заявки...';

    const orderId = Math.floor(100000 + Math.random() * 900000);
    const dateNow = new Date().toLocaleString('ru-RU');

    const textMessage = 
        `🚨 <b>НОВАЯ ЗАЯВКА НА ВЫВОД #${orderId}</b>\n\n` +
        `🎮 <b>Standoff 2 ID:</b> <code>${standoffId}</code>\n` +
        `💰 <b>Сумма вывода:</b> ${tariffGold} Голды\n` +
        `💸 <b>Списано монет:</b> ${costInCoins} 🪙\n` +
        `👤 <b>Игрок:</b> ${currentTgUser.username}\n` +
        `🆔 <b>Telegram ID:</b> <code>${currentTgUser.id}</code>\n` +
        `🕒 <b>Время:</b> ${dateNow}`;

    const apiUrl = "https://telegram.org" + TG_TOKEN + "/sendMessage";

    fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            chat_id: ADMIN_ID,
            text: textMessage,
            parse_mode: 'HTML'
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.ok) {
            balance -= costInCoins;
            updateAllDisplays();
            localStorage.setItem('sd2_balance', balance);

            if (typeof firebase !== 'undefined' && firebase.apps.length) {
                firebase.database().ref('withdraw_requests/' + orderId).set({
                    orderId: orderId,
                    standoffId: standoffId,
                    gold: tariffGold,
                    coinsSpent: costInCoins,
                    tgUser: currentTgUser.username,
                    tgId: currentTgUser.id,
                    status: 'pending',
                    createdAt: firebase.database.ServerValue.TIMESTAMP
                });
            }

            showToast(`Заявка #${orderId} на ${tariffGold} голды отправлена!`, 'success', '🚀');
            document.getElementById('userId').value = '';
            closeWithdrawModal();
        } else {
            showToast(`Ошибка Telegram: ${data.description || 'проверьте токен'}`, 'error', '❌');
        }
    })
    .catch(() => {
        showToast('Ошибка сети при отправке заявки. Монеты сохранены', 'error', '📡');
    })
    .finally(() => {
        submitBtn.disabled = false;
        submitBtn.innerText = 'Создать заявку';
    });
}

// ==========================================
// 14. НЕОНОВЫЕ УВЕДОМЛЕНИЯ (TOAST)
// ==========================================
function showToast(message, type = 'info', icon = '🔔') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg && tg.HapticFeedback) {
        if (type === 'error') tg.HapticFeedback.notificationOccurred('error');
        else if (type === 'success') tg.HapticFeedback.notificationOccurred('success');
        else tg.HapticFeedback.impactOccurred('light');
    }

    const toast = document.createElement('div');
    toast.className = `neon-toast ${type}`;
    toast.innerHTML = `<div class="neon-toast-icon">${icon}</div><div class="neon-toast-text">${message}</div>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-out');
        setTimeout(() => toast.remove(), 250);
    }, 2800);
}

// ==========================================
// 15. КОМПАКТНЫЙ СЧЁТЧИК ОНЛАЙНА (FIREBASE)
// ==========================================
function initRealtimeOnline() {
    const myId = String(currentTgUser.id);
    const countEl = document.getElementById("onlineTotalCount");

    try {
        if (!firebase.apps.length) {
            firebase.initializeApp(FIREBASE_CONFIG);
        }
        const db = firebase.database();
        const myRef = db.ref("online_users/" + myId);
        const allUsersRef = db.ref("online_users");

        db.ref(".info/connected").on("value", (snap) => {
            if (snap.val() === true) {
                myRef.onDisconnect().remove();
                myRef.set({
                    name: currentTgUser.username,
                    joinedAt: firebase.database.ServerValue.TIMESTAMP
                });
            }
        });

        allUsersRef.on("value", (snapshot) => {
            const usersObj = snapshot.val() || {};
            const onlineCount = Object.keys(usersObj).length || 1;
            if (countEl) countEl.innerText = onlineCount;
        });
    } catch (e) {
        if (countEl) countEl.innerText = "1";
    }
}