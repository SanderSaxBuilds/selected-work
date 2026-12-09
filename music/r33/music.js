(() => {
    const board = document.getElementById('board');
    if (board) {
        const requested = new URLSearchParams(location.search).get('w');
        const single = /^[1-5]$/.test(requested || '');
        const studies = single ? [requested] : [1, 2, 3, 4, 5];
        document.body.classList.toggle('single-view', single);
        for (const number of studies) {
            board.append(document.getElementById('study-' + number).content.cloneNode(true));
        }
        if (single) {
            const name = board.querySelector('.way-bar h2');
            const title = document.createElement('h1');
            title.append(...name.childNodes);
            name.replaceWith(title);
        }
        const menu = document.querySelector('.board-menu details');
        menu.addEventListener('click', event => {
            if (event.target.closest('a')) menu.open = false;
        });
        if (/^#way-[1-5]$/.test(location.hash)) {
            requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
        }
    }

    // Measure once in the real subset font. Every composition specifies its
    // wordmark width independently, including when opened from a file URL.
    document.fonts.load('800 100px Syne', 'SanderSax').then(() => {
        const context = document.createElement('canvas').getContext('2d');
        if (!context) return;
        context.font = '800 100px Syne';
        const width = context.measureText('SanderSax').width;
        if (width) document.documentElement.style.setProperty('--name-ratio', 100 / width);
    });

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const handlers = new Map();
    const entrances = new IntersectionObserver(entries => {
        for (const entry of entries) {
            const scene = handlers.get(entry.target);
            if (entry.isIntersecting && !document.hidden) scene.enter();
            else scene.cancel();
        }
    }, {threshold: .35});

    const names = ['Through the Time','Breadcrumbs','On Sound','Fantasy','My Dose','Panned Out'];
    for (const way of document.querySelectorAll('.way')) {
        const stage = way.querySelector('.stage');
        const cue = stage.querySelector('.operate');
        const caption = stage.querySelector('.source');
        const sleeves = [...stage.querySelectorAll('.sleeve')];
        let front = 0;
        let lastCut = -Infinity;
        let played = false;
        let timer = 0;
        function cancel() {
            clearTimeout(timer);
            timer = 0;
        }
        function setCue(className, active, inactiveText, activeText) {
            way.classList.toggle(className, active);
            cue.textContent = active ? activeText : inactiveText;
        }
        function lights(dim) {
            setCue('cued', dim, 'Lower house lights', 'Raise house lights');
        }
        function sun(aligned) {
            setCue('registered', aligned, 'Align the suns', 'Separate the suns');
        }
        function bend(close) {
            setCue('rounded', close, 'Take the bend', 'Back to the car');
        }
        function deal() {
            front = (front + 1) % sleeves.length;
            way.classList.add('fanned');
            sleeves.forEach((sleeve, i) => {
                sleeve.style.setProperty('--slot', (i-front+sleeves.length)%sleeves.length);
            });
            caption.textContent = names[front];
        }
        const id = Number(way.dataset.way);
        const interact = [
            () => lights(!way.classList.contains('cued')),
            deal,
            () => sun(!way.classList.contains('registered')),
            () => bend(!way.classList.contains('rounded')),
            () => {
                if (performance.now() - lastCut < 420) return;
                lastCut = performance.now();
                const swapped = way.classList.toggle('swapped');
                caption.textContent = swapped ? 'FULL EXTENSION / FACE' : 'FACE / FULL EXTENSION';
            }
        ][id-1];
        const opening = [
            () => lights(true),
            () => way.classList.add('fanned'),
            () => sun(true),
            () => bend(true),
            null
        ][id-1];
        function enter() {
            if (played || timer || !opening) return;
            if (motion.matches) {
                if (id === 2) way.classList.add('fanned');
                return;
            }
            timer = setTimeout(() => {
                timer = 0;
                played = true;
                opening();
                entrances.unobserve(stage);
            }, id === 2 ? 380 : 2100);
        }
        cue.addEventListener('click', () => {
            cancel();
            played = true;
            entrances.unobserve(stage);
            interact();
        });
        if (id === 1) lights(false);
        if (id === 2 || id === 5) caption.setAttribute('aria-live', 'polite');
        way.classList.add('interactive');
        handlers.set(stage, {enter, cancel});
        entrances.observe(stage);
    }
    function syncVisibility() {
        for (const [stage, scene] of handlers) {
            scene.cancel();
            const rect = stage.getBoundingClientRect();
            if (!document.hidden && rect.bottom > 0 && rect.top < innerHeight) scene.enter();
        }
    }
    document.addEventListener('visibilitychange', syncVisibility);
    motion.addEventListener('change', syncVisibility);
})();
