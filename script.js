document.addEventListener('DOMContentLoaded', () => {
    const overlay = document.getElementById('overlay');
    const loadingContainer = document.getElementById('loading-container');
    const startBtn = document.getElementById('start-btn'); // Кнопка на загрузочном экране (если оставим)

    const newGameBtn = document.getElementById('new-game-btn');
    const cutscene = document.getElementById('cutscene');
    const frames = document.querySelectorAll('.frame');
    const skipBtn = document.getElementById('skip-btn');
    
    let cutsceneTimeoutIds = [];

    // 1. Имитация загрузки и переход к МЕНЮ
    setTimeout(() => {
        // Показываем лоадер на пару секунд
        loadingContainer.classList.remove('hidden');
        loadingContainer.classList.add('visible');

        // Через еще 2 секунды автоматически убираем оверлей, показывая меню
        setTimeout(() => {
            overlay.classList.add('fade-out');
        }, 2000);
    }, 500);

    // Функция запуска катсцены
    const startCutscene = () => {
        // Подготавливаем кадры (сбрасываем классы если запускаем повторно)
        frames.forEach(f => {
            f.classList.remove('visible');
            f.classList.remove('instant');
        });

        // Показываем контейнер катсцены
        cutscene.classList.remove('hidden');
        
        // Небольшая задержка для плавности
        setTimeout(() => {
            cutscene.classList.add('active');
            
            let currentTime = 1000;

            // 1. Город пришельцев
            cutsceneTimeoutIds.push(setTimeout(() => {
                frames[0].classList.add('visible');
            }, currentTime));
            currentTime += 5000;

            // 2. База пришельцев + текст
            cutsceneTimeoutIds.push(setTimeout(() => {
                frames[0].classList.remove('visible');
                frames[1].classList.add('visible');
            }, currentTime));
            currentTime += 8000;

            // 3. 10 лет спустя (Резко)
            cutsceneTimeoutIds.push(setTimeout(() => {
                frames[1].classList.remove('visible');
                frames[2].classList.add('instant');
                frames[2].classList.add('visible');
            }, currentTime));
            currentTime += 2000;

            // 4. Земля (Через 0.5 сек после предыдущего кадра, резко)
            cutsceneTimeoutIds.push(setTimeout(() => {
                frames[2].classList.remove('visible');
                frames[3].classList.add('instant');
                frames[3].classList.add('visible');
            }, currentTime + 500)); 
            currentTime += 3000;

            // 5. Сибирь
            cutsceneTimeoutIds.push(setTimeout(() => {
                frames[3].classList.remove('visible');
                frames[4].classList.add('visible');
            }, currentTime));
            currentTime += 5000;

            // 6. Взрыв
            cutsceneTimeoutIds.push(setTimeout(() => {
                frames[4].classList.remove('visible');
                frames[5].classList.add('visible');
            }, currentTime));
            currentTime += 6000;

            // 7. Финальный заголовок
            cutsceneTimeoutIds.push(setTimeout(() => {
                frames[5].classList.remove('visible');
                frames[6].classList.add('visible');
            }, currentTime));
            currentTime += 5000;

            // Конец катсцены
            cutsceneTimeoutIds.push(setTimeout(() => {
                frames[6].classList.remove('visible');
                endCutscene();
            }, currentTime));
        }, 100);
    };

    // Функция завершения катсцены
    const endCutscene = () => {
        cutsceneTimeoutIds.forEach(clearTimeout);
        cutsceneTimeoutIds = [];
        
        cutscene.classList.remove('active');
        
        setTimeout(() => {
            cutscene.classList.add('hidden');
            
            // Переходим к симуляции Земли
            if (window.earthSim) {
                document.getElementById('main-content').classList.add('hidden');
                window.earthSim.start();
            }
        }, 1000);
    };

    // Обработчики событий
    if (newGameBtn) {
        newGameBtn.addEventListener('click', () => {
            startCutscene();
        });
    }

    if (skipBtn) {
        skipBtn.addEventListener('click', endCutscene);
    }

    // Если пользователь все же нажмет Start на оверлее (если он не успел исчезнуть)
    if (startBtn) {
        startBtn.addEventListener('click', () => {
            overlay.classList.add('fade-out');
        });
    }
});
