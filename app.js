import { tarotCards } from './cards.js';

// Инициализация VK Bridge
vkBridge.send('VKWebAppInit');

// Состояние приложения
const state = {
    currentCard: null,
    lastDrawDate: null
};

// DOM элементы
const screens = {
    home: document.getElementById('screen-home'),
    reading: document.getElementById('screen-reading'),
    history: document.getElementById('screen-history'),
    about: document.getElementById('screen-about')
};

// Элементы главного экрана
const btnDraw = document.getElementById('btn-draw');
const btnHistory = document.getElementById('btn-history');
const btnAbout = document.getElementById('btn-about');
const currentDate = document.getElementById('current-date');

// Элементы экрана предсказания
const cardImage = document.getElementById('card-image');
const cardName = document.getElementById('card-name');
const cardNumber = document.getElementById('card-number');
const cardMeaning = document.getElementById('card-meaning');
const cardAdvice = document.getElementById('card-advice');
const cardLove = document.getElementById('card-love');
const cardWork = document.getElementById('card-work');
const btnShare = document.getElementById('btn-share');
const btnSave = document.getElementById('btn-save');
const btnBackHome = document.getElementById('btn-back-home');

// Элементы истории
const btnBackHistory = document.getElementById('btn-back-history');
const historyList = document.getElementById('history-list');
const btnClearHistory = document.getElementById('btn-clear-history');

// Элементы «О Таро»
const btnBackAbout = document.getElementById('btn-back-about');

// Уведомления
const toast = document.getElementById('toast');

// === Инициализация ===

function init() {
    // Установка даты
    const today = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    currentDate.textContent = today.toLocaleDateString('ru-RU', options);
    
    // Проверка, было ли уже предсказание сегодня
    const savedData = localStorage.getItem('tarotLastDraw');
    if (savedData) {
        const data = JSON.parse(savedData);
        const lastDraw = new Date(data.date);
        const now = new Date();
        
        if (lastDraw.toDateString() === now.toDateString()) {
            // Уже было предсказание сегодня — показываем его
            state.currentCard = tarotCards.find(c => c.id === data.cardId);
            showReading(state.currentCard, false);
            return;
        }
    }
    
    // Загрузка истории
    loadHistory();
}

// === Навигация ===

function showScreen(screenName) {
    Object.values(screens).forEach(screen => screen.classList.remove('active'));
    screens[screenName].classList.add('active');
}

// === Логика предсказания ===

function drawCard() {
    // Проверка: можно ли тянуть карту сегодня
    const savedData = localStorage.getItem('tarotLastDraw');
    if (savedData) {
        const data = JSON.parse(savedData);
        const lastDraw = new Date(data.date);
        const now = new Date();
        
        if (lastDraw.toDateString() === now.toDateString()) {
            showToast('Предсказание на сегодня уже получено!');
            return;
        }
    }
    
    // Анимация перетасовки
    btnDraw.disabled = true;
    btnDraw.textContent = '🔄 Перетасовка...';
    
    setTimeout(() => {
        // Случайный выбор карты
        const randomIndex = Math.floor(Math.random() * tarotCards.length);
        const card = tarotCards[randomIndex];
        
        // Сохранение данных
        state.currentCard = card;
        saveDrawData(card.id);
        
        // Показ предсказания
        showReading(card, true);
        
        // Сброс кнопки
        btnDraw.disabled = false;
        btnDraw.textContent = '✨ Получить предсказание';
    }, 1500);
}

function showReading(card, animate = true) {
    cardImage.textContent = card.icon;
    cardName.textContent = card.name;
    cardNumber.textContent = `Старший Аркан ${card.id}`;
    cardMeaning.textContent = card.meaning;
    cardAdvice.textContent = card.advice;
    cardLove.textContent = card.love;
    cardWork.textContent = card.work;
    
    showScreen('reading');
    
    if (animate) {
        addToHistory(card);
    }
}

function saveDrawData(cardId) {
    const data = {
        cardId: cardId,
        date: new Date().toISOString()
    };
    localStorage.setItem('tarotLastDraw', JSON.stringify(data));
}

// === История ===

function addToHistory(card) {
    const history = getHistory();
    const record = {
        cardId: card.id,
        date: new Date().toISOString()
    };
    
    history.unshift(record);
    
    // Храним последние 30 записей
    if (history.length > 30) {
        history.pop();
    }
    
    localStorage.setItem('tarotHistory', JSON.stringify(history));
    loadHistory();
}

function getHistory() {
    const saved = localStorage.getItem('tarotHistory');
    return saved ? JSON.parse(saved) : [];
}

function loadHistory() {
    const history = getHistory();
    
    if (history.length === 0) {
        historyList.innerHTML = '<p style="text-align: center; color: #b8b8b8;">История пуста</p>';
        return;
    }
    
    historyList.innerHTML = history.map(record => {
        const card = tarotCards.find(c => c.id === record.cardId);
        const date = new Date(record.date).toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
        
        return `
            <div class="history-item">
                <div class="card-icon">${card.icon}</div>
                <div class="info">
                    <div class="date">${date}</div>
                    <div class="name">${card.name}</div>
                </div>
            </div>
        `;
    }).join('');
}

function clearHistory() {
    if (confirm('Вы уверены, что хотите очистить историю?')) {
        localStorage.removeItem('tarotHistory');
        loadHistory();
        showToast('История очищена');
    }
}

// === Поделиться ===

function shareReading() {
    const card = state.currentCard;
    if (!card) return;
    
    const text = `🔮 Моё предсказание на сегодня:\n\n` +
                 `${card.icon} ${card.name}\n\n` +
                 `${card.advice}\n\n` +
                 `#таро #предсказание #картадня`;
    
    // Попытка поделиться через VK
    vkBridge.send('VKWebAppShare', { link: window.location.href })
        .then(() => showToast('Поделено!'))
        .catch(() => {
            // Фоллбэк: копирование в буфер
            navigator.clipboard.writeText(text)
                .then(() => showToast('Текст скопирован в буфер!'))
                .catch(() => showToast('Не удалось поделиться'));
        });
}

// === Уведомления ===

function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// === Обработчики событий ===

btnDraw.addEventListener('click', drawCard);

btnHistory.addEventListener('click', () => {
    loadHistory();
    showScreen('history');
});

btnAbout.addEventListener('click', () => showScreen('about'));

btnBackHome.addEventListener('click', () => showScreen('home'));

btnBackHistory.addEventListener('click', () => showScreen('home'));

btnBackAbout.addEventListener('click', () => showScreen('home'));

btnShare.addEventListener('click', shareReading);

btnSave.addEventListener('click', () => {
    showToast('Предсказание сохранено в историю!');
});

btnClearHistory.addEventListener('click', clearHistory);

// === Запуск ===

init();