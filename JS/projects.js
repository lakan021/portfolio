(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // banner video: respect reduced motion; hide if the file is missing so the placeholder shows
    document.querySelectorAll('.pp-banner video, .shot video').forEach(v => {
        if (reduce) v.pause();
        v.querySelector('source')?.addEventListener('error', () => { v.hidden = true; });
    });

    const scroller = document.querySelector('.shots');
    if (!scroller) return;
    const inner = scroller.querySelector('.shots__inner');
    const track = inner.querySelector('.shots__track');

    // two clones -> three identical copies, so we can loop in both directions
    for (let i = 0; i < 2; i++) {
        const c = track.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.querySelectorAll('a, button').forEach(el => el.tabIndex = -1);
        inner.appendChild(c);
    }

    const SPEED = 50;               // px per second — slow-mo drift
    const tracks = inner.querySelectorAll('.shots__track');
    let loopW = 0, pos = 0, last = null, paused = false, visible = true, timer;

    const measure = () => {
        const prev = loopW;
        loopW = tracks[1].offsetLeft - tracks[0].offsetLeft;
        if (!prev) pos = loopW;                       // start on the middle copy
        else pos = (pos / prev) * loopW;
        scroller.scrollLeft = pos;
    };
    const wrap = v => (v >= loopW * 2 ? v - loopW : v < loopW ? v + loopW : v);

    const tick = t => {
        if (last === null) last = t;
        const dt = (t - last) / 1000; last = t;
        if (!paused && visible && !reduce && loopW) {
            pos = wrap(pos + SPEED * dt);
            scroller.scrollLeft = pos;
        }
        requestAnimationFrame(tick);
    };

    const pause = () => { paused = true; clearTimeout(timer); };
    const resume = (ms = 1200) => { clearTimeout(timer); timer = setTimeout(() => { pos = scroller.scrollLeft; paused = false; }, ms); };

    scroller.addEventListener('pointerenter', pause);
    scroller.addEventListener('pointerleave', () => resume(800));
    scroller.addEventListener('touchstart', pause, { passive: true });
    scroller.addEventListener('touchend', () => resume(2500));
    scroller.addEventListener('wheel', () => { pause(); resume(2500); }, { passive: true });
    scroller.addEventListener('focusin', pause);
    scroller.addEventListener('focusout', () => resume(1200));
    scroller.addEventListener('keydown', () => { pause(); resume(2500); });

    // keep the loop seamless while the user scrolls by hand
    scroller.addEventListener('scroll', () => {
        if (!paused || !loopW) return;
        const sl = scroller.scrollLeft;
        if (sl < loopW * 0.5 || sl >= loopW * 2) scroller.scrollLeft = wrap(sl + (sl < loopW * 0.5 ? loopW : 0));
    }, { passive: true });

    // mouse drag-to-scroll (touch uses native scrolling)
    let down = false, startX = 0, startScroll = 0;
    scroller.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse') return;
        down = true; startX = e.clientX; startScroll = scroller.scrollLeft;
        scroller.classList.add('is-dragging'); pause();
    });
    window.addEventListener('pointermove', e => { if (down) scroller.scrollLeft = startScroll - (e.clientX - startX); });
    window.addEventListener('pointerup', () => {
        if (!down) return;
        down = false; scroller.classList.remove('is-dragging'); resume(1500);
    });

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(scroller);
    addEventListener('resize', measure);
    addEventListener('load', measure);
    scroller.tabIndex = 0;
    scroller.setAttribute('role', 'region');
    measure();
    requestAnimationFrame(tick);
})();