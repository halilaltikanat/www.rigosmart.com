#!/usr/bin/env python3
"""Builds the static Rigo site (English pages as name.html, Turkish as name-tr.html, all in one folder).
Edit the text in PAGES below, then run:  python3 build.py
No dependencies. Output: *.html, *-tr.html and the asset files, all next to this file's folder.
All files are flat (no subfolders) so they can be uploaded to GitHub in one go."""
import html, os

ROOT = os.path.dirname(os.path.abspath(__file__))
DEV = "Halil Altıkanat"
YEAR = "2026"

NAV = [("index", {"en": "Overview", "tr": "Genel bakış"}),
       ("features", {"en": "Features", "tr": "Özellikler"}),
       ("consoles", {"en": "Consoles", "tr": "Konsollar"}),
       ("download", {"en": "Download", "tr": "İndir"}),
       ("videos", {"en": "Videos", "tr": "Videolar"}),
       ("manual", {"en": "Manual", "tr": "Kılavuz"}),
       ("support", {"en": "Support", "tr": "Destek"})]

LOGO = ('<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="#ff5a36" stroke-width="2.4"/>'
        '<path d="M6 12h2l1.5-4 2 8 2-6 1.5 3H18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>')

CHANNEL = "https://www.youtube.com/@RIGOSMART"
# (YouTube id, language, title as published on the channel)
VIDEOS = [
    ("gk_Mf24TeJQ", "en", "Rigo Smart Tonmeister | Smart Mixer Control, Delay Alignment & Automix for Live Sound"),
    ("KK1H4nst5oU", "tr", "Rigo Smart Tonmeister | Canlı Ses için Akıllı Mikser Kontrolü, Delay Hizalama ve Otomiks"),
    ("DFwAtzdknIc", "zh", "Rigo 智能调音师 | 现场扩声智能调音台控制、延时对齐与自动混音"),
]
LANGNAME = {"en": {"en": "English", "tr": "Turkish", "zh": "Chinese"},
            "tr": {"en": "İngilizce", "tr": "Türkçe", "zh": "Çince"}}

def video(vid, title, lang=None):
    """Privacy-enhanced YouTube embed; nothing loads from YouTube until the page scrolls to it."""
    t = html.escape(title)
    tag = f'<span class="vlang">{lang}</span>' if lang else ""
    return (f'<figure class="video"><div class="vframe"><iframe src="https://www.youtube-nocookie.com/embed/{vid}?rel=0" '
            f'title="{t}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" '
            f'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>'
            f'<figcaption>{tag}{t}</figcaption></figure>')

def rack(units, scale=None, h=None, cap=""):
    """A live rack of Rigo's own FX faceplates (rendered by rigo-analog.js)."""
    style = f' style="--s:{scale}"' if scale else ""
    cls = "shot scaled" if scale else "shot"
    data = html.escape("|".join(units))
    c = f'<p class="shot-cap">{cap}</p>' if cap else ""
    return f'<div class="{cls}"{style}><div class="ra-rack" data-units="{data}"></div></div>{c}'

CONSOLES = [
    # (console, connection, status key). Update a line only after a real hardware test.
    ("Yamaha DM7", "Ethernet", "first"),
    ("Yamaha CL series (CL1, CL3, CL5)", "Ethernet", "first"),
    ("Behringer X32 / Midas M32", "Ethernet, OSC", "first"),
    ("Behringer WING", "Ethernet, OSC", "design"),
    ("Behringer X Air (XR12, XR16, XR18)", "Ethernet / Wi-Fi, OSC", "design"),
    ("HM Audio DM series (16, 32, 64 ch)", "Ethernet / Wi-Fi", "design"),
    ("Allen & Heath, Soundcraft, DiGiCo", "Ethernet", "planned"),
]

T = {
 "en": {
  "title": "Rigo · Smart Tonmeister",
  "desc": "Rigo is control software for live-sound digital mixing consoles. Mixer, FX rack, diagnostics and show files on Mac, Windows, iPad, iPhone and Android.",
  "status_dev": "In development", "status_design": "Designed for, hardware test pending", "status_nr": "Not yet released",
  "status_first": "First test console, hardware test pending", "status_planned": "Planned",
  "foot_dev": f"Developed by {DEV}.",
  "foot_tm": "Yamaha, Behringer, Midas, HM Audio, Allen & Heath, Soundcraft, DiGiCo and other product names are trademarks of their owners. Rigo is independent and not affiliated with or endorsed by them.",
 },
 "tr": {
  "title": "Rigo · Smart Tonmeister",
  "desc": "Rigo, canlı ses dijital mikser konsolları için kontrol yazılımıdır. Mikser, efekt rafı, tanılama ve şov dosyaları; Mac, Windows, iPad, iPhone ve Android.",
  "status_dev": "Geliştiriliyor", "status_design": "Tasarlandı, donanım testi bekleniyor", "status_nr": "Henüz yayınlanmadı",
  "status_first": "İlk test konsolu, donanım testi bekleniyor", "status_planned": "Planlanıyor",
  "foot_dev": f"Geliştiren: {DEV}.",
  "foot_tm": "Yamaha, Behringer, Midas, HM Audio, Allen & Heath, Soundcraft, DiGiCo ve diğer ürün adları sahiplerinin ticari markalarıdır. Rigo bağımsızdır; bu şirketlerle bağlantısı veya onayı yoktur.",
 },
}

