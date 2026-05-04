# Generates service-*.html detail pages from shared template (run from repo root optional).
$root = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path (Join-Path $root "index.html"))) {
  $root = "f:\HillWebWorkClients\hairbymypov"
}

$styles = @(
  @{
    file = "service-ponytail-hair-included.html"
    title = 'Ponytail - hair included'
    slug = "ponytail-hair-included"
    img = "services/ponytail.jpg"
    price = '$85.00'
    lead = 'Sleek ponytail install with hair included - a polished finish for everyday wear, events, and photos.'
    features = @("Hair included in the listed price","Secure base with a smooth, finished look","Typically quicker than a full sew-in or quick weave","Easy to dress up or keep minimal for workdays","Add length or prep options when you book if needed")
    care = @("Keep tension gentle around your edges and nape","Use a satin scarf or bonnet at night","Refresh shine with a light serum if your stylist recommends","Plan removal or a new install before tension builds at the hairline")
  },
  @{
    file = "service-quick-weave-mixed-blend.html"
    title = 'Quick weave - mixed blend (hair included)'
    slug = "quick-weave-mixed-blend"
    img = "services/quick-weave.jpg"
    price = '$125.00'
    lead = 'Mixed blend hair (human hair blend) combines real human hair and synthetic fibers for balance of movement and value - hair included.'
    features = @("Blended fiber for a natural-looking finish","Full quick weave install workflow","Great when you want versatility without the 100% human price point","Styling-friendly for curls, straight looks, and daily wear","Combine with booking add-ons for length or prep")
    care = @("Follow heat guidelines your stylist gives for blended hair","Keep scalp clean and dry at the root track","Avoid heavy oils that slip tracks","Sleep with hair wrapped or in a loose bun to reduce friction")
  },
  @{
    file = "service-quick-weave-human.html"
    title = 'Quick weave - hair included (100% human)'
    slug = "quick-weave-human"
    img = "services/quick-weave-human.jpg"
    price = '$350.00'
    lead = '100% human hair is collected directly from the donor without heavy processing - premium movement and longevity when you want the top tier.'
    features = @("100% human hair included in the service","Natural luster and realistic movement","Ideal for heat styling when care instructions allow","Longer-lasting wear with proper maintenance","Select hair length and prep add-ons at booking")
    care = @("Use sulfate-free or stylist-recommended cleansers","Detangle from ends upward before washing","Dry tracks thoroughly to keep the foundation fresh","Store silk press / straight styles with wrap or pin-curl method when advised")
  },
  @{
    file = "service-sew-in-human-included.html"
    title = 'Sew-In - hair included (100% human)'
    slug = "sew-in-human-included"
    img = "services/sew-in-human.jpg"
    price = '$450.00'
    lead = 'Full sew-in service with 100% human hair included - structured foundation and blended wefts for a seamless, long-wear install.'
    features = @("100% human hair bundled into the price","Braid-down foundation tailored to your head shape","Natural-looking parting and density placement","Strong choice for protective styling with versatility","Duration scales with length - see booking estimator")
    care = @("Cleanse scalp between rows as your stylist recommends","Dry braids and wefts completely after washing","Avoid scratching with fingernails - use pad of finger or scalp brush","Schedule tightening or removal before excess tension on edges")
  },
  @{
    file = "service-sew-in.html"
    title = "Sew in"
    slug = "sew-in"
    img = "services/sew-in.jpg"
    price = '$150.00'
    lead = 'Classic sew-in tier when bundle hair is not included - book when you are bringing your own wefts or purchasing hair separately.'
    features = @("Base sewing install priced without bundled hair","Works with your preferred vendor hair when approved","Customizable density and row placement with consult","Pair with professional braid foundation","Add booking options for length, fiber type, or prewash")
    care = @("Confirm fiber care rules for the hair you supply","Keep scalp breathable - do not skip washes when advised","Dry thoroughly after washing to protect braids underneath","Touch base if tracks feel loose or itchy")
  },
  @{
    file = "service-wig-install-braid-down.html"
    title = "Wig install + braid down"
    slug = "wig-install-braid-down"
    img = "services/wig-braid-down.jpg"
    price = '$100.00'
    lead = 'Wig placement with a full braid-down foundation - secure, even tension for clients who want the whole prep handled in-studio.'
    features = @("Full braid pattern included before wig placement","Secure perimeter for glueless or compatible installs","Ideal when you need longevity and clean sections","Works with many lace front and closure units","Blend and style finishing included per consult")
    care = @("Protect edges with satin at night","Lift adhesive-only installs on the timeline your stylist gives","Keep lace dry and clean per product instructions","Come back for removal before braids stress your hairline")
  },
  @{
    file = "service-wig-install-come-braided.html"
    title = 'Wig install - come braided'
    slug = "wig-install-come-braided"
    img = "services/wig-come-braided.jpg"
    price = '$80.00'
    lead = 'Arrive with your hair already braided down - streamlined install when prep is done ahead of time.'
    features = @("Faster appointment with ready-to-install foundation","Budget-friendly when you can braid beforehand or off-site","Perfect for repeat clients who maintain the same pattern","We focus on placement, fit, and blend","Confirm braid pattern with us before appointment if unsure")
    care = @("Keep braids neat and not too tight before your visit","Bring your wig cleaned if adhesive/tape is involved","Avoid heavy oils on braid rows day-of install","Schedule touch-ups if the unit lifts at the hairline")
  },
  @{
    file = "service-wig-install-style.html"
    title = "Wig install + style"
    slug = "wig-install-style"
    img = "services/wig-style.jpg"
    price = '$135.00'
    lead = 'For any finished style beyond a basic middle or side part - curls, waves, crimps, or dressed-up finishing.'
    features = @("Styled finish after placement","Ideal for events, shoots, or everyday glam","Heat styling when fiber allows","Combines install precision with finishing artistry","Tell us your reference photo when you book")
    care = @("Use heat protectant when styling at home (fiber-dependent)","Brush from ends up on wave/curl patterns","Store on a stand or mannequin head when not worn","Refresh curls with light mist or foam as your stylist recommends")
  },
  @{
    file = "service-lash-clusters.html"
    title = "Lash clusters"
    slug = "lash-clusters"
    img = "services/lash-clusters.jpg"
    price = '$35.00'
    lead = 'Cluster lash application for customizable fullness - pair with any hairstyle appointment or book lashes alone.'
    features = @("Cluster placement for adjustable density","Faster than classic single-strand sets for many clients","Great add-on before events or photos","Customizable map (natural, cat-eye, etc.) with consult","Patch test on request if you have adhesive sensitivity")
    care = @("Keep lashes dry for the first window your stylist advises","Avoid oil-based makeup remover on the bond line","Brush gently with a clean spoolie","Sleep on your back the first night when possible to extend wear")
  }
)

