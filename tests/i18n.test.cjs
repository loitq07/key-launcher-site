const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const configSource = fs.readFileSync(path.join(root, 'config.js'), 'utf8');
const i18nSource = fs.readFileSync(path.join(root, 'i18n.js'), 'utf8');
const reviewTranslationsSource = fs.existsSync(path.join(root, 'review-translations.js'))
    ? fs.readFileSync(path.join(root, 'review-translations.js'), 'utf8')
    : '';
const mediaTranslationsSource = fs.existsSync(path.join(root, 'media-translations.js'))
    ? fs.readFileSync(path.join(root, 'media-translations.js'), 'utf8')
    : '';

function loadLocale(locale, browserLocale = 'en-US') {
    const context = {
        URLSearchParams,
        window: { location: { search: locale ? `?lang=${locale}` : '' } },
        navigator: { languages: [browserLocale], language: browserLocale },
        localStorage: { getItem: () => null, setItem: () => {} },
        document: {
            documentElement: {},
            title: '',
            querySelector: () => ({ setAttribute: () => {} })
        }
    };
    vm.createContext(context);
    vm.runInContext(`${configSource}; globalThis.KEY_LAUNCHER_CONTENT = KEY_LAUNCHER_CONTENT;`, context);
    if (reviewTranslationsSource) vm.runInContext(reviewTranslationsSource, context);
    if (mediaTranslationsSource) vm.runInContext(mediaTranslationsSource, context);
    vm.runInContext(i18nSource, context);
    return context;
}

test('Liquid Glass is a separate fourteen-day trial in every supported locale', () => {
    for (const locale of ['en', 'vi', 'es', 'pt-BR', 'id', 'fr', 'de']) {
        const content = loadLocale(locale).KEY_LAUNCHER_CONTENT;
        const appearance = content.features.items.find(item => item.id === 'appearance');
        assert.match(appearance.title, /Liquid Glass/, locale);
        assert.match(appearance.description, /14/, locale);
        assert.match(appearance.description, /13/, locale);
        const free = content.pricing.plans[0].features.filter(item => /Liquid Glass/.test(item.name));
        assert.equal(free.length, 1, locale);
        assert.match(free[0].name, /14/, locale);
        const row = content.pricing.comparison.categories.flatMap(category => category.features)
            .find(item => item.nameEn.includes('Liquid Glass'));
        assert.match(row.free, /14/, locale);
        assert.equal(row.pro, '✅', locale);
        const faq = content.faq.items.find(item => /Liquid.Glass/.test(item.question));
        assert.ok(faq, locale);
        assert.match(faq.answer, /14/, locale);
        assert.match(faq.answer, /Pro/, locale);
    }
});

test('every language offered by the selector has a complete core translation', () => {
    const locales = ['en', 'vi', 'es', 'pt-BR', 'id', 'fr', 'de'];
    for (const locale of locales) {
        const context = loadLocale(locale);
        const content = context.KEY_LAUNCHER_CONTENT;
        assert.equal(context.window.KEY_LAUNCHER_I18N.locale, locale);
        assert.ok(content.navigation.features);
        assert.equal(content.features.items.length, 8);
        assert.equal(content.focusMode.bullets.length, 6);
        assert.equal(content.faq.items.length, 12);
        if (locale === 'en') {
            assert.equal(content.translationNote, undefined);
        } else {
            const expectedNotes = { vi: 'Đã dịch', es: 'Traducido', 'pt-BR': 'Traduzido', id: 'Diterjemahkan', fr: 'Traduit', de: 'Übersetzt' };
            assert.equal(content.translationNote, expectedNotes[locale]);
            assert.equal(content.media.articles.length, 6);
            assert.equal(content.testimonials.items.length, 22);
            assert.doesNotMatch(content.media.articles[0].quote, /one of the slickest Android launchers/);
            assert.doesNotMatch(content.testimonials.items[0].quote, /Great experience/);
            assert.ok(content.media.articles.every(item => typeof item.quote === 'string' && item.quote.length > 0));
            assert.ok(content.testimonials.items.every(item => typeof item.quote === 'string' && item.quote.length > 0));
            assert.ok(content.testimonials.items[0].quote.length > 300, `${locale} first review must retain its full detail`);
        }
    }
});

test('walkthrough section is translated and its chapters stay in step', () => {
    const english = loadLocale('en').KEY_LAUNCHER_CONTENT.walkthrough;
    assert.equal(english.chapters.length, 6);
    for (const locale of ['vi', 'es', 'pt-BR', 'id', 'fr', 'de']) {
        const copy = loadLocale(locale).KEY_LAUNCHER_CONTENT.walkthrough;
        for (const key of ['badgeText', 'title', 'subtitle', 'playText', 'jumpText']) {
            assert.ok(copy[key] && copy[key] !== english[key], `${locale} ${key}`);
        }
        assert.equal(copy.videoId, english.videoId);
        assert.ok(copy.chapters.every((chapter, index) => chapter.label && chapter.start === english.chapters[index].start), locale);
    }
});