TECH_EN = """<section class="sec"><div class="wrap">
  <h2>Technical data</h2>
  <table>
   <tr><td style="width:34%">Host</td><td>macOS (Apple silicon and Intel), Windows 64-bit</td></tr>
   <tr><td>Remote control</td><td>iPad, iPhone, Android phone, on the same network as the host</td></tr>
   <tr><td>Console connection</td><td>Ethernet or Wi-Fi access point; OSC over UDP where the console supports it</td></tr>
   <tr><td>Monitored channels</td><td>Up to 64 (planned)</td></tr>
   <tr><td>FX views</td><td>Analog faceplate or plain, per user setting</td></tr>
   <tr><td>Interface languages</td><td>English, Turkish; more planned</td></tr>
   <tr><td>Safety</td><td>Nothing is sent to the console unless Write is on; changes during a show need the engineer's approval</td></tr>
  </table>
  <p class="small" style="margin-top:12px">Planned values may change before release.</p>
</div></section>
<section class="sec"><div class="wrap cols2">
  <div><h2>Developer</h2><p>Rigo is developed by Halil Altıkanat, a live and broadcast sound engineer based in Istanbul. He has mixed corporate events and concerts at Istanbul venues and worked as a senior sound mixer in sports broadcasting. Rigo follows the way he works at a show: the computer stays at front of house while the engineer walks the room with a tablet.</p></div>
  <div><h2>Contact</h2><p>Questions, demo requests and partnership enquiries: see the <a href="support.html">support page</a>.</p></div>
</div></section>"""
TECH_TR = """<section class="sec"><div class="wrap">
  <h2>Teknik veriler</h2>
  <table>
   <tr><td style="width:34%">Ana bilgisayar</td><td>macOS (Apple silicon ve Intel), Windows 64 bit</td></tr>
   <tr><td>Uzaktan kontrol</td><td>iPad, iPhone, Android telefon; ana bilgisayarla aynı ağda</td></tr>
   <tr><td>Konsol bağlantısı</td><td>Ethernet veya Wi-Fi erişim noktası; konsol destekliyorsa UDP üzerinden OSC</td></tr>
   <tr><td>İzlenen kanal sayısı</td><td>64'e kadar (planlanan)</td></tr>
   <tr><td>Efekt görünümü</td><td>Analog ön panel veya sade, kullanıcı ayarına göre</td></tr>
   <tr><td>Arayüz dilleri</td><td>İngilizce, Türkçe; diğerleri planlanıyor</td></tr>
   <tr><td>Güvenlik</td><td>Write açık değilse konsola hiçbir şey gönderilmez; şov sırasında değişiklikler teknisyenin onayıyla yapılır</td></tr>
  </table>
  <p class="small" style="margin-top:12px">Planlanan değerler yayından önce değişebilir.</p>
</div></section>
<section class="sec"><div class="wrap cols2">
  <div><h2>Geliştirici</h2><p>Rigo'yu İstanbul'da çalışan canlı ve yayın ses mühendisi Halil Altıkanat geliştiriyor. İstanbul'daki mekânlarda kurumsal etkinlik ve konser mikslerinde çalıştı, spor yayıncılığında kıdemli ses mikseri olarak görev yaptı. Rigo, onun şovdaki çalışma biçimine göre tasarlandı: bilgisayar FOH'ta kalır, teknisyen elinde tabletle salonu dolaşır.</p></div>
  <div><h2>İletişim</h2><p>Sorular, demo talepleri ve iş birliği için <a href="support.html">destek sayfasına</a> bakın.</p></div>
</div></section>"""

def consoles_table(L):
    t = T[L]
    head = ("<tr><th>Console</th><th>Connection</th><th>Status</th></tr>" if L == "en"
            else "<tr><th>Konsol</th><th>Bağlantı</th><th>Durum</th></tr>")
    loc = (lambda c: c) if L == "en" else (lambda c: c.replace(" series", " serisi").replace(" ch)", " kanal)").replace("16, 32, 64", "16, 32, 64"))
    rows = "".join(f'<tr><td>{loc(c)}</td><td>{conn}</td><td class="st"><span class="pill {"no" if st == "planned" else "dev"}">{t["status_" + st]}</span></td></tr>'
                   for c, conn, st in CONSOLES)
    return f"<table>{head}{rows}</table>"

