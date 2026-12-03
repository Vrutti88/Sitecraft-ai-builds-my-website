@php
    $theme = $project->theme ?? ['palette' => 'stone', 'font' => 'serif'];
    $paletteKey = $theme['palette'] ?? 'stone';
    $fontKey = $theme['font'] ?? 'serif';

    $palettes = [
        'stone' => [
            'bg' => '#FAF9F6',
            'surface' => '#FFFFFF',
            'subtle' => '#F2EFE9',
            'border' => '#E5E1D8',
            'ink' => '#18181B',
            'muted' => '#66635D',
            'accent' => '#18181B',
            'accentText' => '#FAF9F6',
        ],
        'forest' => [
            'bg' => '#F6F7F4',
            'surface' => '#FFFFFF',
            'subtle' => '#EAEFE7',
            'border' => '#D8E0D4',
            'ink' => '#142019',
            'muted' => '#546359',
            'accent' => '#1F4D36',
            'accentText' => '#F6F7F4',
        ],
        'terracotta' => [
            'bg' => '#FBF8F5',
            'surface' => '#FFFFFF',
            'subtle' => '#F4ECE4',
            'border' => '#E7DBD0',
            'ink' => '#211814',
            'muted' => '#6E5C53',
            'accent' => '#9A482B',
            'accentText' => '#FBF8F5',
        ],
        'slate' => [
            'bg' => '#F8FAFC',
            'surface' => '#FFFFFF',
            'subtle' => '#EEF2F6',
            'border' => '#DCE3EC',
            'ink' => '#0F172A',
            'muted' => '#526074',
            'accent' => '#1E293B',
            'accentText' => '#F8FAFC',
        ],
    ];

    $p = $palettes[$paletteKey] ?? $palettes['stone'];
    $businessName = $project->business_name ?: data_get($project->site_meta, 'business_name', 'Business');
    $hero = $sections->get('hero')?->content ?? [];
    $about = $sections->get('about')?->content ?? [];
    $offerings = $sections->get('offerings')?->content ?? [];
    $gallery = $sections->get('gallery')?->content ?? [];
    $contact = $sections->get('contact')?->content ?? [];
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
            --heading-font: {{ $fontKey === 'serif' ? "'Instrument Serif', Georgia, serif" : "'Inter', system-ui, sans-serif" }};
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
        nav { display: flex; gap: 24px; font-size: 14px; color: var(--muted); }
        nav a { color: inherit; text-decoration: none; transition: color 0.15s; }
        nav a:hover { color: var(--ink); }
        section { padding: 72px 0; border-bottom: 1px solid var(--border); }
        section:last-of-type { border-bottom: none; }
        h1, h2 {
            font-family: var(--heading-font);
            font-weight: {{ $fontKey === 'serif' ? '400' : '600' }};
            letter-spacing: -0.02em;
            line-height: 1.1;
            margin: 0;
        }
        .hero-grid {
            display: grid;
            grid-template-columns: {{ !empty($hero['hero_image_url']) ? '1.15fr 0.85fr' : '1fr' }};
            gap: 48px;
            align-items: center;
        }
        .eyebrow {
            font-size: 12px;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: var(--muted);
            margin-bottom: 14px;
            font-weight: 500;
        }
        .hero-title { font-size: clamp(40px, 5.2vw, 64px); margin-bottom: 18px; }
        .hero-sub { font-size: 17px; color: var(--muted); max-width: 56ch; margin: 0 0 28px; }
        .btn {
            display: inline-block;
            background: var(--accent);
            color: var(--accent-text);
            padding: 12px 22px;
            border-radius: 6px;
            text-decoration: none;
            font-size: 14px;
            font-weight: 500;
        }
        .hero-media {
            border-radius: 10px;
            overflow: hidden;
            border: 1px solid var(--border);
            background: var(--subtle);
            aspect-ratio: 4 / 3;
        }
        .hero-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .section-title { font-size: clamp(28px, 3.5vw, 40px); margin-bottom: 20px; }
        .about-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 40px; align-items: start; }
        .story p { margin: 0 0 16px; color: var(--muted); font-size: 16px; }
        .highlights {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 20px;
            display: grid;
            gap: 14px;
        }
        .highlight-item { border-bottom: 1px solid var(--border); padding-bottom: 12px; }
        .highlight-item:last-child { border-bottom: none; padding-bottom: 0; }
        .highlight-label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.05em; }
        .highlight-val { font-size: 15px; font-weight: 500; margin-top: 2px; }
        .offerings-cats { display: grid; gap: 36px; margin-top: 28px; }
        .cat-title { font-size: 14px; text-transform: uppercase; letter-spacing: 0.07em; color: var(--muted); margin: 0 0 14px; }
        .items-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
        .item-card {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 16px 18px;
        }
        .item-top { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
        .item-name { font-weight: 600; font-size: 15px; }
        .item-price { font-weight: 500; font-size: 14px; color: var(--accent); white-space: nowrap; }
        .item-desc { font-size: 13px; color: var(--muted); margin-top: 6px; }
        .gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; margin-top: 24px; }
        .gallery-card {
            margin: 0;
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 8px;
            overflow: hidden;
        }
        .gallery-card img { width: 100%; aspect-ratio: 4/3; object-fit: cover; display: block; }
        .gallery-card figcaption { padding: 10px 14px; font-size: 13px; color: var(--muted); }
        .contact-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 20px; margin-top: 24px; }
        .contact-box {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 20px;
        }
        .contact-box h3 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); margin: 0 0 8px; }
        .contact-box p, .contact-box li { font-size: 15px; margin: 0; }
        .contact-box ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 4px; }
        .social-list { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; }
        .social-link {
            border: 1px solid var(--border);
            background: var(--bg);
            color: var(--ink);
            text-decoration: none;
            padding: 6px 12px;
            border-radius: 6px;
            font-size: 13px;
        }
        footer {
            border-top: 1px solid var(--border);
            padding: 28px 0;
            font-size: 13px;
            color: var(--muted);
            display: flex;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 12px;
        }
        @media (max-width: 760px) {
            .hero-grid, .about-grid { grid-template-columns: 1fr; }
            nav { display: none; }
            section { padding: 48px 0; }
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
            @endif
            <span>{{ $businessName }}</span>
        </a>
        <nav>
            @if(!empty($about))<a href="#about">About</a>@endif
            @if(!empty($offerings['categories']))<a href="#offerings">{{ $offerings['heading'] ?? 'Offerings' }}</a>@endif
            @if(!empty($gallery['photos']))<a href="#gallery">Gallery</a>@endif
            @if(!empty($contact))<a href="#contact">Contact</a>@endif
        </nav>
    </div>
</header>

<main id="top">
    @if($sections->has('hero'))
        <section>
            <div class="container hero-grid">
                <div>
                    @if(!empty($hero['eyebrow']))
                        <div class="eyebrow">{{ $hero['eyebrow'] }}</div>
                    @endif
                    <h1 class="hero-title">{{ $hero['headline'] ?? $businessName }}</h1>
                    @if(!empty($hero['subheadline']))
                        <p class="hero-sub">{{ $hero['subheadline'] }}</p>
                    @endif
                    @if(!empty($hero['primary_cta_label']))
                        <a class="btn" href="{{ $hero['primary_cta_href'] ?? '#contact' }}">{{ $hero['primary_cta_label'] }}</a>
                    @endif
                </div>
                @if(!empty($hero['hero_image_url']))
                    <div class="hero-media">
                        <img src="{{ $hero['hero_image_url'] }}" alt="{{ $hero['hero_image_alt'] ?? $businessName }}" />
                    </div>
                @endif
            </div>
        </section>
    @endif

    @if($sections->has('about'))
        <section id="about">
            <div class="container">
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
        <section id="offerings">
            <div class="container">
                <h2 class="section-title">{{ $offerings['heading'] ?? 'Offerings' }}</h2>
                @if(!empty($offerings['intro']))
                    <p style="color: var(--muted); max-width: 60ch;">{{ $offerings['intro'] }}</p>
                @endif
                <div class="offerings-cats">
                    @foreach($offerings['categories'] as $cat)
                        <div>
                            @if(!empty($cat['name']))
                                <h3 class="cat-title">{{ $cat['name'] }}</h3>
                            @endif
                            <div class="items-grid">
                                @foreach($cat['items'] ?? [] as $item)
                                    <div class="item-card">
                                        <div class="item-top">
                                            <span class="item-name">{{ $item['name'] ?? '' }}</span>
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
        <section id="gallery">
            <div class="container">
                <h2 class="section-title">{{ $gallery['heading'] ?? 'Gallery' }}</h2>
                @if(!empty($gallery['intro']))
                    <p style="color: var(--muted);">{{ $gallery['intro'] }}</p>
                @endif
                <div class="gallery-grid">
                    @foreach($gallery['photos'] as $photo)
                        <figure class="gallery-card">
                            <img src="{{ $photo['url'] }}" alt="{{ $photo['caption'] ?? $businessName }}" />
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
        <section id="contact">
            <div class="container">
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
                                @if(!empty($contact['phone']))<li>{{ $contact['phone'] }}</li>@endif
                                @if(!empty($contact['email']))<li>{{ $contact['email'] }}</li>@endif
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

<div class="container">
    <footer>
        <span>© {{ date('Y') }} {{ $businessName }}</span>
        <span>Built from verified business facts</span>
    </footer>
</div>
</body>
</html>