test('browser locale is used on the first visit and unsupported locales fall back to English', () => {
    assert.equal(loadLocale(null, 'vi-VN').window.KEY_LAUNCHER_I18N.locale, 'vi');
    assert.equal(loadLocale('xx').window.KEY_LAUNCHER_I18N.locale, 'en');
});

test('Vietnamese pricing includes localized plans, comparison table, and regional notes', () => {
    const content = loadLocale('vi').KEY_LAUNCHER_CONTENT;
    assert.equal(content.navigation.compare, 'So sánh');
    assert.equal(content.compare.title, 'Chọn cách dùng phù hợp với bạn');
    assert.equal(content.compare.rows.length, 6);
    assert.equal(content.compare.rows[0].name, 'Mở ứng dụng');
    assert.equal(content.ui.apkTitle, 'Tải file APK');
    assert.equal(content.ui.featuredOn, 'Nổi bật trên');
    assert.equal(content.pricing.plans[0].features[0].name, "Tìm kiếm T9 & QWERTY và vuốt để tìm (Beta)");
    assert.equal(content.pricing.plans[1].features[0].name, "Không giới hạn mục ghim và widget trong Widget Center; tối đa 4 widget trong Stack");
    assert.equal(content.pricing.comparison.categories[0].nameEn, 'Cốt lõi');
    assert.equal(content.pricing.comparison.categories[0].features[1].free, '8 mục');
    assert.equal(content.pricing.showAllLabel, 'Hiển thị tất cả tính năng');
    assert.match(content.pricing.regional.policyNote, /Không bao giờ giảm giá/);
});

test('all supported non-English locales have complete localized competitor comparisons and detailed pricing matrix', () => {
    const expectations = {
        vi: {
            navCompare: 'So sánh',
            compareTitle: 'Chọn cách dùng phù hợp với bạn',
            firstRow: 'Mở ứng dụng',
            mobileLabel: 'So sánh với:',
            allTab: 'Tất cả',
            categoryCore: 'Cốt lõi',
            freeVal: '8 mục',
            apkTitle: 'Tải file APK'
        },
        es: {
            navCompare: 'Comparar',
            compareTitle: 'Elige el enfoque que mejor te encaje',
            firstRow: 'Acceso a apps',
            mobileLabel: 'Comparar con:',
            allTab: 'Todos',
            categoryCore: 'Básico',
            freeVal: '8 elementos',
            apkTitle: 'Descargar archivo APK'
        },
        'pt-BR': {
            navCompare: 'Comparar',
            compareTitle: 'Escolha a abordagem ideal para você',
            firstRow: 'Acesso aos apps',
            mobileLabel: 'Comparar com:',
            allTab: 'Todos',
            categoryCore: 'Principal',
            freeVal: '8 itens',
            apkTitle: 'Baixar arquivo APK'
        },
        id: {
            navCompare: 'Bandingkan',
            compareTitle: 'Pilih cara yang cocok untuk Anda',
            firstRow: 'Akses aplikasi',
            mobileLabel: 'Bandingkan dengan:',
            allTab: 'Semua',
            categoryCore: 'Inti',
            freeVal: '8 item',
            apkTitle: 'Unduh file APK'
        },
        fr: {
            navCompare: 'Comparer',
            compareTitle: 'Choisissez l’approche qui vous convient',
            firstRow: 'Accès aux apps',
            mobileLabel: 'Comparer avec :',
            allTab: 'Tous',
            categoryCore: 'Essentiel',
            freeVal: '8 éléments',
            apkTitle: 'Télécharger le fichier APK'
        },
        de: {
            navCompare: 'Vergleich',
            compareTitle: 'Wähle den passenden Ansatz',
            firstRow: 'App-Zugriff',
            mobileLabel: 'Vergleichen mit:',
            allTab: 'Alle',
            categoryCore: 'Kernfunktionen',
            freeVal: '8 Elemente',
            apkTitle: 'APK-Datei herunterladen'
        }
    };

    for (const [locale, exp] of Object.entries(expectations)) {
        const content = loadLocale(locale).KEY_LAUNCHER_CONTENT;
        assert.equal(content.navigation.compare, exp.navCompare, `${locale} nav compare label mismatch`);
        assert.equal(content.compare.title, exp.compareTitle, `${locale} compare title mismatch`);
        assert.equal(content.compare.rows[0].name, exp.firstRow, `${locale} first row mismatch`);
        assert.equal(content.compare.mobileLabel, exp.mobileLabel, `${locale} mobile label mismatch`);
        assert.equal(content.compare.allTab, exp.allTab, `${locale} all tab mismatch`);
        assert.equal(content.compare.rows.length, 6, `${locale} rows count must be 6`);
        assert.equal(content.pricing.comparison.categories[0].nameEn, exp.categoryCore, `${locale} category Core mismatch`);
        assert.equal(content.pricing.comparison.categories[0].features[1].free, exp.freeVal, `${locale} free value mismatch`);
        assert.equal(content.ui.apkTitle, exp.apkTitle, `${locale} apk title mismatch`);
    }
});