def downloads_table(L):
    t = T[L]
    plats = ([("macOS", "macOS 12 or later, Apple silicon and Intel"),
              ("Windows", "Windows 10 / 11, 64-bit"),
              ("iPad", "iPadOS 16 or later"),
              ("iPhone", "iOS 16 or later"),
              ("Android", "Android 10 or later")] if L == "en" else
             [("macOS", "macOS 12 ve üzeri, Apple silicon ve Intel"),
              ("Windows", "Windows 10 / 11, 64 bit"),
              ("iPad", "iPadOS 16 ve üzeri"),
              ("iPhone", "iOS 16 ve üzeri"),
              ("Android", "Android 10 ve üzeri")])
    head = ("<tr><th>Platform</th><th>Requirements (planned)</th><th>Download</th></tr>" if L == "en"
            else "<tr><th>Platform</th><th>Gereksinim (planlanan)</th><th>İndir</th></tr>")
    rows = "".join(f'<tr><td>{p}</td><td>{r}</td><td class="st"><span class="pill no">{t["status_nr"]}</span></td></tr>' for p, r in plats)
    return f"<table>{head}{rows}</table>"

FEATURES = [
  # (image, alt, EN title, EN text, TR title, TR text)
  ("shot-console.jpg", "Rigo mixer view with three consoles connected",
   "One surface for every console",
   "Faders, mute, gate, compressor, EQ and insert status for every channel, with input, aux, bus, matrix and DCA layers. Connect several consoles at once and switch between them with one tap. Nothing is written to a console until you turn Write on.",
   "Her konsol için tek yüzey",
   "Her kanal için fader, mute, gate, kompresör, EQ ve insert durumu; input, aux, bus, matrix ve DCA katmanları. Aynı anda birden fazla konsola bağlanın, tek dokunuşla aralarında geçin. Write açılmadan konsola hiçbir şey yazılmaz."),
  ("shot-remote.jpg", "Rigo remote control pairing screen with QR code and PIN",
   "Control the mixer from your phone",
   "Keep the Mac at FOH next to the console and walk the room with an iPad or Android phone. Scan the QR code on the same Wi-Fi network; a PIN protects the session. A second code opens wireless alignment directly.",
   "Mikseri telefondan yönetin",
   "Mac konsolun yanında FOH'ta kalır; siz elinizde iPad veya Android telefonla salonu dolaşırsınız. Aynı Wi-Fi ağında QR kodu okutun; oturum PIN ile korunur. İkinci kod doğrudan kablosuz hizalamayı açar."),
  ("shot-align.jpg", "Rigo delay tower alignment panel",
   "Delay tower alignment",
   "Enter the distance to the tower and the air temperature. Rigo computes the speed of sound, adds a Haas offset and writes the delay to the chosen output, on matrix or main outputs depending on the console.",
   "Delay kulesi hizalama",
   "Kuleye olan mesafeyi ve hava sıcaklığını girin. Rigo ses hızını hesaplar, Haas payını ekler ve gecikmeyi seçilen çıkışa yazar; konsola göre matrix veya main çıkışlarına."),
  ("shot-delay.jpg", "Rigo monitor and output delay list",
   "Every output, measured or set by hand",
   "Type milliseconds, nudge by 0.1 or 1 ms, compute from distance, or send pink noise to one output and measure it automatically. Each output keeps its own delay, so towers at different distances never share one value.",
   "Her çıkış: ölçerek ya da elle",
   "Milisaniye yazın, 0,1 veya 1 ms adımlarla oynatın, mesafeden hesaplayın ya da tek bir çıkışa pink noise gönderip otomatik ölçün. Her çıkışın kendi gecikmesi olur; farklı mesafedeki kuleler aynı değeri paylaşmaz."),
  ("shot-feedback.jpg", "Rigo feedback detection panel",
   "Automatic feedback suppression",
   "The Mac's microphone listens to the stage. Peaks that grow and stay at one frequency are flagged as feedback. In auto mode Rigo writes a narrow notch into the target bus EQ (X32 and M32 today, more consoles to follow).",
   "Otomatik feedback kesme",
   "Mac'in mikrofonu sahneyi dinler. Büyüyen ve tek frekansta kalan tepeler feedback olarak işaretlenir. Otomatik modda Rigo hedef bus EQ'suna dar bir notch yazar (şimdilik X32 ve M32, diğer konsollar sırada)."),
  ("shot-stagemix.jpg", "Rigo Smart StageMix stage plot",
   "Smart StageMix",
   "Every channel appears as its instrument, at its place on the stage. The ring shows the live level, the number shows the fader, red means muted. Tap an instrument to open its channel, drag it to where it really stands, and move whole groups with one group fader.",
   "Smart StageMix",
   "Her kanal, enstrümanının çizimiyle sahnedeki yerinde görünür. Halka canlı seviyeyi, rakam fader'ı gösterir, kırmızı mute demektir. Kanalını açmak için enstrümana dokunun, sahnedeki gerçek yerine sürükleyin, grupları tek bir grup fader'ıyla yönetin."),
  ("shot-automix.jpg", "Rigo automix view",
   "Automix for speech",
   "Gain sharing on the Dugan principle, using the console's own meters and writing to its faders. The talker's microphone opens while the others duck, so total gain stays constant. Priority and linked pairs are set per channel.",
   "Konuşma için otomiks",
   "Dugan prensibine göre kazanç paylaşımı; konsolun kendi metrelerini kullanır ve fader'lara yazar. Konuşanın mikrofonu açılır, diğerleri kısılır; toplam kazanç sabit kalır. Öncelik ve bağlı çiftler kanal bazında ayarlanır."),
]