function Esc([string]$s) {
  if ($null -eq $s) { return "" }
  return ($s.Replace("&", "&amp;").Replace('"', "&quot;").Replace("<", "&lt;"))
}

foreach ($s in $styles) {
  $featLi = ($s.features | ForEach-Object { "                <li>$_</li>" }) -join "`n"
  $careLi = ($s.care | ForEach-Object { "                <li>$_</li>" }) -join "`n"
  $titleEsc = Esc $s.title
  $path = Join-Path $root $s.file
  $html = @"
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="$titleEsc | Maimouna's African hair braiding, Waterbury, CT." />
    <title>$($s.title) | Maimouna's African hair braiding</title>
    <link rel="icon" href="assets/favicon-32.png" type="image/png" sizes="32x32" />
    <link rel="apple-touch-icon" href="assets/apple-touch-icon.png" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@500;600&family=Outfit:wght@400;600;700&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="css/styles.css" />
  </head>
  <body>
    <header class="site-header">
      <div class="container header-inner">
        <a class="brand-link header-brand" href="index.html">
          <img class="logo-img" src="assets/logo-profile.jpg" width="72" height="72" alt="Maimouna's African hair braiding logo" />
          <span class="brand-text">
            <strong>Maimouna's African hair braiding</strong>
            <span>Waterbury, CT</span>
          </span>
        </a>
        <nav class="nav-main nav-main--full" aria-label="Main">
          <a href="index.html">Home</a>
          <a href="styles-catalog.html">Styles</a>
          <a href="about.html">About</a>
          <a href="gallery.html">Gallery</a>
        </nav>
        <div class="header-actions">
          <a class="btn btn-primary" href="booking.html?style=$($s.slug)">Book Now</a>
          <a class="header-lookup" href="booking-lookup.html">Lookup Booking</a>
        </div>
      </div>
    </header>

    <main class="style-detail-main">
      <div class="container">
        <nav class="style-detail-breadcrumb" aria-label="Breadcrumb">
          <a href="styles-catalog.html">&larr; All services</a>
        </nav>

        <div class="style-detail-layout">
          <div class="style-detail-col style-detail-col--media">
            <div class="style-detail-card">
              <div class="style-detail-carousel" data-carousel>
                <div class="style-detail-carousel__viewport">
                  <div class="style-detail-carousel__track">
                    <figure class="style-detail-carousel__slide">
                      <img src="assets/catalog/$($s.img)" width="640" height="480" alt="$titleEsc - photo 1" loading="eager" />
                    </figure>
                    <figure class="style-detail-carousel__slide">
                      <img src="assets/catalog/$($s.img)" width="640" height="480" alt="$titleEsc - photo 2" loading="lazy" />
                    </figure>
                  </div>
                </div>
                <button type="button" class="style-detail-carousel__btn style-detail-carousel__btn--prev" aria-label="Previous photo">&lsaquo;</button>
                <button type="button" class="style-detail-carousel__btn style-detail-carousel__btn--next" aria-label="Next photo">&rsaquo;</button>
                <div class="style-detail-carousel__dots" role="tablist" aria-label="Photo indicators"></div>
              </div>

              <div class="style-detail-booking-block">
                <p class="style-detail-price">$($s.price)</p>
                <p class="style-detail-price-note">Hair length, hair type, and optional prewash add-ons are selected when you book - your total updates before checkout.</p>
                <p class="style-detail-price-note">A <strong>10% deposit</strong> holds your appointment (see booking page for policy).</p>
                <a class="btn btn-primary style-detail-book-btn" href="booking.html?style=$($s.slug)">Book Now</a>
              </div>
            </div>
          </div>

          <div class="style-detail-col style-detail-col--copy">
            <div class="style-detail-card">
              <h1>$($s.title)</h1>
              <p class="style-detail-lead">$($s.lead)</p>

              <div class="style-detail-panel">
                <h2>
                  <svg class="style-detail-icon" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                  Features
                </h2>
                <ul class="style-detail-checklist">
$featLi
                </ul>
              </div>

              <div class="style-detail-panel">
                <h2>
                  <svg class="style-detail-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
                  </svg>
                  Maintenance tips
                </h2>
                <ul class="style-detail-checklist">
$careLi
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <footer class="site-footer">
      <div class="container">
        <div class="footer-main">
          <div class="footer-brand">
            <a class="footer-brand__link" href="index.html">
              <img
                class="footer-brand__logo"
                src="assets/logo-profile.jpg"
                width="80"
                height="80"
                alt="Maimouna's African hair braiding logo"
                decoding="async"
              />
              <span class="footer-brand__text">
                <span class="footer-brand__name">Maimouna's African hair braiding</span>
                <span class="footer-brand__tagline">African hair braiding &middot; Walk-ins welcome &middot; Open 7 days</span>
                <span class="footer-brand__meta">Waterbury, CT</span>
              </span>
            </a>
            <p class="footer-brand__address">141 West Main Street &middot; Waterbury, CT</p>
            <p class="footer-social">
              <a href="https://www.instagram.com/waterburybraider2" target="_blank" rel="noopener noreferrer">Instagram</a>
            </p>
          </div>
          <div class="footer-col">
            <h3 class="footer-heading">Contact</h3>
            <p><a href="sms:+17186908397">Call or text</a> &middot; <a href="tel:+17186908397">(718) 690-8397</a> &middot; <a href="tel:+19174186259">(917) 418-6259</a></p>
          </div>
          <div class="footer-col">
            <h3 class="footer-heading">Explore</h3>
            <ul class="footer-links">
              <li><a href="index.html">Home</a></li>
              <li><a href="styles-catalog.html">Style catalog</a></li>
              <li><a href="about.html">About</a></li>
              <li><a href="gallery.html">Gallery</a></li>
              <li><a href="booking.html">Book appointment</a></li>
            </ul>
          </div>
        </div>
      </div>
      <div class="container footer-bottom">
        <p>
          &copy; 2026 Maimouna's African hair braiding. All rights reserved.
          <a
            class="footer-admin-link"
            href="#"
            onclick="var c=window.prompt('Enter admin code'); if(c==='0000'){window.location.href='admin.html?code=0000';} else if(c){window.alert('Incorrect code');} return false;"
            >Admin</a
          >
        </p>
      </div>
    </footer>
    <script src="js/style-carousel.js"></script>
  </body>
</html>
"@
  $utf8 = New-Object System.Text.UTF8Encoding $false
  [System.IO.File]::WriteAllText($path, $html, $utf8)
  Write-Host "Wrote $($s.file)"
}
