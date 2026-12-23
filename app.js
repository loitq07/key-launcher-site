// Check if config loaded successfully
if (typeof KEY_LAUNCHER_CONTENT === 'undefined') {
    console.error("Configuration file config.js failed to load!");
} else {
    renderContent();
}

function renderArticleLogo(article) {
    if (!article.logo) {
        return `
            <span class="text-[9px] font-bold font-mono tracking-wide text-brand-500 dark:text-brand-400 uppercase bg-brand-500/10 px-1.5 py-0.5 rounded">
                ${article.source}
            </span>
        `;
    }
    if (article.logo.includes('logo_android_authority')) {
        return `
            <img src="assets/logo_android_authority_light.svg" alt="${article.source}" class="h-3.5 object-contain opacity-75 dark:hidden">
            <img src="assets/logo_android_authority_dark.svg" alt="${article.source}" class="h-3.5 object-contain opacity-90 hidden dark:block">
        `;
    }
    // MakeUseOf keeps its brand red, so it can't go through the dark:invert path below.
    // Its lockup stacks "MAKE / USE / OF." over three lines, so h-3.5 would render each
    // line ~4px tall and illegible — h-5 matches the optical weight of the other wordmarks.
    if (article.logo.includes('logo_MakeUseOf')) {
        return `
            <img src="assets/logo_MakeUseOf.svg" alt="${article.source}" class="h-5 object-contain opacity-75 dark:hidden">
            <img src="assets/logo_MakeUseOf_dark.svg" alt="${article.source}" class="h-5 object-contain opacity-90 hidden dark:block">
        `;
    }
    // Android Police's lockup stacks "Android / Police" beside a red mark,
    // so it needs light/dark pairs (dark:invert would turn the red cyan)
    // and h-5 for the stacked wordmark to stay legible, like MakeUseOf.
    if (article.logo.includes('logo_android_police')) {
        return `
            <img src="assets/logo_android_police.png" alt="${article.source}" class="h-5 object-contain opacity-90 dark:hidden">
            <img src="assets/logo_android_police_dark.png" alt="${article.source}" class="h-5 object-contain opacity-90 hidden dark:block">
        `;
    }
    // SlashGear's official wordmark is white-on-dark; the light file is the
    // same artwork in near-black for light cards.
    if (article.logo.includes('logo_slashgear')) {
        return `
            <img src="assets/logo_slashgear.svg" alt="${article.source}" class="h-3.5 object-contain opacity-75 dark:hidden">
            <img src="assets/logo_slashgear_dark.svg" alt="${article.source}" class="h-3.5 object-contain opacity-90 hidden dark:block">
        `;
    }
    // MrKjee's logo is a circular colour badge; it reads on both card
    // backgrounds as-is and needs more height than a wordmark.
    if (article.logo.includes('logo_mrkjee')) {
        return `
            <img src="assets/logo_mrkjee.png" alt="${article.source}" class="h-8 w-8 rounded-full object-contain">
        `;
    }
    return `
        <img src="${article.logo}" alt="${article.source}" class="h-3.5 object-contain opacity-75 dark:invert dark:opacity-90">
    `;
}