MORE = {
  "en": [("System health", "Checks named but muted outputs, shared delays and other set-up mistakes, with one quiet score."),
         ("FX rack", "Every effect as a hardware-style faceplate, or a plain view."),
         ("I/O patch and setup", "Inputs, outputs and console settings in one place."),
         ("English and Turkish", "Switch the interface language at any time.")],
  "tr": [("Sistem sağlığı", "İsimli ama mute çıkışları, ortak gecikmeleri ve diğer kurulum hatalarını tek bir sakin puanla gösterir."),
         ("Efekt rafı", "Her efekt donanım görünümlü bir ön panel olarak ya da sade görünümde."),
         ("I/O patch ve kurulum", "Girişler, çıkışlar ve konsol ayarları tek yerde."),
         ("Türkçe ve İngilizce", "Arayüz dilini istediğiniz an değiştirin.")],
}

def home(L):
    en = L == "en"
    rows = []
    for n, (img, alt, te, xe, tt, xt) in enumerate(FEATURES[1:]):
        title, text = (te, xe) if en else (tt, xt)
        rows.append(f"""<section class="feat{' flip' if n % 2 else ''}"><div class="wrap">
  <div class="ftext"><p class="kicker">{n + 2:02d}</p><h2>{title}</h2><p>{text}</p></div>
  <figure class="fimg"><img src="{img}" alt="{alt}" loading="lazy" width="1400"></figure>
</div></section>""")
    img, alt, te, xe, tt, xt = FEATURES[0]
    more = "".join(f'<div><h3>{h}</h3><p>{t}</p></div>' for h, t in MORE[L])
    v = [(vid, t) for vid, lg, t in VIDEOS if lg == L][0]
    return f"""
<section class="hero"><div class="wrap">
  <p class="kicker">Smart Sound Engineer</p>
  <h1>Rigo · Smart Tonmeister</h1>
  <p class="lead">{'Console control, delay alignment, feedback suppression and automix for live sound, on your Mac, PC, iPad or phone.' if en else 'Canlı ses için konsol kontrolü, delay hizalama, feedback kesme ve otomiks; Mac, PC, iPad veya telefonunuzda.'}</p>
  <p class="cta"><a class="btn" href="videos.html">{'Watch the overview' if en else 'Tanıtımı izleyin'}</a> <a class="btn ghost" href="download.html">{'Release status' if en else 'Yayın durumu'}</a></p>
  <figure class="heroshot"><img src="{img}" alt="{alt}" width="1524" height="698"></figure>
  <p class="herocap">{'Rigo connected to three consoles. Demo data; hardware testing is in progress.' if en else "Rigo üç konsola bağlı. Demo veriler; donanım testleri sürüyor."}</p>
</div></section>
<section class="feat"><div class="wrap">
  <div class="ftext"><p class="kicker">01</p><h2>{te if en else tt}</h2><p>{xe if en else xt}</p></div>
  <div class="fimg"><ul class="facts">
    <li><b>{'Designed for' if en else 'Hedef konsollar'}</b> Yamaha DM7, CL · Behringer X32, WING, X Air · Midas M32 · HM Audio DM</li>
    <li><b>{'Layers' if en else 'Katmanlar'}</b> Input 1–32, Aux, Bus, Matrix, DCA</li>
    <li><b>{'Safety' if en else 'Güvenlik'}</b> {'Read-only until Write is on' if en else 'Write açılana kadar yalnızca okuma'}</li>
  </ul><p><a href="consoles.html">{'Console status' if en else 'Konsol durumu'} →</a></p></div>
</div></section>
{''.join(rows)}
<section class="sec band"><div class="wrap">
  <h2>{'And more' if en else 'Ve dahası'}</h2>
  <div class="grid4">{more}</div>
</div></section>
<section class="sec"><div class="wrap">
  <h2>{'See it in action' if en else 'Çalışırken izleyin'}</h2>
  {video(*v)}
  <p class="small" style="margin-top:8px"><a href="videos.html">{'All videos' if en else 'Tüm videolar'} →</a></p>
</div></section>
""" + (TECH_EN if en else TECH_TR)

