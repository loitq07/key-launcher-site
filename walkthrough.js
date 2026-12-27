/* Full walkthrough section. YouTube is contacted only after the visitor presses play or a chapter. */
(() => {
    const data = KEY_LAUNCHER_CONTENT.walkthrough;
    const player = document.getElementById('walkthrough-player');
    const poster = document.getElementById('walkthrough-play');
    const list = document.getElementById('walkthrough-chapters');
    if (!data || !player || !poster || !list) return;

    const text = { badge: data.badgeText, title: data.title, subtitle: data.subtitle, 'play-text': data.playText, jump: data.jumpText };
    Object.entries(text).forEach(([id, value]) => { document.getElementById(`walkthrough-${id}`).textContent = value; });

    function play(start) {
        const url = new URL(`https://www.youtube-nocookie.com/embed/${data.videoId}`);
        url.searchParams.set('autoplay', '1');
        url.searchParams.set('playsinline', '1');
        url.searchParams.set('rel', '0');
        url.searchParams.set('hl', window.KEY_LAUNCHER_I18N?.locale || 'en');
        if (start) url.searchParams.set('start', String(start));
        const frame = document.createElement('iframe');
        frame.src = url.href;
        frame.title = data.title;
        frame.className = 'absolute inset-0 w-full h-full';
        frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
        frame.allowFullscreen = true;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        player.replaceChildren(frame);
        return frame;
    }

    poster.addEventListener('click', event => {
        // Ctrl/Cmd/Shift-click keeps the normal link behaviour.
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        play(0).focus({ preventScroll: true });
    });

    const clock = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    list.replaceChildren(...data.chapters.map(({ start, label }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.cta = 'walkthrough_chapter';
        button.className = 'inline-flex items-center gap-2 px-3.5 min-h-[40px] rounded-full border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:border-brand-500 transition-colors';
        const time = document.createElement('span');
        time.className = 'font-mono font-normal text-zinc-500 dark:text-zinc-400';
        time.textContent = clock(start);
        button.append(time, label);
        button.addEventListener('click', () => {
            play(start);
            player.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        });
        return button;
    }));
})();