test('localized reviews preserve the full source detail instead of summaries', () => {
    const englishReviews = loadLocale('en').KEY_LAUNCHER_CONTENT.testimonials.items;
    for (const locale of ['vi', 'es', 'pt-BR', 'id', 'fr', 'de']) {
        const localizedReviews = loadLocale(locale).KEY_LAUNCHER_CONTENT.testimonials.items;
        localizedReviews.forEach((item, index) => {
            assert.ok(
                item.quote.length >= englishReviews[index].quote.length * 0.6,
                `${locale} review ${index + 1} appears truncated`
            );
        });
        assert.match(localizedReviews[0].quote, /T9/);
        assert.match(localizedReviews[10].quote, /T9/);
    }
});

test('localized media coverage preserves complete headlines and quotations', () => {
    const englishArticles = loadLocale('en').KEY_LAUNCHER_CONTENT.media.articles;
    for (const locale of ['vi', 'es', 'pt-BR', 'id', 'fr', 'de']) {
        const localizedArticles = loadLocale(locale).KEY_LAUNCHER_CONTENT.media.articles;
        assert.equal(localizedArticles.length, englishArticles.length);
        localizedArticles.forEach((article, index) => {
            assert.notEqual(article.title, englishArticles[index].title);
            assert.ok(article.title.length >= englishArticles[index].title.length * 0.55, `${locale} article ${index + 1} headline appears truncated`);
            assert.ok(article.quote.length >= englishArticles[index].quote.length * 0.6, `${locale} article ${index + 1} quote appears truncated`);
        });
    }
});

test('pricing has concrete global values before regional pricing resolves', () => {
    const pricing = loadLocale('en').KEY_LAUNCHER_CONTENT.pricing;
    assert.equal(pricing.fallback.currency, 'USD');
    assert.equal(pricing.fallback.annual.amount, 9.99);
    assert.equal(pricing.fallback.lifetime.amount, 24.99);
    assert.equal(pricing.fallback.resolved, false);
});

test('desktop and mobile feature headings have localized supporting labels', () => {
    const content = loadLocale('vi').KEY_LAUNCHER_CONTENT;
    assert.equal(content.features.title, 'Thiết kế cho tốc độ. Tối ưu cho tập trung.');
    assert.equal(content.ui.featuresBenefits, 'Tính năng & Lợi ích');
    assert.equal(content.ui.scrollToExplore, 'Cuộn để khám phá');
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    for (const id of ['features-title-d', 'features-subtitle-d', 'features-label-d', 'features-label', 'features-scroll-hint']) {
        assert.match(html, new RegExp(`id="${id}"`));
    }
});

test('body uses Manrope and media coverage remains readable without clamping', () => {
    const tailwind = fs.readFileSync(path.join(root, 'tailwind.config.js'), 'utf8');
    const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
    assert.match(tailwind, /sans: \['Manrope', 'Segoe UI', 'Arial', 'sans-serif'\]/);
    assert.match(app, /text-sm leading-6 italic mt-3/);
    assert.doesNotMatch(app, /text-\[11px\] leading-relaxed italic mt-2 line-clamp-6/);
    for (const page of ['index.html', 'privacy-policy.html', 'tos.html']) {
        const html = fs.readFileSync(path.join(root, page), 'utf8');
        assert.match(html, /family=Manrope:wght@200\.\.800/);
        assert.doesNotMatch(html, /family=DM\+Sans/);
    }
});

test('user reviews use upright text for long-form readability', () => {
    const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
    assert.match(app, /text-xs sm:text-sm leading-relaxed mb-6/);
    assert.doesNotMatch(app, /text-xs sm:text-sm leading-relaxed italic mb-6/);
});


test('feature screenshots follow the selected language and use English when a translated set is unavailable', () => {
    const expectedNames = {
        search: '1_t9.webp', devices: '2_devices.webp', swipe: '3_qwerty.webp',
        appearance: '4_glass.webp', shortcuts: '5_shortcuts.webp', widgets: '6_widgets.webp',
        vaults: '7_vault.webp', focus: '8_focus.webp'
    };
    for (const locale of ['en', 'vi', 'pt-BR', 'id', 'es', 'fr', 'de', 'xx']) {
        const items = loadLocale(locale).KEY_LAUNCHER_CONTENT.features.items;
        const directory = ['vi', 'pt-BR', 'id'].includes(locale) ? locale + '/' : '';
        assert.equal(new Set(items.map(item => item.image)).size, 8);
        for (const item of items) {
            assert.equal(item.image, 'assets/screenshots/' + directory + expectedNames[item.id], locale + ': ' + item.id);
            assert.ok(fs.existsSync(path.join(root, item.image)), item.image);
        }
    }
    assert.equal(loadLocale(null, 'vi-VN').KEY_LAUNCHER_CONTENT.features.items[0].image, 'assets/screenshots/vi/1_t9.webp');
    assert.equal(loadLocale('en', 'vi-VN').KEY_LAUNCHER_CONTENT.features.items[0].image, 'assets/screenshots/1_t9.webp');
});