def pages(L):
    en = L == "en"
    P = {}
    P["index"] = (T[L]["title"], home(L))
    P["features"] = ("Features · Rigo" if en else "Özellikler · Rigo", f"""
<section class="intro"><div class="wrap">
  <h1>{'Features' if en else 'Özellikler'}</h1>
  <p>{'What Rigo does today and what it is being built to do. Items marked in development are not finished.' if en else 'Rigo bugün ne yapıyor, ne için geliştiriliyor. "Geliştiriliyor" olarak işaretli maddeler henüz bitmedi.'}</p>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  <h2>{'FX rack' if en else 'Efekt rafı'}</h2>
  <p>{'Eight faceplate designs cover the effect families on the console: hall and plate reverb, tape delay, modulation, 31-band graphic EQ, tube compressor, de-esser and peak limiter. Every parameter the console exposes has a control on the panel.' if en else 'Sekiz ön panel tasarımı konsoldaki efekt ailelerini karşılar: hall ve plate reverb, bant eko, modülasyon, 31 bant grafik EQ, lambalı kompresör, de-esser ve peak limiter. Konsolun açtığı her parametrenin panelde bir kontrolü vardır.'}</p>
  {rack(['Stereo Delay','Graphic EQ','Precision Limiter'], .62, 470)}
</div></section>
<section class="sec"><div class="wrap">
  <table>
   <tr><th>{'Area' if en else 'Alan'}</th><th>{'What it does' if en else 'Ne yapar'}</th><th>{'Status' if en else 'Durum'}</th></tr>
   <tr><td>{'Connection' if en else 'Bağlantı'}</td><td>{'Finds consoles on the local network; connects by IP address.' if en else 'Yerel ağdaki konsolları bulur; IP adresiyle bağlanır.'}</td><td class="st"><span class="pill dev">{T[L]['status_dev']}</span></td></tr>
   <tr><td>{'Write mode' if en else 'Yazma modu'}</td><td>{'Changes go to the console only while Write is on. With Write off you can prepare a show without touching the live mix.' if en else 'Değişiklikler yalnızca Write açıkken konsola gider. Write kapalıyken canlı mikse dokunmadan şov hazırlayabilirsiniz.'}</td><td class="st"><span class="pill dev">{T[L]['status_dev']}</span></td></tr>
   <tr><td>{'Mixer' if en else 'Mikser'}</td><td>{'Inputs, aux, bus, main and DCA layers; fader, mute, solo, dynamics, EQ and insert status.' if en else 'Giriş, aux, bus, main ve DCA katmanları; fader, mute, solo, dinamik, EQ ve insert durumu.'}</td><td class="st"><span class="pill dev">{T[L]['status_dev']}</span></td></tr>
   <tr><td>{'FX rack' if en else 'Efekt rafı'}</td><td>{'Analog faceplates or plain view for each FX slot; change effect type per slot.' if en else 'Her efekt yuvası için analog ön panel veya sade görünüm; yuva başına efekt tipi değiştirme.'}</td><td class="st"><span class="pill dev">{T[L]['status_dev']}</span></td></tr>
   <tr><td>{'Diagnose' if en else 'Tanılama'}</td><td>{'Diagnose, Align, Feedback and Automix tools; system-health score.' if en else 'Diagnose, Align, Feedback ve Automix araçları; sistem durumu puanı.'}</td><td class="st"><span class="pill dev">{T[L]['status_dev']}</span></td></tr>
   <tr><td>{'Shows' if en else 'Şovlar'}</td><td>{'Save and load show files and scenes; undo and redo.' if en else 'Şov dosyası ve sahne kaydetme, yükleme; geri al ve yinele.'}</td><td class="st"><span class="pill dev">{T[L]['status_dev']}</span></td></tr>
   <tr><td>{'Languages' if en else 'Diller'}</td><td>English, Türkçe{', Chinese, Spanish (manuals)' if en else ', Çince, İspanyolca (kılavuzlar)'}</td><td class="st"><span class="pill dev">{T[L]['status_dev']}</span></td></tr>
  </table>
</div></section>""")

    P["consoles"] = ("Consoles · Rigo" if en else "Konsollar · Rigo", f"""
<section class="intro"><div class="wrap">
  <h1>{'Supported consoles' if en else 'Desteklenen konsollar'}</h1>
  <p>{'Rigo is designed for the consoles below. "Hardware test pending" means the control protocol is implemented from the published documentation but has not yet been checked on a real console. We will update each line as tests are done.' if en else 'Rigo aşağıdaki konsollar için tasarlandı. "Donanım testi bekleniyor", kontrol protokolünün yayınlanmış belgelere göre yazıldığı ama henüz gerçek bir konsolda denenmediği anlamına gelir. Testler yapıldıkça her satırı güncelleyeceğiz.'}</p>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  {consoles_table(L)}
  <p class="small" style="margin-top:14px">{'Using Rigo with a console that is not listed? Tell us on the support page.' if en else 'Listede olmayan bir konsolla mı kullanıyorsunuz? Destek sayfasından bize yazın.'}</p>
</div></section>""")

    P["download"] = ("Download · Rigo" if en else "İndir · Rigo", f"""
<section class="intro"><div class="wrap">
  <h1>{'Download' if en else 'İndir'}</h1>
  <p>{'No builds are released yet. When a version is ready, its link, version number and date will appear in this table.' if en else 'Henüz yayınlanmış bir sürüm yok. Bir sürüm hazır olduğunda bağlantısı, sürüm numarası ve tarihi bu tabloda yer alacak.'}</p>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  {downloads_table(L)}
  <p class="small" style="margin-top:14px">{'Mac and Windows builds will be signed. iPad, iPhone and Android versions will be distributed through the App Store and Google Play.' if en else 'Mac ve Windows sürümleri imzalı olacak. iPad, iPhone ve Android sürümleri App Store ve Google Play üzerinden dağıtılacak.'}</p>
</div></section>""")

    chap = (lambda h, body: f'<div class="chap"><h2>{h}</h2>{body}</div>')
    if en:
        man = "".join([
          chap("1. Getting started", "<ol><li>Connect the computer or tablet to the same network as the console (cable or Wi-Fi access point).</li><li>Open Rigo. It searches the network and lists the consoles it finds.</li><li>Select your console. The status dot turns green when it is connected.</li><li>Rigo opens with Write off. Check the mixer view, then turn Write on to send changes.</li></ol>"),
          chap("2. Connecting a console", "<ul><li>If the console is not found, enter its IP address by hand. It is shown in the console's network setup page.</li><li>Console and device must be in the same subnet.</li><li>A grey dot means no console; amber means the connection was lost and Rigo is retrying. Your last values stay on screen.</li></ul>"),
          chap("3. Mixer", "<ul><li>Choose a layer: Inputs, Aux, Bus, Main or DCA.</li><li>Swipe or use the bank buttons to move through channels.</li><li>Tap GT, CMP, EQ or INS to open that section of the channel.</li><li>On a computer: arrow keys move the selection, <kbd>M</kbd> mutes, <kbd>S</kbd> solos, <kbd>⌘Z</kbd> / <kbd>Ctrl+Z</kbd> undoes.</li></ul>"),
          chap("4. FX rack", "<ul><li>Each FX slot opens as a faceplate. Drag a knob up or down; hold Shift for fine steps. Double-click resets it.</li><li>Tap the model name to change the effect type.</li><li>Settings &gt; FX view switches between Analog and Plain.</li></ul>"),
          chap("5. Diagnose", "<ul><li>Diagnose checks inputs for missing or clipping signals.</li><li>Feedback lists frequencies at risk.</li><li>Align and Automix are assistants; read their suggestions before applying them on a live show.</li><li>The health score is green when all is well, amber when something needs a look and red when action is needed.</li></ul>"),
          chap("6. Shows and scenes", "<ul><li>Save the whole setup as a show file; load it on another device.</li><li>Scenes store snapshots inside a show.</li></ul>"),
          chap("7. Troubleshooting", "<ul><li>No console found: check the network, then enter the IP address.</li><li>Controls do nothing: check that Write is on.</li><li>Values jump back: another device may be controlling the same parameter.</li></ul>"),
        ])
        toc = "".join(f"<li>{x}</li>" for x in ["Getting started", "Connecting a console", "Mixer", "FX rack", "Diagnose", "Shows and scenes", "Troubleshooting"])
        P["manual"] = ("Manual · Rigo", f"""
<section class="intro"><div class="wrap">
  <h1>User manual</h1>
  <p>Short version. The full manual (PDF in English, Turkish, Chinese and Spanish) will be linked here with the first release.</p>
  <ol class="toc">{toc}</ol>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">{man}</div></section>""")
    else:
        man = "".join([
          chap("1. Başlarken", "<ol><li>Bilgisayarı veya tableti konsolla aynı ağa bağlayın (kablo veya Wi-Fi erişim noktası).</li><li>Rigo'yu açın. Ağı tarar ve bulduğu konsolları listeler.</li><li>Konsolunuzu seçin. Bağlanınca durum noktası yeşil olur.</li><li>Rigo, Write kapalı açılır. Mikser görünümünü kontrol edin, sonra değişiklik göndermek için Write'ı açın.</li></ol>"),
          chap("2. Konsola bağlanma", "<ul><li>Konsol bulunamazsa IP adresini elle girin. Adres, konsolun ağ ayarları sayfasında görünür.</li><li>Konsol ve cihaz aynı alt ağda olmalıdır.</li><li>Gri nokta: konsol yok. Sarı: bağlantı koptu, Rigo yeniden deniyor. Son değerler ekranda kalır.</li></ul>"),
          chap("3. Mikser", "<ul><li>Katman seçin: Inputs, Aux, Bus, Main veya DCA.</li><li>Kanallar arasında kaydırarak veya banka düğmeleriyle geçin.</li><li>Kanalın o bölümünü açmak için GT, CMP, EQ veya INS'e dokunun.</li><li>Bilgisayarda: ok tuşları seçimi taşır, <kbd>M</kbd> mute, <kbd>S</kbd> solo, <kbd>⌘Z</kbd> / <kbd>Ctrl+Z</kbd> geri alır.</li></ul>"),
          chap("4. Efekt rafı", "<ul><li>Her efekt yuvası bir ön panel olarak açılır. Düğmeyi yukarı veya aşağı sürükleyin; ince ayar için Shift'e basılı tutun. Çift tıklama sıfırlar.</li><li>Efekt tipini değiştirmek için model adına dokunun.</li><li>Ayarlar &gt; FX görünümü ile Analog ve Sade arasında geçin.</li></ul>"),
          chap("5. Tanılama", "<ul><li>Diagnose, girişlerde eksik veya clip olan sinyalleri kontrol eder.</li><li>Feedback, risk taşıyan frekansları listeler.</li><li>Align ve Automix yardımcıdır; canlı şovda uygulamadan önce önerilerini okuyun.</li><li>Sağlık puanı her şey yolundayken yeşil, bakılması gereken bir şey varken sarı, müdahale gerekince kırmızıdır.</li></ul>"),
          chap("6. Şovlar ve sahneler", "<ul><li>Tüm kurulumu şov dosyası olarak kaydedin; başka bir cihazda açın.</li><li>Sahneler, şov içinde anlık görüntüler saklar.</li></ul>"),
          chap("7. Sorun giderme", "<ul><li>Konsol bulunamıyor: ağı kontrol edin, sonra IP adresini girin.</li><li>Kontroller çalışmıyor: Write'ın açık olduğunu kontrol edin.</li><li>Değerler geri zıplıyor: aynı parametreyi başka bir cihaz kontrol ediyor olabilir.</li></ul>"),
        ])
        toc = "".join(f"<li>{x}</li>" for x in ["Başlarken", "Konsola bağlanma", "Mikser", "Efekt rafı", "Tanılama", "Şovlar ve sahneler", "Sorun giderme"])
        P["manual"] = ("Kılavuz · Rigo", f"""
<section class="intro"><div class="wrap">
  <h1>Kullanım kılavuzu</h1>
  <p>Kısa sürüm. Tam kılavuz (İngilizce, Türkçe, Çince ve İspanyolca PDF) ilk sürümle birlikte buradan bağlanacak.</p>
  <ol class="toc">{toc}</ol>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">{man}</div></section>""")

    faq = ([("Which consoles does Rigo work with?", 'See the <a href="consoles.html">console list</a>. Each console shows whether it has been tested on real hardware.'),
            ("Does Rigo replace the console?", "No. It is a second control surface. The console keeps running the audio; Rigo sends control changes over the network."),
            ("Is Rigo connected to Behringer, Midas or Yamaha?", "No. Rigo is independent software."),
            ("When will it be released?", 'Release dates will be posted on the <a href="download.html">download page</a>.')] if en else
           [("Rigo hangi konsollarla çalışır?", '<a href="consoles.html">Konsol listesine</a> bakın. Her konsolun gerçek donanımda test edilip edilmediği orada yazar.'),
            ("Rigo konsolun yerini alır mı?", "Hayır. İkinci bir kontrol yüzeyidir. Ses işlemeyi konsol yapar; Rigo ağ üzerinden kontrol değişikliklerini gönderir."),
            ("Rigo'nun Behringer, Midas veya Yamaha ile bağlantısı var mı?", "Hayır. Rigo bağımsız bir yazılımdır."),
            ("Ne zaman yayınlanacak?", 'Yayın tarihleri <a href="download.html">indirme sayfasında</a> duyurulacak.')])
    fq = "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in faq)
    order = sorted(VIDEOS, key=lambda x: (x[1] != L, x[1] != "en"))
    vids = "".join(f'<div>{video(v, t, LANGNAME[L][lg])}</div>' for v, lg, t in order)
    P["videos"] = ("Videos · Rigo" if en else "Videolar · Rigo", f"""
<section class="intro"><div class="wrap">
  <p class="kicker">{'Videos' if en else 'Videolar'}</p>
  <h1>{'See Rigo at work' if en else "Rigo'yu çalışırken izleyin"}</h1>
  <p>{'Overview videos from the Rigo YouTube channel: mixer control, delay alignment and automix. New tutorials will appear here as they are published.' if en else "Rigo YouTube kanalındaki tanıtım videoları: mikser kontrolü, delay hizalama ve otomiks. Yeni anlatım videoları yayınlandıkça burada yer alacak."}</p>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="vgrid">{vids}</div>
  <p style="margin-top:24px"><a href="{CHANNEL}">{'Rigo on YouTube' if en else "YouTube'da Rigo"} →</a></p>
</div></section>""")
    P["support"] = ("Support · Rigo" if en else "Destek · Rigo", f"""
<section class="intro"><div class="wrap">
  <h1>{'Support' if en else 'Destek'}</h1>
  <p>{'Questions, problems with a console, or a feature request.' if en else 'Sorular, bir konsolla ilgili sorunlar veya özellik istekleri için.'}</p>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap cols2">
  <div><h2>{'Common questions' if en else 'Sık sorulanlar'}</h2>{fq}</div>
  <div><h2>{'Contact' if en else 'İletişim'}</h2>
    <p>{'Report a problem on GitHub: open an issue in this repository and include the console model, firmware version and Rigo version.' if en else "GitHub üzerinden sorun bildirin: bu depoda bir issue açın; konsol modelini, firmware sürümünü ve Rigo sürümünü yazın."}</p>
    <!-- TODO: add the support e-mail address here once it is decided. -->
    <p class="small">{'E-mail support: address to be added.' if en else 'E-posta desteği: adres eklenecek.'}</p>
    <h2 style="margin-top:28px">{'Developer' if en else 'Geliştirici'}</h2>
    <p>{DEV}</p>
  </div>
</div></section>""")
    return P

