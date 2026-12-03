@php
    $theme = $project->theme ?? ['palette' => 'stone', 'font' => 'serif'];
    $paletteKey = $theme['palette'] ?? 'stone';
    $fontKey = $theme['font'] ?? 'serif';

    $palettes = [
        'stone' => [
            'bg' => '#FAF9F6',
            'surface' => '#FFFFFF',
            'subtle' => '#F3EFE7',
            'border' => '#E6E1D6',
            'ink' => '#18181B',
            'muted' => '#66635D',
            'accent' => '#18181B',
            'accentText' => '#FAF9F6',
            'glow' => 'rgba(24, 24, 27, 0.07)',
        ],
        'forest' => [
            'bg' => '#F6F7F4',
            'surface' => '#FFFFFF',
            'subtle' => '#E9EFE6',
            'border' => '#D6DFD2',
            'ink' => '#142019',
            'muted' => '#536258',
            'accent' => '#1F4D36',
            'accentText' => '#F6F7F4',
            'glow' => 'rgba(31, 77, 54, 0.1)',
        ],
        'terracotta' => [
            'bg' => '#FBF8F5',
            'surface' => '#FFFFFF',
            'subtle' => '#F4EBE2',
            'border' => '#E7DAD0',
            'ink' => '#211814',
            'muted' => '#6E5C53',
            'accent' => '#9A482B',
            'accentText' => '#FBF8F5',
            'glow' => 'rgba(154, 72, 43, 0.1)',
        ],
        'slate' => [
            'bg' => '#F8FAFC',
            'surface' => '#FFFFFF',
            'subtle' => '#EDF2F7',
            'border' => '#DCE3EC',
            'ink' => '#0F172A',
            'muted' => '#526074',
            'accent' => '#1E293B',
            'accentText' => '#F8FAFC',
            'glow' => 'rgba(30, 41, 59, 0.09)',
        ],
    ];

    $p = $palettes[$paletteKey] ?? $palettes['stone'];
    $businessName = $project->business_name ?: data_get($project->site_meta, 'business_name', 'Business');
    $hero = $sections->get('hero')?->content ?? [];
    $about = $sections->get('about')?->content ?? [];
    $offerings = $sections->get('offerings')?->content ?? [];
    $gallery = $sections->get('gallery')?->content ?? [];
    $contact = $sections->get('contact')?->content ?? [];

    $moodConfigs = [
        'warm_craft' => [
            'badge' => 'Artisanal & Hospitality',
            'btnRadius' => '9999px',
            'cardRadius' => '14px',
            'eyebrowStyle' => 'italic',
            'gridBg' => false,
            'duration' => '0.68s',
            'ease' => 'cubic-bezier(0.22, 1, 0.36, 1)',
            'floatPx' => '5px',
        ],
        'editorial_luxe' => [
            'badge' => 'Studio & Boutique',
            'btnRadius' => '2px',
            'cardRadius' => '4px',
            'eyebrowStyle' => 'normal',
            'gridBg' => false,
            'duration' => '0.82s',
            'ease' => 'cubic-bezier(0.16, 1, 0.3, 1)',
            'floatPx' => '3px',
        ],
        'modern_tech' => [
            'badge' => 'Tech & Professional',
            'btnRadius' => '8px',
            'cardRadius' => '12px',
            'eyebrowStyle' => 'normal',
            'gridBg' => true,
            'duration' => '0.5s',
            'ease' => 'cubic-bezier(0.22, 1, 0.36, 1)',
            'floatPx' => '4px',
        ],
        'classic_local' => [
            'badge' => 'Local Business',
            'btnRadius' => '8px',
            'cardRadius' => '12px',
            'eyebrowStyle' => 'normal',
            'gridBg' => false,
            'duration' => '0.58s',
            'ease' => 'cubic-bezier(0.22, 1, 0.36, 1)',
            'floatPx' => '4px',
        ],
    ];

    $moodOverride = $theme['mood'] ?? 'auto';
    if ($moodOverride !== 'auto' && isset($moodConfigs[$moodOverride])) {
        $moodKey = $moodOverride;
    } else {
        $haystack = strtolower(implode(' ', [
            (string) data_get($project->site_meta, 'category', ''),
            (string) ($hero['eyebrow'] ?? ''),
            (string) $businessName,
        ]));
        if (preg_match('/(bakery|bake|cafe|coffee|roaster|restaurant|bistro|kitchen|food|sweet|pastry|tea|dining|pizza|dessert|florist|flower)/', $haystack)) {
            $moodKey = 'warm_craft';
        } elseif (preg_match('/(salon|spa|beauty|boutique|jewelry|jewel|fashion|yoga|wellness|photo|interior|architect|gallery|atelier|bridal)/', $haystack)) {
            $moodKey = 'editorial_luxe';
        } elseif (preg_match('/(tech|software|agency|consult|digital|marketing|clinic|dental|doctor|legal|law|finance|fitness|gym|academy|repair|\bit\b)/', $haystack)) {
            $moodKey = 'modern_tech';
        } else {
            $moodKey = 'classic_local';
        }
    }
    $mood = $moodConfigs[$moodKey];

    $quickFacts = [];
    if (!empty($contact['address'])) {
        $quickFacts[] = ['label' => 'Location', 'value' => $contact['address']];
    }
    if (!empty($contact['phone'])) {
        $quickFacts[] = ['label' => 'Phone', 'value' => $contact['phone']];
    }
    if (!empty($contact['hours'][0])) {
        $quickFacts[] = ['label' => 'Hours', 'value' => $contact['hours'][0]];
    }
    foreach (array_slice($about['highlights'] ?? [], 0, 2) as $hl) {
        if (count($quickFacts) >= 3) break;
        if (!empty($hl['label']) && !empty($hl['value'])) {
            $quickFacts[] = ['label' => $hl['label'], 'value' => $hl['value']];
        }
    }
    $showHeroAside = !empty($hero['hero_image_url']) || count($quickFacts) > 0;

    $marqueeTokens = array_values(array_filter([
        $businessName,
        $project->city,
        ...array_map(fn ($h) => ($h['label'] ?? '') . ': ' . ($h['value'] ?? ''), $about['highlights'] ?? []),
        ...array_slice(collect($offerings['categories'] ?? [])->flatMap(fn ($c) => collect($c['items'] ?? [])->pluck('name'))->all(), 0, 4),
    ]));
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{{ $businessName }}@if($project->city) — {{ $project->city }}@endif</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
    <style>
        :root {
            --bg: {{ $p['bg'] }};
            --surface: {{ $p['surface'] }};
            --subtle: {{ $p['subtle'] }};
            --border: {{ $p['border'] }};
            --ink: {{ $p['ink'] }};
            --muted: {{ $p['muted'] }};
            --accent: {{ $p['accent'] }};
            --accent-text: {{ $p['accentText'] }};
            --glow: {{ $p['glow'] }};
            --btn-radius: {{ $mood['btnRadius'] }};
            --card-radius: {{ $mood['cardRadius'] }};
            --heading-font: {{ $fontKey === 'serif' ? "'Instrument Serif', Georgia, serif" : "'Inter', system-ui, sans-serif" }};
            --reveal-duration: {{ $mood['duration'] }};
            --reveal-ease: {{ $mood['ease'] }};
            --float-px: {{ $mood['floatPx'] }};
        }
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        body {
            margin: 0;
            background: var(--bg);
            color: var(--ink);
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            line-height: 1.6;
            -webkit-font-smoothing: antialiased;
        }
        .container { max-width: 1080px; margin: 0 auto; padding: 0 24px; }
        .preview-bar {
            background: var(--ink);
            color: #fff;
            font-size: 13px;
            padding: 8px 16px;
            text-align: center;
        }
        header {
            border-bottom: 1px solid var(--border);
            background: var(--bg);
            position: sticky;
            top: 0;
            z-index: 20;
            backdrop-filter: blur(8px);
        }
        .nav-inner {
            display: flex;
            align-items: center;
            justify-content: space-between;
            height: 68px;
            gap: 20px;
        }
        .brand {
            display: flex;
            align-items: center;
            gap: 12px;
            text-decoration: none;
            color: var(--ink);
            font-weight: 600;
            font-size: 16px;
            letter-spacing: -0.01em;
        }
        .brand img {
            width: 34px;
            height: 34px;
            object-fit: cover;
            border-radius: 6px;
            border: 1px solid var(--border);
        }
        .brand-mark {
            width: 30px;
            height: 30px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: var(--accent);
            color: var(--accent-text);
            border-radius: var(--btn-radius);
            font-size: 13px;
            font-weight: 600;
        }
        nav { display: flex; align-items: center; gap: 24px; font-size: 13px; font-weight: 500; color: var(--muted); }
        nav a { color: inherit; text-decoration: none; transition: color 0.15s; }
        nav a:hover { color: var(--ink); }
        .nav-pill {
            background: var(--accent);
            color: var(--accent-text);
            padding: 7px 14px;
            border-radius: var(--btn-radius);
        }
        .nav-pill:hover { color: var(--accent-text); opacity: 0.92; }
        section { position: relative; overflow: hidden; padding: 72px 0; border-bottom: 1px solid var(--border); }
        section:last-of-type { border-bottom: none; }
        h1, h2 {
            font-family: var(--heading-font);
            font-weight: {{ $fontKey === 'serif' ? '400' : '600' }};
            letter-spacing: -0.02em;
            line-height: 1.06;
            margin: 0;
        }
        .hero-glow {
            position: absolute;
            top: -90px;
            right: -90px;
            width: 340px;
            height: 340px;
            border-radius: 9999px;
            background: var(--glow);
            filter: blur(60px);
            pointer-events: none;
        }
        .hero-dots {
            position: absolute;
            inset: 0;
            opacity: 0.35;
            background-image: radial-gradient(var(--border) 1px, transparent 1px);
            background-size: 20px 20px;
            pointer-events: none;
        }
        .hero-grid {
            position: relative;
            display: grid;
            grid-template-columns: {{ $showHeroAside ? '1.15fr 0.85fr' : '1fr' }};
            gap: 48px;
            align-items: center;
            {{ $showHeroAside ? '' : 'max-width: 720px; margin: 0 auto; text-align: center;' }}
        }
        .eyebrow {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            font-size: 11px;
            letter-spacing: 0.09em;
            text-transform: uppercase;
            font-style: {{ $mood['eyebrowStyle'] }};
            color: var(--muted);
            background: var(--subtle);
            border: 1px solid var(--border);
            border-radius: var(--btn-radius);
            padding: 5px 12px;
            margin-bottom: 16px;
            font-weight: 500;
        }
        .eyebrow-dot {
            width: 6px;
            height: 6px;
            border-radius: 9999px;
            background: var(--accent);
            animation: pulseDot 2.2s ease-in-out infinite;
        }
        .hero-title { font-size: clamp(40px, 5.2vw, 62px); margin-bottom: 18px; }
        .hero-sub { font-size: 17px; color: var(--muted); max-width: 52ch; margin: {{ $showHeroAside ? '0 0 28px' : '0 auto 28px' }}; }
        .hero-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            align-items: center;
            {{ $showHeroAside ? '' : 'justify-content: center;' }}
        }
        .btn {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            background: var(--accent);
            color: var(--accent-text);
            padding: 12px 22px;
            border-radius: var(--btn-radius);
            text-decoration: none;
            font-size: 14px;
            font-weight: 500;
            transition: transform 0.2s ease, opacity 0.2s ease;
        }
        .btn:hover { transform: translateY(-1px); opacity: 0.94; }
        .btn-ghost {
            display: inline-flex;
            align-items: center;
            background: var(--surface);
            color: var(--ink);
            border: 1px solid var(--border);
            padding: 12px 18px;
            border-radius: var(--btn-radius);
            text-decoration: none;
            font-size: 14px;
            font-weight: 500;
            transition: border-color 0.2s ease;
        }
        .btn-ghost:hover { border-color: var(--ink); }
        .hero-media {
            border-radius: var(--card-radius);
            padding: 6px;
            border: 1px solid var(--border);
            background: var(--surface);
            animation: gentleFloat 6s ease-in-out infinite;
        }
        .hero-media img {
            width: 100%;
            aspect-ratio: 4 / 3;
            object-fit: cover;
            display: block;
            border-radius: calc(var(--card-radius) - 4px);
        }
        .glance-card {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: var(--card-radius);
            padding: 22px;
            animation: gentleFloat 6s ease-in-out infinite;
        }
        .glance-head {
            display: flex;
            justify-content: space-between;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: var(--muted);
            padding-bottom: 12px;
            margin-bottom: 14px;
            border-bottom: 1px solid var(--border);
        }
        .glance-list { display: grid; gap: 14px; }
        .glance-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
        .glance-val { font-size: 14px; font-weight: 500; margin-top: 2px; }
        .marquee-bar {
            overflow: hidden;
            background: var(--accent);
            color: var(--accent-text);
            padding: 10px 0;
        }
        .marquee-track {
            display: flex;
            width: max-content;
            gap: 28px;
            white-space: nowrap;
            font-size: 11px;
            font-weight: 500;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            animation: marqueeScroll 24s linear infinite;
        }
        .marquee-sep { opacity: 0.45; }
        .section-kicker {
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.1em;
            color: var(--muted);
            margin-bottom: 8px;
        }
        .section-title { font-size: clamp(28px, 3.5vw, 42px); margin-bottom: 20px; }
        .about-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 40px; align-items: start; }
        .story p { margin: 0 0 16px; color: var(--muted); font-size: 16px; }
        .highlights { display: grid; gap: 12px; }
        .highlight-item {
            background: var(--surface);
            border: 1px solid var(--border);
            border-left: 3px solid var(--accent);
            border-radius: var(--card-radius);
            padding: 14px 16px;
        }
        .highlight-label { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; }
        .highlight-val { font-size: 15px; font-weight: 600; margin-top: 3px; }
        .offerings-cats { display: grid; gap: 36px; margin-top: 28px; }
        .cat-head {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid var(--border);
            padding-bottom: 8px;
            margin-bottom: 14px;
        }
        .cat-title { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.09em; color: var(--muted); margin: 0; }
        .cat-count { font-size: 11px; color: var(--muted); }
        .items-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; }
        .item-card {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: var(--card-radius);
            padding: 16px 18px;
            transition: transform 0.25s ease, border-color 0.25s ease;
        }
        .item-card:hover { transform: translateY(-3px); border-color: var(--ink); }
        .item-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
        .item-idx { font-size: 11px; color: var(--muted); margin-right: 6px; font-variant-numeric: tabular-nums; }
        .item-name { font-weight: 600; font-size: 15px; }
        .item-price {
            font-weight: 600;
            font-size: 12px;
            color: var(--accent);
            background: var(--subtle);
            padding: 3px 10px;
            border-radius: var(--btn-radius);
            white-space: nowrap;
        }
        .item-desc { font-size: 13px; color: var(--muted); margin-top: 6px; padding-left: 22px; }
        .gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; margin-top: 24px; }
        .gallery-card {
            margin: 0;
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: var(--card-radius);
            overflow: hidden;
        }
        .gallery-media { overflow: hidden; }
        .gallery-card img { width: 100%; aspect-ratio: 4/3; object-fit: cover; display: block; transition: transform 0.5s ease; }
        .gallery-card:hover img { transform: scale(1.04); }
        .gallery-card figcaption { padding: 10px 14px; font-size: 13px; color: var(--muted); }
        .contact-band {
            background: var(--accent);
            color: var(--accent-text);
            border-bottom: none;
        }
        .contact-band .section-kicker { color: var(--accent-text); opacity: 0.7; }
        .contact-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 16px; margin-top: 24px; }
        .contact-box {
            background: rgba(255, 255, 255, 0.08);
            border: 1px solid rgba(255, 255, 255, 0.16);
            border-radius: var(--card-radius);
            padding: 20px;
        }
        .contact-box h3 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.72; margin: 0 0 8px; }
        .contact-box p, .contact-box li { font-size: 15px; margin: 0; }
        .contact-box a.contact-link { color: var(--accent-text); text-decoration: none; border-bottom: 1px solid rgba(255, 255, 255, 0.35); }
        .contact-box ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 4px; }
        .social-list { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; }
        .social-link {
            border: 1px solid rgba(255, 255, 255, 0.28);
            background: rgba(255, 255, 255, 0.1);
            color: var(--accent-text);
            text-decoration: none;
            padding: 6px 14px;
            border-radius: var(--btn-radius);
            font-size: 13px;
            font-weight: 500;
            transition: background 0.2s ease;
        }
        .social-link:hover { background: rgba(255, 255, 255, 0.2); }
        .site-footer-wrap {
            background: var(--accent);
            color: var(--accent-text);
            border-top: 1px solid rgba(255, 255, 255, 0.12);
        }
        footer {
            padding: 24px 0;
            font-size: 13px;
            opacity: 0.78;
            display: flex;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 12px;
        }

        [data-reveal] {
            opacity: 0;
            transform: translateY(16px);
            transition: opacity var(--reveal-duration) var(--reveal-ease), transform var(--reveal-duration) var(--reveal-ease);
        }
        [data-reveal].is-visible {
            opacity: 1;
            transform: translateY(0);
        }
        @keyframes gentleFloat {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(calc(-1 * var(--float-px))); }
        }
        @keyframes pulseDot {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.45; transform: scale(0.85); }
        }
        @keyframes marqueeScroll {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
        }
        @media (prefers-reduced-motion: reduce) {
            [data-reveal] { opacity: 1; transform: none; transition: none; }
            .hero-media, .glance-card, .eyebrow-dot, .marquee-track { animation: none; }
        }
        @media (max-width: 760px) {
            .hero-grid, .about-grid { grid-template-columns: 1fr; }
            nav { display: none; }
            section { padding: 52px 0; }
        }
    </style>