function renderContent() {
    const data = KEY_LAUNCHER_CONTENT;
    const ui = data.ui || {
        ratingOn: 'on Google Play',
        previousScreenshot: 'Previous screenshot',
        nextScreenshot: 'Next screenshot',
        toggleTheme: 'Toggle theme',
        changeLanguage: 'Change language'
    };

    // Site navigation is rendered by the shared navigation.js.

    // Hero
    document.getElementById('hero-badge').innerText = data.hero.badgeText;
    document.getElementById('hero-title-1').innerText = data.hero.titleLine1;
    document.getElementById('hero-title-2').innerText = data.hero.titleLine2;
    document.getElementById('hero-desc').innerText = data.hero.description;
    document.getElementById('hero-demo-text').innerText = data.hero.demoText;
    
    const heroPlayLink = document.getElementById('hero-playstore-link');
    heroPlayLink.href = data.hero.playStoreBtnUrl;
    document.getElementById('hero-playstore-badge-img').src = data.hero.playStoreBadge;

    const heroApkLink = document.getElementById('hero-apk-download-link');
    if (heroApkLink && data.hero.apkDownloadUrl) {
        heroApkLink.href = data.hero.apkDownloadUrl;
    }
    const heroApkSub = document.getElementById('hero-apk-subtext');
    if (heroApkSub && ui.apkSubtext) heroApkSub.innerText = ui.apkSubtext;
    const heroApkTitle = document.getElementById('hero-apk-title');
    if (heroApkTitle && ui.apkTitle) heroApkTitle.innerText = ui.apkTitle;

    const heroTrustAa = document.getElementById('hero-trust-aa');
    if (heroTrustAa && ui.featuredOn) {
        heroTrustAa.innerHTML = `${ui.featuredOn} <strong class="text-zinc-800 dark:text-zinc-200 font-semibold">Android Authority</strong>`;
    }
    const heroTrustAlt = document.getElementById('hero-trust-alt');
    if (heroTrustAlt && ui.listedOn) {
        heroTrustAlt.innerHTML = `${ui.listedOn} <strong class="text-zinc-800 dark:text-zinc-200 font-semibold">AlternativeTo</strong>`;
    }

    const heroPressQuote = document.getElementById('hero-press-quote');
    if (heroPressQuote && data.hero.pressQuote) {
        const source = data.hero.pressQuoteSource || 'Android Authority';
        if (data.hero.pressQuoteUrl) heroPressQuote.href = data.hero.pressQuoteUrl;
        heroPressQuote.innerHTML = `${data.hero.pressQuote} <span class="not-italic font-semibold text-zinc-800 dark:text-zinc-200">— ${source}</span>`;
    }

    // document.getElementById('hero-reddit-btn').href = data.hero.redditBtnUrl;
    // document.getElementById('hero-discord-btn').href = data.hero.discordBtnUrl;
    // document.getElementById('hero-telegram-btn').href = data.hero.telegramBtnUrl;

    // Hero Rating
    const ratingContainer = document.getElementById('hero-rating-badge');
    if (data.hero.rating && ratingContainer) {
        const starsCount = data.hero.rating.stars;
        let starsHtml = '';
        for (let i = 1; i <= 5; i++) {
            if (starsCount >= i) {
                starsHtml += `<i class="ph-fill ph-star text-amber-500 text-sm shrink-0"></i>`;
            } else if (starsCount > i - 1) {
                starsHtml += `<i class="ph-fill ph-star text-amber-500 text-sm shrink-0"></i>`;
            } else {
                starsHtml += `<i class="ph-fill ph-star text-zinc-300 dark:text-zinc-700 text-sm shrink-0"></i>`;
            }
        }
        ratingContainer.innerHTML = `
            <div class="flex items-center text-amber-500 mr-1.5">
                ${starsHtml}
            </div>
            <div class="flex items-center gap-1.5 flex-wrap justify-center">
                <span class="font-semibold text-zinc-900 dark:text-white">${data.hero.rating.stars}/5</span>
                <span class="text-zinc-500 dark:text-zinc-400 font-normal">${ui.ratingOn} (${data.hero.rating.reviewsCount})</span>
            </div>
        `;
        ratingContainer.classList.remove('hidden');
    } else if (ratingContainer) {
        ratingContainer.classList.add('hidden');
    }

    // Hero Screenshot Card Deck Carousel Setup
    const screenshots = data.hero.screenshots || [data.hero.screenshot];
    const carouselContainer = document.getElementById('hero-deck-carousel');
    const dotsContainer = document.getElementById('hero-carousel-dots');
    const prevBtn = document.getElementById('hero-prev-btn');
    const nextBtn = document.getElementById('hero-next-btn');

    if (carouselContainer && screenshots && screenshots.length > 0) {
        // Build a duplicated list to have enough offscreen cards (M >= 10 elements)
        let carouselSlides = [...screenshots];
        while (carouselSlides.length < 10) {
            carouselSlides = [...carouselSlides, ...screenshots];
        }
        const M = carouselSlides.length;
        const N = screenshots.length;
        
        let activeIdx = 0;
        let autoPlayInterval = null;

        // Render cards
        carouselContainer.innerHTML = carouselSlides.map((src, idx) => `
            <div class="carousel-card select-none" data-card-index="${idx}">
                <img src="${src}" alt="Key Launcher Screenshot ${idx % N + 1}" class="w-full h-auto block pointer-events-none select-none">
            </div>
        `).join('');

        const cards = Array.from(carouselContainer.querySelectorAll('.carousel-card'));

        // Render dots
        if (dotsContainer) {
            dotsContainer.innerHTML = screenshots.map((_, idx) => `
                <button class="carousel-dot block w-2 h-2 rounded-full bg-zinc-300 dark:bg-zinc-700 hover:bg-zinc-400 dark:hover:bg-zinc-600 transition-all duration-300 cursor-pointer" aria-label="Go to slide ${idx + 1}" data-dot-index="${idx}"></button>
            `).join('');
        }
        const dots = dotsContainer ? Array.from(dotsContainer.querySelectorAll('.carousel-dot')) : [];

        const lastDiffs = {};

        function updateCarousel() {
            const isMobile = window.innerWidth < 768;
            const xOffset = isMobile ? 20 : 64; // 20 on mobile keeps diff=2 cards within viewport
            const yOffset = isMobile ? 4 : 6;
            const rotateOffset = isMobile ? 2.5 : 3.5;
            const scaleOffset = 0.05;

            cards.forEach((card, idx) => {
                let diff = idx - activeIdx;
                // Circular routing to find shortest path in M-length array
                while (diff < -M / 2) diff += M;
                while (diff > M / 2) diff -= M;

                const absDiff = Math.abs(diff);
                const oldDiff = lastDiffs[idx];
                
                let wrapped = false;
                if (oldDiff !== undefined && Math.abs(diff - oldDiff) > M / 2) {
                    wrapped = true;
                    card.classList.add('no-transition');
                }

                if (diff === 0) {
                    card.className = wrapped ? "carousel-card active-card no-transition" : "carousel-card active-card";
                    card.style.zIndex = "30";
                    card.style.opacity = "1";
                    card.style.pointerEvents = "auto";
                    card.style.transform = "translateX(0px) translateY(-50%) scale(1) rotate(0deg)";
                } else {
                    card.className = wrapped ? "carousel-card no-transition" : "carousel-card";
                    card.style.zIndex = (30 - absDiff * 10).toString();
                    
                    if (absDiff >= 3) {
                        card.style.opacity = "0";
                        card.style.pointerEvents = "none";
                    } else if (absDiff === 2) {
                        card.style.opacity = "0.75";
                        card.style.pointerEvents = "auto";
                    } else {
                        card.style.opacity = "0.9";
                        card.style.pointerEvents = "auto";
                    }
                    
                    // Tight overlapping card fan calculation
                    const tx = diff * xOffset;
                    const ty = absDiff * yOffset;
                    const rot = diff * rotateOffset;
                    const scale = 1 - absDiff * scaleOffset;
                    
                    card.style.transform = `translateX(${tx}px) translateY(calc(-50% + ${ty}px)) scale(${scale}) rotate(${rot}deg)`;
                }

                if (wrapped) {
                    card.offsetHeight; // force reflow
                    setTimeout(() => {
                        card.classList.remove('no-transition');
                    }, 50);
                }

                lastDiffs[idx] = diff;
            });

            // Update dots
            dots.forEach((dot, idx) => {
                if (idx === activeIdx % N) {
                    dot.className = "carousel-dot block w-5 h-2 rounded-full bg-brand-500 transition-all duration-300 cursor-pointer";
                } else {
                    dot.className = "carousel-dot block w-2 h-2 rounded-full bg-zinc-300 dark:bg-zinc-700 hover:bg-zinc-400 dark:hover:bg-zinc-600 transition-all duration-300 cursor-pointer";
                }
            });
        }

        function nextSlide() {
            activeIdx = (activeIdx + 1) % M;
            updateCarousel();
        }

        // Prev slide wraps correctly around M items
        function prevSlide() {
            activeIdx = (activeIdx - 1 + M) % M;
            updateCarousel();
        }

        // Set slide jumps to the duplicate index closest to activeIdx to maintain direction
        function setSlide(targetDotIdx) {
            let minDistance = M;
            let targetCardIdx = activeIdx;
            
            for (let i = 0; i < M; i++) {
                if (i % N === targetDotIdx) {
                    let dist = i - activeIdx;
                    while (dist < -M / 2) dist += M;
                    while (dist > M / 2) dist -= M;
                    if (Math.abs(dist) < Math.abs(minDistance)) {
                        minDistance = dist;
                        targetCardIdx = i;
                    }
                }
            }
            activeIdx = targetCardIdx;
            updateCarousel();
        }

        // Event Listeners for Buttons
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                prevSlide();
                resetAutoPlay();
            });
        }
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                nextSlide();
                resetAutoPlay();
            });
        }

        // Event Listeners for Dot indicators
        dots.forEach((dot, idx) => {
            dot.addEventListener('click', () => {
                setSlide(idx);
                resetAutoPlay();
            });
        });

        // Click directly on side cards
        cards.forEach((card, idx) => {
            card.addEventListener('click', () => {
                if (idx % N !== activeIdx % N) {
                    setSlide(idx % N);
                    resetAutoPlay();
                }
            });
        });

        // Swipe / Drag Gestures
        let startX = 0;
        let startY = 0;
        let currentX = 0;
        let isDragging = false;
        const dragThreshold = 40;

        function handleDragStart(x, y) {
            startX = x;
            startY = y;
            isDragging = true;
            if (autoPlayInterval) clearInterval(autoPlayInterval);
        }

        function handleDragMove(x, y) {
            if (!isDragging) return;
            currentX = x;
        }

        function handleDragEnd() {
            if (!isDragging) return;
            isDragging = false;
            const diffX = currentX - startX;
            if (Math.abs(diffX) > dragThreshold && currentX !== 0) {
                if (diffX > 0) {
                    prevSlide();
                } else {
                    nextSlide();
                }
            }
            currentX = 0;
            resetAutoPlay();
        }

        // Touch Events
        carouselContainer.addEventListener('touchstart', (e) => {
            const touch = e.touches[0];
            handleDragStart(touch.clientX, touch.clientY);
        }, { passive: true });

        carouselContainer.addEventListener('touchmove', (e) => {
            const touch = e.touches[0];
            handleDragMove(touch.clientX, touch.clientY);
        }, { passive: true });

        carouselContainer.addEventListener('touchend', () => {
            handleDragEnd();
        });

        // Mouse Events (for desktop drag support)
        carouselContainer.addEventListener('mousedown', (e) => {
            handleDragStart(e.clientX, e.clientY);
            e.preventDefault(); // Prevents dragging images ghosting
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            handleDragMove(e.clientX, e.clientY);
        });

        window.addEventListener('mouseup', () => {
            if (isDragging) {
                handleDragEnd();
            }
        });

        // Infinite Auto Play
        function resetAutoPlay() {
            if (autoPlayInterval) clearInterval(autoPlayInterval);
            autoPlayInterval = setInterval(nextSlide, 4500);
        }

        // Pause on hover
        carouselContainer.addEventListener('mouseenter', () => {
            if (autoPlayInterval) clearInterval(autoPlayInterval);
        });
        carouselContainer.addEventListener('mouseleave', () => {
            resetAutoPlay();
        });

        // Initialize
        updateCarousel();
        resetAutoPlay();

        // Recalculate offsets on window resize
        let resizeTimeout;
        window.addEventListener('resize', () => {
            resizeTimeout = setTimeout(updateCarousel, 150);
        });
    }

    // Value props tags
    const propsContainer = document.getElementById('hero-value-props');
    propsContainer.innerHTML = data.hero.valueProps.map(prop => `
        <span class="flex items-center gap-1.5">
            <i class="ph-bold ph-check text-brand-500 dark:text-brand-400 text-xs shrink-0"></i>
            ${prop}
        </span>
    `).join('');

    // Media (Press & Video Showcase)
    const mediaBadge = document.getElementById('media-badge');
    if (mediaBadge && data.media.badgeText) {
        mediaBadge.innerText = data.media.badgeText;
    }
    document.getElementById('media-title').innerText = data.media.title;
    document.getElementById('media-subtitle').innerText = data.media.subtitle;
    document.getElementById('media-video-frame').src = data.media.video.embedUrl;
    const mediaVideoTitle = document.getElementById('media-video-title');
    if (mediaVideoTitle) {
        const youtubeSvg = `<i class="ph-fill ph-youtube text-red-600 text-base inline-block align-middle mr-1.5 shrink-0"></i>`;
        mediaVideoTitle.innerHTML = `${youtubeSvg}${data.media.video.title}`;
        mediaVideoTitle.href = data.media.video.url;
    }
    
    const VISIBLE_PRESS_COUNT = 3;
    const articlesContainer = document.getElementById('media-articles-list');
    articlesContainer.innerHTML = data.media.articles.map((article, idx) => {
        const isExtra = idx >= VISIBLE_PRESS_COUNT;
        return `
        <a href="${article.url}" target="_blank" rel="noopener noreferrer" class="group h-full flex-col border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/20 hover:border-zinc-300 hover:dark:border-zinc-700 p-4 rounded-xl transition-all shadow-sm ${isExtra ? 'media-extra-card hidden' : 'flex'}">
            <div class="flex items-center justify-between mb-1.5">
                ${renderArticleLogo(article)}
                <i class="ph-bold ph-arrow-up-right text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white text-sm transition-colors" aria-hidden="true"></i>
            </div>
            <h4 class="font-display font-bold text-base leading-snug text-zinc-900 dark:text-white group-hover:text-brand-500 dark:group-hover:text-brand-400 transition-colors mt-2">
                ${article.title}
            </h4>
            <p class="text-zinc-600 dark:text-zinc-400 text-sm leading-6 italic mt-3">
                "${article.quote}"
                ${data.translationNote ? `<span class="ml-1.5 not-italic whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">${data.translationNote}</span>` : ''}
            </p>
        </a>
    `;
    }).join('');

    const mediaToggleBtn = document.getElementById('media-toggle-btn');
    const mediaToggleText = document.getElementById('media-toggle-text');
    const mediaToggleIcon = document.getElementById('media-toggle-icon');
    if (mediaToggleBtn && data.media.articles.length > VISIBLE_PRESS_COUNT) {
        const showMoreLabel = (ui.showAllArticles || 'Show all {count} articles').replace('{count}', data.media.articles.length);
        const showLessLabel = ui.showLess || 'Show less';
        let mediaExpanded = false;
        mediaToggleBtn.classList.remove('hidden');
        mediaToggleBtn.classList.add('inline-flex');
        if (mediaToggleText) mediaToggleText.innerText = showMoreLabel;
        mediaToggleBtn.addEventListener('click', () => {
            mediaExpanded = !mediaExpanded;
            articlesContainer.querySelectorAll('.media-extra-card').forEach(card => {
                card.classList.toggle('hidden', !mediaExpanded);
                card.classList.toggle('flex', mediaExpanded);
            });
            mediaToggleBtn.setAttribute('aria-expanded', String(mediaExpanded));
            if (mediaToggleText) mediaToggleText.innerText = mediaExpanded ? showLessLabel : showMoreLabel;
            if (mediaToggleIcon) mediaToggleIcon.style.transform = mediaExpanded ? 'rotate(180deg)' : 'rotate(0deg)';
        });
    }

    // ── Features Section ──────────────────────────────────────────────
    function buildFeatureCard(item, mobile = false) {
        const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
        return `
        <article class="feature-card ${mobile ? 'feature-card-mobile' : ''} snap-start shrink-0 rounded-3xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col" data-feature="${item.id}">
            <div class="feature-card-visual bg-black w-full shrink-0 overflow-hidden">
                <img src="${item.image}" alt="${escape(item.imageAlt)}" loading="lazy" decoding="async" class="w-full h-full object-contain">
            </div>
            <div class="p-5 flex-1">
                <div class="flex flex-wrap items-center gap-2 mb-2">
                    <h3 class="font-display font-bold text-base text-zinc-900 dark:text-white">${escape(item.title)}</h3>
                    ${item.badge ? `<span class="rounded-full bg-brand-500/15 text-brand-600 dark:text-brand-400 px-2 py-1 text-[10px] font-semibold">${escape(item.badge)}</span>` : ''}
                </div>
                <p class="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">${escape(item.description)}</p>
            </div>
        </article>`;
    }

    // ── Mobile: inject cards, hide desktop section via inline style ──
    document.getElementById('features-title').innerText = data.features.title;
    document.getElementById('features-subtitle').innerText = data.features.subtitle;
    const desktopFeaturesTitle = document.getElementById('features-title-d');
    const desktopFeaturesSubtitle = document.getElementById('features-subtitle-d');
    if (desktopFeaturesTitle) desktopFeaturesTitle.innerText = data.features.title;
    if (desktopFeaturesSubtitle) desktopFeaturesSubtitle.innerText = data.features.subtitle;
    ['features-label', 'features-label-d'].forEach(id => {
        const label = document.getElementById(id);
        if (label) label.innerText = data.ui?.featuresBenefits || 'Features & Benefits';
    });
    const featuresScrollHint = document.getElementById('features-scroll-hint');
    if (featuresScrollHint) featuresScrollHint.innerText = data.ui?.scrollToExplore || 'Scroll to explore';
    const mobileCarousel = document.getElementById('features-carousel');
    if (mobileCarousel) {
        mobileCarousel.innerHTML = data.features.items.map(item => buildFeatureCard(item, true)).join('');
    }

    // ── Mobile paging dots ────────────────────────────────────────────
    const mobileProgressWrap = document.getElementById('features-progress-mobile');
    if (mobileCarousel && mobileProgressWrap) {
        const totalMobileCards = data.features.items.length;

        // Inject dots
        mobileProgressWrap.innerHTML = data.features.items.map((_, i) =>
            `<span class="mob-dot block rounded-full transition-all duration-300 ${
                i === 0 ? 'w-6 h-2 bg-brand-500' : 'w-2 h-2 bg-zinc-300 dark:bg-zinc-700'
            }"></span>`
        ).join('');

        // Update dots on scroll
        mobileCarousel.addEventListener('scroll', () => {
            const cardWidth = mobileCarousel.querySelector('.feature-card')?.offsetWidth || 1;
            const gap = 16; // gap-4
            const activeIndex = Math.min(
                totalMobileCards - 1,
                Math.round(mobileCarousel.scrollLeft / (cardWidth + gap))
            );
            document.querySelectorAll('.mob-dot').forEach((dot, i) => {
                dot.className = `mob-dot block rounded-full transition-all duration-300 ${
                    i === activeIndex
                        ? 'w-6 h-2 bg-brand-500'
                        : 'w-2 h-2 bg-zinc-300 dark:bg-zinc-700'
                }`;
            });
        }, { passive: true });
    }


    // ── Desktop: scroll-driven, only runs on wide viewports ──────────
    const featuresSticky = document.getElementById('features-sticky');
    const featuresTrack  = document.getElementById('features-track');
    const featuresOuter  = document.getElementById('features');
    const featuresMobile = document.getElementById('features-mobile');

    function setupDesktopCarousel() {
        if (window.innerWidth < 1024) {
            // Mobile: hide desktop sticky, ensure outer has no forced height
            featuresSticky.style.display = 'none';
            featuresMobile.style.display = 'block';
            featuresOuter.style.height = '';
            return;
        }

        // Desktop: show sticky, hide mobile
        featuresSticky.style.display = 'block';
        featuresMobile.style.display = 'none';

        // Inject cards into desktop track (after the header panel)
        const existingCards = featuresTrack.querySelectorAll('.feature-card');
        existingCards.forEach(c => c.remove());
        data.features.items.forEach(item => {
            featuresTrack.insertAdjacentHTML('beforeend', buildFeatureCard(item));
        });

        // Progress dots removed from desktop (shown only on mobile)

        // Measure after layout paints
        requestAnimationFrame(() => {
            const trackW      = featuresTrack.scrollWidth;
            const vw          = window.innerWidth;
            // maxTranslate = how far right the track needs to move left
            // We want the last card to be fully visible (right edge at vw - some padding)
            const maxTranslate = Math.max(0, trackW - vw + 128); // 128px right breathing room

            // Outer section height = viewport height + scroll distance
            featuresOuter.style.height = (window.innerHeight + maxTranslate) + 'px';

            // Remove any previous scroll listener by cloning (simple approach)
            const scrollHandler = () => {
                const outerRect = featuresOuter.getBoundingClientRect();
                const scrollable = featuresOuter.offsetHeight - window.innerHeight;
                const progress  = Math.max(0, Math.min(1, -outerRect.top / scrollable));

                featuresTrack.style.transform = `translateX(${-(progress * maxTranslate)}px)`;
            };

            window.addEventListener('scroll', scrollHandler, { passive: true });
            scrollHandler();
        });
    }

    setupDesktopCarousel();

    // Re-run on resize (throttled)
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(setupDesktopCarousel, 200);
    });

    // ── Focus Mode Section ─────────────────────────────────────────────
    if (data.focusMode) {
        const badgeEl = document.getElementById('focus-mode-badge');
        if (badgeEl) badgeEl.innerText = data.focusMode.badgeText;
        
        const titleEl = document.getElementById('focus-mode-title');
        if (titleEl) titleEl.innerHTML = data.focusMode.title;
        
        const descEl = document.getElementById('focus-mode-desc');
        if (descEl) descEl.innerText = data.focusMode.description;
        
        const videoEl = document.getElementById('focus-mode-video');
        if (videoEl) videoEl.src = data.focusMode.image;
        
        const bulletsContainer = document.getElementById('focus-mode-bullets');
        if (bulletsContainer && data.focusMode.bullets) {
            const focusModeIcons = {
                'do_not_disturb_on': `<i class="ph-bold ph-prohibit text-brand-500 dark:text-brand-400 text-2xl shrink-0"></i>`,
                'music_note': `<i class="ph-bold ph-music-notes text-brand-500 dark:text-brand-400 text-2xl shrink-0"></i>`,
                'calendar_today': `<i class="ph-bold ph-calendar text-brand-500 dark:text-brand-400 text-2xl shrink-0"></i>`,
                'hourglass_empty': `<i class="ph-bold ph-hourglass text-brand-500 dark:text-brand-400 text-2xl shrink-0"></i>`,
                'photo_album': `<i class="ph-bold ph-image text-brand-500 dark:text-brand-400 text-2xl shrink-0"></i>`,
                'sports_esports': `<i class="ph-bold ph-game-controller text-brand-500 dark:text-brand-400 text-2xl shrink-0"></i>`
            };
            bulletsContainer.innerHTML = data.focusMode.bullets.map(b => `
                <div class="flex gap-3">
                    ${focusModeIcons[b.icon] || ''}
                    <div>
                        <h4 class="font-display font-bold text-sm text-zinc-900 dark:text-white">${b.title}</h4>
                        <p class="text-zinc-500 dark:text-zinc-400 text-xs mt-1 leading-relaxed">${b.description}</p>
                    </div>
                </div>
            `).join('');
        }
    }

    // Competitor Comparison Section (#compare)
    if (data.compare) {
        const compareBadge = document.getElementById('compare-badge');
        if (compareBadge) compareBadge.innerText = data.compare.badgeText || 'Side-by-Side Comparison';

        const compareTitle = document.getElementById('compare-title');
        if (compareTitle) compareTitle.innerText = data.compare.title || 'Why Switch to Key Launcher?';

        const compareSubtitle = document.getElementById('compare-subtitle');
        if (compareSubtitle) compareSubtitle.innerText = data.compare.subtitle || 'Compare Key Launcher with other popular minimalist Android launchers.';

        const compareHeaderFeature = document.getElementById('compare-header-feature');
        if (compareHeaderFeature) compareHeaderFeature.innerText = data.compare.featureHeader || 'Feature';

        const compareTopBadge = document.getElementById('compare-top-badge');
        if (compareTopBadge) compareTopBadge.innerText = data.compare.topBadge || 'Top';

        const compareMobileLabel = document.getElementById('compare-mobile-label');
        if (compareMobileLabel) compareMobileLabel.innerText = data.compare.mobileLabel || 'So sánh với:';

        const compareMobileHint = document.getElementById('compare-mobile-hint');
        if (compareMobileHint) compareMobileHint.innerText = data.compare.mobileHint || 'Chạm để đổi đối thủ';

        let activeCompetitor = 'niagara';
        const tabButtons = document.querySelectorAll('.compare-tab-btn');

        function updateCompetitorView(competitor) {
            activeCompetitor = competitor;

            // Update tab button active styles
            tabButtons.forEach(btn => {
                const target = btn.getAttribute('data-competitor');
                if (target === activeCompetitor) {
                    btn.className = 'compare-tab-btn py-2 px-1 rounded-lg flex items-center justify-center gap-1.5 text-center font-semibold transition-all duration-200 bg-white dark:bg-zinc-900 text-brand-600 dark:text-brand-400 shadow-sm cursor-pointer';
                } else {
                    btn.className = 'compare-tab-btn py-2 px-1 rounded-lg flex items-center justify-center gap-1.5 text-center font-medium transition-all duration-200 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer';
                }
            });

            // Update Header Th visibility
            const thNiagara = document.querySelector('th.compare-col-niagara');
            const thMinimalist = document.querySelector('th.compare-col-minimalistPhone');
            const thOlauncher = document.querySelector('th.compare-col-olauncher');

            if (thNiagara) thNiagara.className = `compare-col-niagara px-1 sm:px-5 py-2 sm:py-5 text-center ${activeCompetitor === 'niagara' ? 'table-cell' : 'hidden'} md:table-cell w-[28%] md:w-[18%] align-middle`;
            if (thMinimalist) thMinimalist.className = `compare-col-minimalistPhone px-1 sm:px-5 py-2 sm:py-5 text-center ${activeCompetitor === 'minimalistPhone' ? 'table-cell' : 'hidden'} md:table-cell w-[28%] md:w-[18%] align-middle`;
            if (thOlauncher) thOlauncher.className = `compare-col-olauncher px-1 sm:px-5 py-2 sm:py-5 text-center ${activeCompetitor === 'olauncher' ? 'table-cell' : 'hidden'} md:table-cell w-[28%] md:w-[14%] align-middle`;

            renderTableBody();
        }

        function renderTableBody() {
            const compareTableBody = document.getElementById('compare-table-body');
            if (!compareTableBody || !Array.isArray(data.compare.rows)) return;

            compareTableBody.innerHTML = data.compare.rows.map((row, idx) => {
                const isPricingRow = idx === data.compare.rows.length - 1 && row.keyLauncherMain;

                let keyColHtml = '';
                if (isPricingRow) {
                    keyColHtml = `
                        <div class="text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm font-bold">${row.keyLauncherMain}</div>
                        <div class="text-[10px] sm:text-[11px] text-zinc-500 dark:text-zinc-400 font-normal mt-0.5">${row.keyLauncherSub}</div>
                    `;
                } else {
                    keyColHtml = `
                        <span class="inline-flex items-center gap-1 text-xs sm:text-sm">
                            ${row.keyLauncher}
                        </span>
                    `;
                }

                const niagaraVisible = activeCompetitor === 'niagara';
                const minimalistVisible = activeCompetitor === 'minimalistPhone';
                const olauncherVisible = activeCompetitor === 'olauncher';

                const competitorClass = isPricingRow
                    ? 'p-2 sm:p-5 text-center text-zinc-600 dark:text-zinc-400 text-xs sm:text-sm'
                    : 'p-2 sm:p-5 text-center text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm';

                const olauncherClass = competitorClass;

                return `
                    <tr class="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/20 transition-colors">
                        <td class="p-2.5 sm:p-5 font-medium text-zinc-900 dark:text-white border-r border-zinc-200 dark:border-zinc-800 w-[35%] md:w-[28%] align-middle">
                            <div class="font-semibold text-xs sm:text-sm leading-snug">${row.name}</div>
                            <div class="text-[10px] sm:text-[11px] text-zinc-500 dark:text-zinc-400 font-normal leading-normal mt-0.5">${row.desc}</div>
                        </td>
                        <td class="px-1.5 sm:px-5 py-2 sm:py-5 text-center bg-brand-500/5 dark:bg-brand-500/10 border-r border-brand-500/20 w-[37%] md:w-[22%] align-middle ${isPricingRow ? 'font-bold text-zinc-900 dark:text-white' : 'font-semibold text-zinc-800 dark:text-zinc-200'}">
                            ${keyColHtml}
                        </td>
                        <td class="${competitorClass} ${niagaraVisible ? 'table-cell' : 'hidden'} md:table-cell w-[28%] md:w-[18%] align-middle">
                            <span>${row.niagara}</span>
                        </td>
                        <td class="${competitorClass} ${minimalistVisible ? 'table-cell' : 'hidden'} md:table-cell w-[28%] md:w-[18%] align-middle">
                            <span>${row.minimalistPhone}</span>
                        </td>
                        <td class="${olauncherClass} ${olauncherVisible ? 'table-cell' : 'hidden'} md:table-cell w-[28%] md:w-[14%] align-middle">
                            <span>${row.olauncher}</span>
                        </td>
                    </tr>
                `;
            }).join('');
        }

        tabButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const competitor = btn.getAttribute('data-competitor');
                if (competitor) updateCompetitorView(competitor);
            });
        });

        updateCompetitorView('niagara');
    }

    // ---- Regional pricing -------------------------------------------------
    // /api/pricing resolves the caller's country at the edge and returns only
    // that country's prices. Keep neutral placeholders until prices are available.
    const PRICING_ENDPOINT = '/api/pricing';

    // Show public global prices immediately. The regional endpoint replaces them
    // with the visitor's exact Play-region prices when available.
    let regionalPrices = data.pricing.fallback || null;

    function countryName(code) {
        if (!code) return '';
        try {
            const currentLocale = window.KEY_LAUNCHER_I18N?.locale || 'en';
            return new Intl.DisplayNames([currentLocale, 'en'], { type: 'region' }).of(code) || code;
        } catch (e) {
            return code;
        }
    }

    function localeForCountry(code) {
        // Format a country's price the way that country writes it, so the site
        // matches the Play Store listing rather than the visitor's own locale.
        if (!code) return undefined;
        try {
            return new Intl.Locale('und-' + code).maximize().toString();
        } catch (e) {
            return undefined;
        }
    }

    function formatPrice(amount, currency, decimals, code) {
        // Keep the exact number of digits Play charges: whole-unit currencies
        // stay whole and are never inflated with a .00, and currencies priced
        // with cents keep them.
        const options = {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        };
        const locales = [localeForCountry(code), undefined];
        for (const locale of locales) {
            try {
                return new Intl.NumberFormat(locale, Object.assign({ currencyDisplay: 'narrowSymbol' }, options)).format(amount);
            } catch (e) {
                try {
                    return new Intl.NumberFormat(locale, options).format(amount);
                } catch (err) {
                    /* try the next locale */
                }
            }
        }
        return currency + ' ' + amount;
    }

    function priceRowHtml(label, formatted) {
        return `
            <div class="flex items-center justify-between gap-3">
                <span class="text-xs text-zinc-500">${label}</span>
                <span class="text-lg font-bold text-zinc-900 dark:text-white">${formatted}</span>
            </div>
        `;
    }

    function regionalPricingHtml() {
        const copy = (data.pricing.regional) || {};
        const prices = regionalPrices;
        const pending = !prices;
        const code = prices && prices.resolved ? prices.country : null;

        const annual = pending
            ? (data.pricing.seeInAppLabel || 'See in app')
            : formatPrice(prices.annual.amount, prices.currency, prices.annual.decimals, code);
        const lifetime = pending
            ? (data.pricing.seeInAppLabel || 'See in app')
            : formatPrice(prices.lifetime.amount, prices.currency, prices.lifetime.decimals, code);

        const minDiscount = typeof copy.discountMinPct === 'number' ? copy.discountMinPct : 10;
        const discount = !pending && prices.discountPct >= minDiscount && copy.discountNote
            ? copy.discountNote.replace('{pct}', prices.discountPct)
            : '';

        let region = '';
        if (!pending) {
            region = code
                ? `${copy.regionLabel || 'Prices for'} <span class="font-semibold text-zinc-700 dark:text-zinc-300">${countryName(code)}</span> \u00b7 ${prices.currency}`
                : (copy.regionUnknown || 'Prices shown in USD.');
        }

        return `
            <div class="flex flex-col gap-2">
                <div class="border-b border-zinc-100 dark:border-zinc-800/80 pb-2">
                    ${priceRowHtml(copy.annualLabel || '1-Year Subscription', annual)}
                </div>
                <div class="pt-1">
                    ${priceRowHtml(copy.lifetimeLabel || 'Lifetime Purchase', lifetime)}
                </div>
                <div class="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 min-h-[3rem]">
                    ${region ? `<p class="text-[11px] text-zinc-500">${region}</p>` : ''}
                    ${discount ? `<p class="mt-2 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">${discount}</p>` : ''}
                    ${copy.policyNote ? `<p class="mt-1.5 text-[11px] leading-relaxed text-zinc-400 dark:text-zinc-500">${copy.policyNote}</p>` : ''}
                </div>
            </div>
        `;
    }

    function loadRegionalPricing() {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        fetch(PRICING_ENDPOINT, {
            headers: { accept: 'application/json' },
            cache: 'no-store',
            credentials: 'omit',
            signal: controller.signal
        })
            .then(response => (response.ok ? response.json() : null))
            .then(prices => {
                if (!prices || !/^[A-Z]{3}$/.test(prices.currency) ||
                    !Number.isFinite(prices.annual?.amount) || prices.annual.amount <= 0 ||
                    !Number.isFinite(prices.lifetime?.amount) || prices.lifetime.amount <= 0) return;
                regionalPrices = prices;
                const block = document.getElementById('pro-price-block');
                if (block) block.innerHTML = regionalPricingHtml();
                const freePrice = document.getElementById('free-price');
                if (freePrice) freePrice.textContent = formatPrice(0, prices.currency, 0, prices.country);
                document.getElementById('pricing-status').textContent = data.pricing.finalPriceLabel || 'Final prices are shown in the app.';
            })
            .catch(() => {
                /* keep the placeholder; the Play Store shows the real price */
            })
            .finally(() => clearTimeout(timeout));
    }

    const compareSources = document.getElementById('compare-sources');
    if (compareSources) {
        compareSources.querySelector('[data-source-label]').textContent = data.compare.sourcesLabel;
        compareSources.querySelector('[data-source-note]').textContent = data.compare.sourceNote;
    }

    // Pricing Grid
    document.getElementById('pricing-badge').innerText = data.pricing.badgeText;
    document.getElementById('pricing-title').innerHTML = data.pricing.title;
    document.getElementById('pricing-subtitle').innerText = data.pricing.subtitle;
    const comparisonTitle = document.getElementById('comparison-title');
    const comparisonFeatureLabel = document.getElementById('comparison-feature-label');
    const comparisonFreeLabel = document.getElementById('comparison-free-label');
    if (comparisonTitle) comparisonTitle.innerText = data.pricing.comparisonTitle || 'Detailed Feature Comparison';
    if (comparisonFeatureLabel) comparisonFeatureLabel.innerText = data.pricing.comparisonFeatureLabel || 'Feature';
    if (comparisonFreeLabel) comparisonFreeLabel.innerText = data.pricing.comparisonFreeLabel || 'Free';
    const comparisonSubtitle = document.getElementById('comparison-subtitle');
    if (comparisonSubtitle) comparisonSubtitle.innerText = data.pricing.comparisonSubtitle || 'Compare all features side-by-side';
    const pricingStatus = document.getElementById('pricing-status');
    if (pricingStatus) pricingStatus.innerText = data.pricing.pricingStatusLabel || 'See your local PRO prices in the app.';
    const licenseTitle = document.getElementById('pricing-license-title');
    const licenseDesc = document.getElementById('pricing-license-desc');
    const licenseBtnText = document.getElementById('pricing-license-btn-text');
    if (data.pricing.licenseBanner) {
        if (licenseTitle) licenseTitle.innerText = data.pricing.licenseBanner.title;
        if (licenseDesc) licenseDesc.innerText = data.pricing.licenseBanner.description;
        if (licenseBtnText) licenseBtnText.innerText = data.pricing.licenseBanner.buttonText;
    }
    const pricingContainer = document.getElementById('pricing-grid');
    pricingContainer.innerHTML = data.pricing.plans.map(plan => `
        <div class="${plan.isRecommended ? 'border-2 border-zinc-900 dark:border-zinc-100 bg-white dark:bg-zinc-950 shadow-xl md:scale-105 z-10' : 'border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 shadow-sm'} rounded-3xl p-8 flex flex-col justify-between relative transition-transform">
            ${plan.isRecommended ? `
            <div class="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-zinc-900 dark:bg-white text-white dark:text-black text-[10px] font-bold uppercase tracking-widest rounded-full">
                ${data.pricing.recommendedLabel || 'Recommended'}
            </div>` : ''}
            <div>
                <span class="text-xs font-mono ${plan.isRecommended ? 'text-zinc-900 dark:text-white font-semibold' : 'text-zinc-500'} uppercase">${plan.name}</span>
                <div class="mt-4 mb-6"${plan.regionalPricing ? ' id="pro-price-block"' : ''}>
                    ${plan.regionalPricing ? regionalPricingHtml() : plan.priceHtml ? plan.priceHtml : `
                        <div class="flex items-baseline gap-1">
                            <span class="text-3xl sm:text-4xl font-display font-extrabold text-zinc-900 dark:text-white">${plan.price}</span>
                            <span class="text-zinc-500 text-sm font-medium">${plan.pricePeriod}</span>
                        </div>
                    `}
                </div>
                <p class="text-zinc-600 dark:text-zinc-400 text-sm mb-8 leading-relaxed">${plan.description}</p>
                
                <ul class="space-y-4 text-sm text-zinc-700 dark:text-zinc-300">
                    ${plan.features.map(f => `
                        <li class="flex items-start gap-3 ${f.included ? '' : 'text-zinc-400 dark:text-zinc-600 opacity-60'}">
                            <i class="${f.included ? (plan.isRecommended ? 'ph-fill ph-check-circle text-zinc-900 dark:text-white' : 'ph ph-check-circle text-zinc-400 dark:text-zinc-500') : 'ph ph-x-circle text-zinc-300 dark:text-zinc-700'} shrink-0 text-xl leading-none mt-0.5" aria-hidden="true"></i>
                            <span class="font-medium">${f.name}</span>
                        </li>
                    `).join('')}
                </ul>
            </div>
            
            <a href="${plan.buttonUrl}" data-cta="${plan.isRecommended ? 'pricing_pro' : 'pricing_free'}" target="_blank" rel="noopener noreferrer" class="mt-10 w-full py-3.5 rounded-xl text-center font-display text-sm font-bold cursor-pointer active:scale-[0.98] transition-all duration-200 ${plan.isRecommended ? 'bg-zinc-900 dark:bg-white text-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 shadow-md' : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 hover:dark:text-white hover:border-zinc-300'}">
                ${plan.buttonText}
            </a>
        </div>
    `).join('');

    loadRegionalPricing();

    // Detailed Feature Comparison Table Rendering
    const comparisonTableBody = document.getElementById('comparison-table-body');
    
    function renderComparisonTable() {
        if (!data.pricing.comparison || !comparisonTableBody) return;
        
        let html = '';
        
        data.pricing.comparison.categories.forEach(category => {
            // Category row header span across 3 columns
            html += `
                <tr class="bg-zinc-100/50 dark:bg-zinc-900/40 font-display font-bold text-zinc-900 dark:text-white border-b border-zinc-200/60 dark:border-zinc-800/40">
                    <td colspan="3" class="px-4 py-3 text-[10px] sm:text-xs tracking-wider uppercase font-semibold text-zinc-500 dark:text-zinc-400 bg-zinc-50/60 dark:bg-zinc-900/30">${category.nameEn}</td>
                </tr>
            `;
            
            // Feature rows
            category.features.forEach(feat => {
                html += `
                    <tr class="border-b border-zinc-200/80 dark:border-zinc-800/50 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/20 transition-colors">
                        <td class="p-4 align-middle font-semibold text-zinc-900 dark:text-white text-xs sm:text-sm">
                            ${feat.nameEn}
                        </td>
                        <td class="p-4 text-center align-middle font-medium text-zinc-700 dark:text-zinc-300">
                            ${formatCellVal(feat.free)}
                        </td>
                        <td class="p-4 text-center align-middle font-semibold text-zinc-900 dark:text-white">
                            ${formatCellVal(feat.pro, true)}
                        </td>
                    </tr>
                `;
            });
        });
        
        comparisonTableBody.innerHTML = html;
    }

    function formatCellVal(val, isProColumn = false) {
        if (val === '✅') {
            return `
                <i class="ph-fill ph-check-circle text-emerald-500 text-lg sm:text-xl leading-none" aria-label="Included"></i>
            `;
        }
        if (val === '❌') {
            return `
                <i class="ph ph-x-circle text-zinc-300 dark:text-zinc-700 text-lg sm:text-xl leading-none" aria-label="Not included"></i>
            `;
        }
        
        // Styling text limits
        const valStr = String(val);
        const lowerVal = valStr.toLowerCase();
        const isHighlight = lowerVal.includes('unlimited') || lowerVal.includes('full') || lowerVal.includes('all 9');
        
        if (isHighlight) {
            return `
                <span class="inline-flex items-center px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 whitespace-nowrap">
                    ${val}
                </span>
            `;
        }
        
        if (lowerVal.includes('trial') || lowerVal.includes('only') || lowerVal.includes('items') || lowerVal.includes('widgets') || lowerVal.includes('item') || lowerVal.includes('slot')) {
            return `
                <span class="inline-flex items-center px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700/60 max-w-full whitespace-normal text-center">
                    ${val}
                </span>
            `;
        }
        
        return `
            <span class="text-xs sm:text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                ${val}
            </span>
        `;
    }

    // Initial render
    renderComparisonTable();

    // Collapsible Comparison Table Logic
    const collapseWrapper = document.getElementById('comparison-collapse-wrapper');
    const toggleBtn = document.getElementById('comparison-toggle-btn');
    const toggleIcon = document.getElementById('comparison-toggle-icon');
    const fadeOverlay = document.getElementById('comparison-fade-overlay');
    let isExpanded = false;

    if (toggleBtn && collapseWrapper && fadeOverlay) {
        toggleBtn.querySelector('span').innerText = data.pricing.showAllLabel || 'Show All Features';
        toggleBtn.addEventListener('click', () => {
            isExpanded = !isExpanded;
            if (isExpanded) {
                // Expand
                const fullHeight = collapseWrapper.scrollHeight;
                collapseWrapper.style.maxHeight = fullHeight + 'px';
                toggleBtn.querySelector('span').innerText = data.pricing.showLessLabel || 'Show Less';
                toggleIcon.style.transform = 'rotate(180deg)';
                fadeOverlay.style.opacity = '0';
                setTimeout(() => {
                    if (isExpanded) {
                        collapseWrapper.style.maxHeight = 'none';
                    }
                }, 500);
            } else {
                // Collapse
                collapseWrapper.style.maxHeight = collapseWrapper.scrollHeight + 'px';
                collapseWrapper.offsetHeight; // Force reflow
                collapseWrapper.style.maxHeight = '400px';
                toggleBtn.querySelector('span').innerText = data.pricing.showAllLabel || 'Show All Features';
                toggleIcon.style.transform = 'rotate(0deg)';
                fadeOverlay.style.opacity = '1';
                
                // Scroll pricing section back into view if user has scrolled past it
                const pricingSection = document.getElementById('pricing');
                if (pricingSection) {
                    pricingSection.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    }

    // Testimonials
    const VISIBLE_REVIEWS_COUNT = 6;
    document.getElementById('testimonials-badge').innerText = data.testimonials.badgeText;
    document.getElementById('testimonials-title').innerHTML = data.testimonials.title;
    const testimonialsContainer = document.getElementById('testimonials-grid');
    testimonialsContainer.innerHTML = data.testimonials.items.map((item, idx) => {
        const isExtra = idx >= VISIBLE_REVIEWS_COUNT;
        return `
        <div class="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/10 rounded-2xl p-6 flex-col justify-between shadow-sm break-inside-avoid w-full mb-6 ${isExtra ? 'testimonial-extra-card hidden' : 'inline-block'}">
            <p class="text-zinc-600 dark:text-zinc-300 text-xs sm:text-sm leading-relaxed mb-6">"${item.quote}" ${data.translationNote ? `<span class="ml-1 whitespace-nowrap text-[9px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">${data.translationNote}</span>` : ''}</p>
            <div class="flex items-center gap-3">
                ${item.avatar ? (
                    /\.(mp4|webm)$/i.test(item.avatar) ? `
                        <video src="${item.avatar}" autoplay loop muted playsinline class="w-9 h-9 rounded-full object-cover pointer-events-none"></video>
                    ` : `
                        <img src="${item.avatar}" alt="${item.author}" class="w-9 h-9 rounded-full object-cover" loading="lazy">
                    `
                ) : `
                    <div class="w-9 h-9 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center font-display font-bold text-xs text-brand-500 dark:text-brand-400">
                        ${item.initials}
                    </div>
                `}
                <div gap-1>
                    <h4 class="text-xs font-semibold text-zinc-800 dark:text-white">${item.author}</h4>
                    <span class="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">${item.role}</span>
                </div>
            </div>
        </div>
    `;
    }).join('');

    const reviewsToggleBtn = document.getElementById('testimonials-toggle-btn');
    const reviewsToggleText = document.getElementById('testimonials-toggle-text');
    const reviewsToggleIcon = document.getElementById('testimonials-toggle-icon');
    if (reviewsToggleBtn && data.testimonials.items.length > VISIBLE_REVIEWS_COUNT) {
        const showMoreLabel = (ui.showAllReviews || 'Show all {count} reviews').replace('{count}', data.testimonials.items.length);
        const showLessLabel = ui.showLess || 'Show less';
        let reviewsExpanded = false;
        reviewsToggleBtn.classList.remove('hidden');
        reviewsToggleBtn.classList.add('inline-flex');
        if (reviewsToggleText) reviewsToggleText.innerText = showMoreLabel;
        reviewsToggleBtn.addEventListener('click', () => {
            reviewsExpanded = !reviewsExpanded;
            testimonialsContainer.querySelectorAll('.testimonial-extra-card').forEach(card => {
                card.classList.toggle('hidden', !reviewsExpanded);
                card.classList.toggle('inline-block', reviewsExpanded);
            });
            reviewsToggleBtn.setAttribute('aria-expanded', String(reviewsExpanded));
            if (reviewsToggleText) reviewsToggleText.innerText = reviewsExpanded ? showLessLabel : showMoreLabel;
            if (reviewsToggleIcon) reviewsToggleIcon.style.transform = reviewsExpanded ? 'rotate(180deg)' : 'rotate(0deg)';
        });
    }

    // FAQs
    document.getElementById('faq-badge').innerText = data.faq.badgeText;
    document.getElementById('faq-title').innerHTML = data.faq.title;
    document.getElementById('faq-subtitle').innerText = data.faq.subtitle;
    const faqContainer = document.getElementById('faq-accordion');
    
    if (faqContainer && data.faq && data.faq.items) {
        faqContainer.innerHTML = data.faq.items.map((item, idx) => `
            <div class="faq-item border border-zinc-200 dark:border-zinc-800 bg-white/40 dark:bg-zinc-900/10 backdrop-blur-md rounded-2xl overflow-hidden transition-all duration-300 shadow-sm hover:border-zinc-300 hover:dark:border-zinc-700">
                <button class="faq-trigger w-full flex items-center justify-between p-5 text-left font-display font-bold text-sm sm:text-base text-zinc-900 dark:text-white cursor-pointer select-none focus:outline-none" aria-expanded="false" data-index="${idx}">
                    <span>${item.question}</span>
                    <i class="ph-bold ph-caret-down faq-chevron shrink-0 text-zinc-400 dark:text-zinc-500 transition-transform duration-300 text-base ml-4 pointer-events-none" aria-hidden="true"></i>
                </button>
                <div class="faq-content max-h-0 overflow-hidden transition-all duration-300 ease-in-out">
                    <div class="p-5 pt-0 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans border-t border-zinc-100/50 dark:border-zinc-800/30">
                        ${item.answer}
                    </div>
                </div>
            </div>
        `).join('');

        // Accordion interactions logic
        const faqTriggers = faqContainer.querySelectorAll('.faq-trigger');
        faqTriggers.forEach(trigger => {
            trigger.addEventListener('click', () => {
                const item = trigger.closest('.faq-item');
                const content = item.querySelector('.faq-content');
                const icon = trigger.querySelector('.faq-chevron');
                const isOpen = trigger.getAttribute('aria-expanded') === 'true';

                // Close all other items first (accordion style)
                faqTriggers.forEach(otherTrigger => {
                    if (otherTrigger !== trigger) {
                        const otherItem = otherTrigger.closest('.faq-item');
                        const otherContent = otherItem.querySelector('.faq-content');
                        const otherIcon = otherTrigger.querySelector('.faq-chevron');
                        otherTrigger.setAttribute('aria-expanded', 'false');
                        otherContent.style.maxHeight = '0px';
                        if (otherIcon) {
                            otherIcon.style.transform = 'rotate(0deg)';
                        }
                        otherItem.classList.remove('border-zinc-300', 'dark:border-zinc-700', 'bg-white/80', 'dark:bg-zinc-900/30');
                    }
                });

                // Toggle current item
                if (isOpen) {
                    trigger.setAttribute('aria-expanded', 'false');
                    content.style.maxHeight = '0px';
                    if (icon) {
                        icon.style.transform = 'rotate(0deg)';
                    }
                    item.classList.remove('border-zinc-300', 'dark:border-zinc-700', 'bg-white/80', 'dark:bg-zinc-900/30');
                } else {
                    trigger.setAttribute('aria-expanded', 'true');
                    content.style.maxHeight = content.scrollHeight + 'px';
                    if (icon) {
                        icon.style.transform = 'rotate(180deg)';
                    }
                    item.classList.add('border-zinc-300', 'dark:border-zinc-700', 'bg-white/80', 'dark:bg-zinc-900/30');
                }
            });
        });

        // Recalculate heights on resize if active to prevent text clipping
        window.addEventListener('resize', () => {
            const activeContent = faqContainer.querySelector('.faq-trigger[aria-expanded="true"]')?.closest('.faq-item')?.querySelector('.faq-content');
            if (activeContent) {
                activeContent.style.maxHeight = activeContent.scrollHeight + 'px';
            }
        });
    }

    // Download CTA Banner
    document.getElementById('cta-title').innerText = data.downloadCta.title;
    document.getElementById('cta-desc').innerText = data.downloadCta.description;
    
    const ctaBtnLink = document.getElementById('cta-btn-link');
    ctaBtnLink.href = data.downloadCta.buttonUrl;
    document.getElementById('cta-badge-img').src = data.downloadCta.playStoreBadge;

    const ctaApkLink = document.getElementById('cta-apk-download-link');
    if (ctaApkLink && data.downloadCta.apkDownloadUrl) {
        ctaApkLink.href = data.downloadCta.apkDownloadUrl;
    }
    const ctaApkSub = document.getElementById('cta-apk-subtext');
    if (ctaApkSub && ui.apkSubtext) ctaApkSub.innerText = ui.apkSubtext;
    const ctaApkTitle = document.getElementById('cta-apk-title');
    if (ctaApkTitle && ui.apkTitle) ctaApkTitle.innerText = ui.apkTitle;

    // Footer
    document.getElementById('footer-brand').innerText = data.footer.brandText;
    const footerCreator = document.getElementById('footer-creator');
    if (footerCreator) {
        footerCreator.innerText = data.footer.creatorText;
        footerCreator.href = 'https://lousifytech.com';
    }
    const footerCopyright = document.getElementById('footer-copyright');
    if (footerCopyright) {
        const escapedCopyright = String(data.footer.copyright).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
        footerCopyright.innerHTML = escapedCopyright.replace(
            /Lousify Tech/g,
            '<a href="https://lousifytech.com" target="_blank" rel="noopener noreferrer" class="hover:text-zinc-700 dark:hover:text-zinc-300 underline decoration-zinc-300 dark:decoration-zinc-700 underline-offset-2 transition-colors">Lousify Tech</a>'
        );
    }

    const footerHelp = document.getElementById('footer-help-link');
    if (footerHelp) {
        footerHelp.innerText = data.footer.helpText || "Help";
        footerHelp.href = data.footer.helpUrl || "https://www.keylauncher.app/help";
    }

    const footerTerms = document.getElementById('footer-terms-link');
    footerTerms.innerText = data.footer.termsText;
    footerTerms.href = data.footer.termsUrl;

    const footerPrivacy = document.getElementById('footer-privacy-link');
    footerPrivacy.innerText = data.footer.privacyText;
    footerPrivacy.href = data.footer.privacyUrl;

    const emailLink = document.getElementById('footer-email-link');
    if (emailLink) {
        const email = (data.footer && (data.footer.email || data.footer.emailUrl)) ||
                      (data.navigation && (data.navigation.email || data.navigation.emailUrl)) ||
                      "loi@keylauncher.app";
        const emailUrl = email.startsWith('mailto:') ? email : `mailto:${email}`;
        emailLink.href = emailUrl;
        emailLink.title = `Email: ${email.replace(/^mailto:/, '')}`;
    }

    const redditUrl = (data.navigation && data.navigation.redditUrl) || (data.footer && data.footer.redditUrl);
    const redditLink = document.getElementById('footer-reddit-link');
    if (redditLink) {
        if (redditUrl) {
            redditLink.href = redditUrl;
            redditLink.classList.remove('hidden');
        } else {
            redditLink.classList.add('hidden');
        }
    }
    
    const discordUrl = (data.navigation && data.navigation.discordUrl) || (data.footer && data.footer.discordUrl);
    const discordLink = document.getElementById('footer-discord-link');
    if (discordLink) {
        if (discordUrl) {
            discordLink.href = discordUrl;
            discordLink.classList.remove('hidden');
        } else {
            discordLink.classList.add('hidden');
        }
    }

    const telegramUrl = (data.navigation && data.navigation.telegramUrl) || (data.footer && data.footer.telegramUrl);
    const telegramLink = document.getElementById('footer-telegram-link');
    if (telegramLink) {
        if (telegramUrl) {
            telegramLink.href = telegramUrl;
            telegramLink.classList.remove('hidden');
        } else {
            telegramLink.classList.add('hidden');
        }
    }

    // Mobile Sticky Download Bar
    const stickyBar = document.getElementById('mobile-sticky-cta');
    const stickyBtn = document.getElementById('mobile-sticky-btn');
    const stickyBtnText = document.getElementById('mobile-sticky-btn-text');
    const stickySubtext = document.getElementById('mobile-sticky-subtext');
    if (stickyBar && stickyBtn) {
        stickyBtn.href = data.hero.playStoreBtnUrl;
        if (stickyBtnText) stickyBtnText.innerText = data.navigation.downloadText;
        if (stickySubtext && ui.stickySubtext) stickySubtext.innerText = ui.stickySubtext;

        let heroPassed = false;
        let bottomAreaVisible = false;
        const syncStickyBar = () => {
            const show = heroPassed && !bottomAreaVisible;
            stickyBar.classList.toggle('translate-y-0', show);
            stickyBar.classList.toggle('opacity-100', show);
            stickyBar.classList.toggle('pointer-events-auto', show);
            stickyBar.classList.toggle('translate-y-24', !show);
            stickyBar.classList.toggle('opacity-0', !show);
            stickyBar.classList.toggle('pointer-events-none', !show);
        };

        if ('IntersectionObserver' in window) {
            const bottomSection = ctaBtnLink?.closest('section') || ctaBtnLink;
            const footerEl = document.querySelector('footer');
            const visibleBottomTargets = new Set();
            const observer = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.target === heroPlayLink) {
                        heroPassed = !entry.isIntersecting && entry.boundingClientRect.top < 0;
                    } else {
                        if (entry.isIntersecting) visibleBottomTargets.add(entry.target);
                        else visibleBottomTargets.delete(entry.target);
                        bottomAreaVisible = visibleBottomTargets.size > 0;
                    }
                });
                syncStickyBar();
            }, { threshold: 0.05 });
            observer.observe(heroPlayLink);
            if (bottomSection) observer.observe(bottomSection);
            if (footerEl) observer.observe(footerEl);
        }
    }

    window.KEY_LAUNCHER_REFRESH_CTAS?.();
}

// Navigation, theme and locale controls are owned by navigation.js.
document.getElementById('hero-prev-btn')?.setAttribute('aria-label', KEY_LAUNCHER_CONTENT.ui?.previousScreenshot || 'Previous screenshot');
document.getElementById('hero-next-btn')?.setAttribute('aria-label', KEY_LAUNCHER_CONTENT.ui?.nextScreenshot || 'Next screenshot');