def fn(L, key):
    return f"{key}.html" if L == "en" else f"{key}-tr.html"

def page(L, key, title, body):
    if L == "tr":
        for k, _ in NAV:
            body = body.replace(f'href="{k}.html"', f'href="{fn("tr", k)}"')
    pre = ""
    other = fn("tr" if L == "en" else "en", key)
    nav = "".join(f'<a href="{fn(L, k)}"{" class=\"on\"" if k == key else ""}>{n[L]}</a>' for k, n in NAV)
    lang = ('<b>EN</b> · <a href="%s" hreflang="tr">TR</a>' % other) if L == "en" else ('<a href="%s" hreflang="en">EN</a> · <b>TR</b>' % other)
    needs_rack = "ra-rack" in body
    css_extra = f'<link rel="stylesheet" href="{pre}rigo-analog.css">' if needs_rack else ""
    js = (f'<script src="{pre}rigo-analog.js"></script><script src="{pre}site.js"></script>' if needs_rack else "")
    return f"""<!doctype html>
<html lang="{L}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{html.escape(T[L]['desc'])}">
<link rel="alternate" hreflang="{'tr' if L == 'en' else 'en'}" href="{other}">
<link rel="icon" href="{pre}icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{pre}site.css?v=3">{css_extra}
</head>
<body>
<header class="top"><div class="wrap">
  <a class="mark" href="{fn(L, 'index')}">{LOGO}RIGO</a>
  <nav class="nav">{nav}</nav>
  <div class="lang">{lang}</div>
</div></header>
<main>{body}
</main>
<footer class="foot"><div class="wrap">
  <span>{T[L]['foot_dev']} © {YEAR}</span>
  <span style="max-width:560px">{T[L]['foot_tm']}</span>
</div></footer>
{js}
</body>
</html>
"""

def main():
    for L in ("en", "tr"):
        out = ROOT
        for key, (title, body) in pages(L).items():
            with open(os.path.join(out, fn(L, key)), "w", encoding="utf-8") as f:
                f.write(page(L, key, title, body))
    print("built", ROOT)

if __name__ == "__main__":
    main()