</head>
<body>
@if($isPreview)
    <div class="preview-bar">Draft Preview — Publish in the studio to make this URL public.</div>
@endif

<header>
    <div class="container nav-inner">
        <a href="#top" class="brand">
            @if($logo)
                <img src="{{ $logo->public_url }}" alt="{{ $businessName }} logo" />
            @else
                <span class="brand-mark">{{ strtoupper(mb_substr($businessName, 0, 1)) }}</span>
            @endif
            <span>{{ $businessName }}</span>
        </a>
        <nav>
            @if(!empty($about))<a href="#about">About</a>@endif
            @if(!empty($offerings['categories']))<a href="#offerings">{{ $offerings['heading'] ?? 'Offerings' }}</a>@endif
            @if(!empty($gallery['photos']))<a href="#gallery">Gallery</a>@endif
            @if(!empty($contact))<a href="#contact" class="nav-pill">Visit & Contact</a>@endif
        </nav>
    </div>
</header>

<main id="top">
    @if($sections->has('hero'))
        <section>
            <div class="hero-glow"></div>
            @if($mood['gridBg'])
                <div class="hero-dots"></div>
            @endif
            <div class="container hero-grid">
                <div data-reveal>
                    @if(!empty($hero['eyebrow']))
                        <div class="eyebrow">
                            <span class="eyebrow-dot"></span>
                            <span>{{ $hero['eyebrow'] }}</span>
                        </div>
                    @endif
                    <h1 class="hero-title">{{ $hero['headline'] ?? $businessName }}</h1>
                    @if(!empty($hero['subheadline']))
                        <p class="hero-sub">{{ $hero['subheadline'] }}</p>
                    @endif
                    <div class="hero-actions">
                        @if(!empty($hero['primary_cta_label']))
                            <a class="btn" href="{{ $hero['primary_cta_href'] ?? '#contact' }}">
                                <span>{{ $hero['primary_cta_label'] }}</span>
                                <span aria-hidden="true">→</span>
                            </a>
                        @endif
                        @if(!empty($contact))
                            <a class="btn-ghost" href="#contact">Visit & Hours</a>
                        @endif
                    </div>
                </div>
                @if(!empty($hero['hero_image_url']))
                    <div class="hero-media" data-reveal>
                        <img src="{{ $hero['hero_image_url'] }}" alt="{{ $hero['hero_image_alt'] ?? $businessName }}" />
                    </div>
                @elseif(count($quickFacts) > 0)
                    <div class="glance-card" data-reveal>
                        <div class="glance-head">
                            <span>At a Glance</span>
                            <span>{{ $project->city ?: $mood['badge'] }}</span>
                        </div>
                        <div class="glance-list">
                            @foreach($quickFacts as $qf)
                                <div>
                                    <div class="glance-label">{{ $qf['label'] }}</div>
                                    <div class="glance-val">{{ $qf['value'] }}</div>
                                </div>
                            @endforeach
                        </div>
                    </div>
                @endif
            </div>
        </section>
    @endif

    @if(count($marqueeTokens) >= 2)
        <div class="marquee-bar" aria-hidden="true">
            <div class="marquee-track">
                @foreach(array_merge($marqueeTokens, $marqueeTokens) as $token)
                    <span>{{ $token }}</span>
                    <span class="marquee-sep">✦</span>
                @endforeach
            </div>
        </div>
    @endif

    @if($sections->has('about'))
        <section id="about" data-reveal>
            <div class="container">
                <div class="section-kicker">01 · Story</div>
                <h2 class="section-title">{{ $about['heading'] ?? 'About' }}</h2>
                <div class="about-grid">
                    <div class="story">
                        @foreach($about['story_paragraphs'] ?? [] as $para)
                            <p>{{ $para }}</p>
                        @endforeach
                    </div>
                    @if(!empty($about['highlights']))
                        <div class="highlights">
                            @foreach($about['highlights'] as $hl)
                                <div class="highlight-item">
                                    <div class="highlight-label">{{ $hl['label'] ?? '' }}</div>
                                    <div class="highlight-val">{{ $hl['value'] ?? '' }}</div>
                                </div>
                            @endforeach
                        </div>
                    @endif
                </div>
            </div>
        </section>
    @endif

    @if($sections->has('offerings') && !empty($offerings['categories']))
        <section id="offerings" data-reveal>
            <div class="container">
                <div class="section-kicker">02 · Offerings</div>
                <h2 class="section-title">{{ $offerings['heading'] ?? 'Offerings' }}</h2>
                @if(!empty($offerings['intro']))
                    <p style="color: var(--muted); max-width: 60ch;">{{ $offerings['intro'] }}</p>
                @endif
                <div class="offerings-cats">
                    @foreach($offerings['categories'] as $cat)
                        <div>
                            @if(!empty($cat['name']))
                                <div class="cat-head">
                                    <h3 class="cat-title">{{ $cat['name'] }}</h3>
                                    <span class="cat-count">{{ count($cat['items'] ?? []) }} items</span>
                                </div>
                            @endif
                            <div class="items-grid">
                                @foreach($cat['items'] ?? [] as $ii => $item)
                                    <div class="item-card">
                                        <div class="item-top">
                                            <div>
                                                <span class="item-idx">{{ str_pad((string) ($ii + 1), 2, '0', STR_PAD_LEFT) }}</span>
                                                <span class="item-name">{{ $item['name'] ?? '' }}</span>
                                            </div>
                                            @if(!empty($item['price']))
                                                <span class="item-price">{{ $item['price'] }}</span>
                                            @endif
                                        </div>
                                        @if(!empty($item['description']))
                                            <p class="item-desc">{{ $item['description'] }}</p>
                                        @endif
                                    </div>
                                @endforeach
                            </div>
                        </div>
                    @endforeach
                </div>
            </div>
        </section>
    @endif

    @if($sections->has('gallery') && !empty($gallery['photos']))
        <section id="gallery" data-reveal>
            <div class="container">
                <div class="section-kicker">03 · Gallery</div>
                <h2 class="section-title">{{ $gallery['heading'] ?? 'Gallery' }}</h2>
                @if(!empty($gallery['intro']))
                    <p style="color: var(--muted);">{{ $gallery['intro'] }}</p>
                @endif
                <div class="gallery-grid">
                    @foreach($gallery['photos'] as $photo)
                        <figure class="gallery-card">
                            <div class="gallery-media">
                                <img src="{{ $photo['url'] }}" alt="{{ $photo['caption'] ?? $businessName }}" />
                            </div>
                            @if(!empty($photo['caption']))
                                <figcaption>{{ $photo['caption'] }}</figcaption>
                            @endif
                        </figure>
                    @endforeach
                </div>
            </div>
        </section>
    @endif

    @if($sections->has('contact'))
        <section id="contact" class="contact-band" data-reveal>
            <div class="container">
                <div class="section-kicker">Visit & Connect</div>
                <h2 class="section-title">{{ $contact['heading'] ?? 'Visit & Contact' }}</h2>
                <div class="contact-grid">
                    @if(!empty($contact['address']))
                        <div class="contact-box">
                            <h3>Address</h3>
                            <p>{{ $contact['address'] }}</p>
                        </div>
                    @endif
                    @if(!empty($contact['phone']) || !empty($contact['email']))
                        <div class="contact-box">
                            <h3>Direct Contact</h3>
                            <ul>
                                @if(!empty($contact['phone']))
                                    <li><a class="contact-link" href="tel:{{ preg_replace('/[^+\d]/', '', $contact['phone']) }}">{{ $contact['phone'] }}</a></li>
                                @endif
                                @if(!empty($contact['email']))
                                    <li><a class="contact-link" href="mailto:{{ $contact['email'] }}">{{ $contact['email'] }}</a></li>
                                @endif
                            </ul>
                        </div>
                    @endif
                    @if(!empty($contact['hours']))
                        <div class="contact-box">
                            <h3>Hours</h3>
                            <ul>
                                @foreach($contact['hours'] as $line)
                                    <li>{{ $line }}</li>
                                @endforeach
                            </ul>
                        </div>
                    @endif
                    @if(!empty($contact['social_links']))
                        <div class="contact-box">
                            <h3>Links</h3>
                            <div class="social-list">
                                @foreach($contact['social_links'] as $link)
                                    @if(!empty($link['url']))
                                        <a class="social-link" href="{{ $link['url'] }}" target="_blank" rel="noopener noreferrer">
                                            {{ $link['platform'] ?? 'Link' }}
                                        </a>
                                    @endif
                                @endforeach
                            </div>
                        </div>
                    @endif
                </div>
            </div>
        </section>
    @endif
</main>

<div class="site-footer-wrap">
    <div class="container">
        <footer>
            <span>© {{ date('Y') }} {{ $businessName }}</span>
            <span>Verified business profile</span>
        </footer>
    </div>
</div>

<script>
    (function () {
        var els = document.querySelectorAll('[data-reveal]');
        if (!('IntersectionObserver' in window)) {
            els.forEach(function (el) { el.classList.add('is-visible'); });
            return;
        }
        var obs = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });
        els.forEach(function (el) { obs.observe(el); });
    })();
</script>
</body>
</html>
