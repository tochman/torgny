"""Draws the mockups as three web pages; print.sh turns them into PDF. The pictures come from shots/."""
import html
import os
import re

V = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(V, *['..'] * 8))
F = 'file://' + ROOT + '/node_modules/@fontsource-variable/'
MARK = open(ROOT + '/public/torgny-wordmark.svg').read()
MARK = MARK[MARK.index('<svg'):]
BASE = f"""
@font-face{{font-family:A;src:url('{F}archivo/files/archivo-latin-wght-normal.woff2');font-weight:100 900}}
@font-face{{font-family:S;src:url('{F}source-serif-4/files/source-serif-4-latin-wght-normal.woff2');font-weight:200 900}}
*{{box-sizing:border-box}} body{{margin:0;font-family:A,sans-serif;color:#111;-webkit-print-color-adjust:exact}}
h1,h2,h3,p,ol,ul,figure{{margin:0}}
.crop{{position:relative;overflow:hidden;border:1px solid #111;background:#fff}} .crop img{{position:absolute;max-width:none}}
.ring{{position:absolute;border:.9mm solid #ff8200;border-radius:1mm}}
"""


def crop(name, x, y, w, h, width, unit='mm', ring=None, alt=''):
    """A part of a picture of the tool. The numbers are the page's own pixels."""
    k = width / w
    r = ''
    if ring:
        a, b, c, d = ring
        r = (f'<span class="ring" style="left:{(a - x) * k}{unit};top:{(b - y) * k}{unit};'
             f'width:{c * k}{unit};height:{d * k}{unit}"></span>')
    return (f'<div class="crop" style="width:{width}{unit};height:{h * k}{unit}">'
            f'<img alt="{html.escape(alt)}" src="shots/{name}.webp" '
            f'style="width:{1280 * k}{unit};left:{-x * k}{unit};top:{-y * k}{unit}">{r}</div>')


def page(name, css, body):
    with open(f'{V}/{name}.html', 'w') as f:
        f.write(f'<!doctype html><html lang="sv"><meta charset="utf-8"><title>{name}</title>'
                f'<style>{BASE}{css}</style>{body}</html>')


# ---------- The guidebook: A5, six sample pages ----------
css = """@page{size:148mm 210mm;margin:0}
.p{width:148mm;height:210mm;padding:16mm 15mm 14mm;position:relative;break-after:page;overflow:hidden}
.p>footer{position:absolute;left:15mm;right:15mm;bottom:7mm;font-size:8.5pt;font-weight:600;display:flex;justify-content:space-between;color:#3a3a3a}
h1{font-size:25pt;font-weight:900;letter-spacing:-.025em;line-height:1.05} h2{font-size:14pt;font-weight:900;letter-spacing:-.01em;margin:6mm 0 1.5mm}
p,li{font-family:S,serif;font-size:11pt;line-height:1.42} p+p{margin-top:2.2mm} b{font-weight:700}
.k{font-family:A;font-weight:800;font-size:9pt;letter-spacing:.05em;text-transform:uppercase;margin-bottom:2mm}
.k i{display:inline-block;width:9mm;height:1.2mm;background:#ff8200;margin-right:2mm;vertical-align:middle}
.lead{margin-top:4mm}
figure{margin:4mm 0 3.5mm} figcaption{font-size:9pt;font-weight:600;margin-top:1.4mm;color:#3a3a3a}
.tip{background:#f4f2ef;padding:3.5mm 4.5mm;margin-top:4mm} .tip p{font-size:10.5pt}
.cover{background:#111;color:#fff;padding-top:22mm} .cover svg{width:52mm;height:auto;display:block}
.cover h1{font-size:45pt;line-height:.96;margin-top:36mm;letter-spacing:-.035em}
.cover .bar{width:22mm;height:2.4mm;background:#ff8200;margin:9mm 0 7mm}
.cover p{font-family:A;font-size:13pt;font-weight:500;max-width:98mm} .cover>footer{color:#cfcfcf}
.toc{list-style:none;padding:0;margin-top:7mm} .toc li{font-family:A;font-weight:700;font-size:12pt;display:flex;gap:4mm;padding:2.1mm 0}
.toc b{width:7mm;color:#8a3a00;font-weight:900} .toc span:last-child{margin-left:auto}
table{border-collapse:collapse;width:100%;margin-top:5mm}
td,th{font-size:10pt;text-align:left;padding:2mm 2mm 2mm 0;border-bottom:.25mm solid #d8d8d8;vertical-align:top;line-height:1.35}
th{font-weight:800} td:first-child{font-weight:700;width:44mm}
.mail{border:.35mm solid #111;padding:5mm;margin-top:4mm} .mail p{font-family:A;font-size:9.5pt;line-height:1.45}
.mail .s{font-weight:800;font-size:11pt;border-bottom:.25mm solid #d8d8d8;padding-bottom:2.5mm;margin-bottom:2.5mm}
.st{display:grid;grid-template-columns:27mm 1fr;gap:3mm 4mm;margin-top:4mm;align-items:start}
.st b{font-family:A;border:.4mm solid #111;padding:1mm 2mm;font-size:9.5pt;font-weight:800;justify-self:start} .st p{font-size:10.5pt;margin:0}"""


def foot(n):
    return f'<footer><span>Skriva för Torgny</span><span>{n}</span></footer>'


def chapter(label, title):
    return f'<section class="p"><div class="k"><i></i>{label}</div><h1>{title}</h1>'


toc = [('Hela vägen på en sida', 3), ('Hör av dig', 4), ('Inbjudan, lösenord och villkor', 5),
       ('Skriv din text', 8), ('Bilder', 11), ('Förhandsgranska', 13), ('Skicka in', 14),
       ('Redaktionens beslut', 16), ('När texten är publicerad', 19), ('Gränser och tider', 20),
       ('Om något går fel', 22)]
rows = ''.join(f'<li><b>{i}</b><span>{t}</span><span>{n}</span></li>' for i, (t, n) in enumerate(toc, 1))
cover = (f'<section class="p cover">{MARK}<h1>Skriva för Torgny</h1><div class="bar"></div>'
         '<p>En guide för skribenter, från första mejlet till publicerad text.</p>'
         '<footer><span>Visar hur det ser ut den 1 januari 2027</span></footer></section>')
contents = (chapter('Innehåll', 'Det här hittar du') + f'<ol class="toc">{rows}</ol>'
            '<div class="tip"><p>Vill du hellre se hur det går till? Fyra korta filmer finns på '
            '<b>torgnymagasin.se/skribenter</b>.</p></div>' + foot(2) + '</section>')
password = crop('02-losenord', 392, 104, 500, 300, 92, ring=(392, 262, 496, 56), alt='Sidan där du väljer lösenord.')
mail = (chapter('3. Inbjudan, lösenord och villkor', 'Mejlet med din länk') + f"""
<p class="lead">Vill vi att du skriver för oss får du det här mejlet. Länken fungerar i <b>7 dagar</b> och kan användas <b>en gång</b>.</p>
<div class="mail"><p class="s">Du är inbjuden att skriva för Torgny</p><p>Hej Nils Prov!</p>
<p>Du är inbjuden att skriva för magasinet Torgny. Välj ett lösenord här, så kan du skriva och skicka in texter till redaktionen:</p>
<p><u>torgnymagasin.se/redaktion/losenord…</u></p>
<p>Länken fungerar i 7 dagar och kan användas en gång. Fungerar den inte, svara på det här mejlet så skickar vi en ny.</p></div>
<h2>Välj ett lösenord</h2><p>Det behöver minst 12 tecken. Ta gärna flera ord i rad.</p>
<figure>{password}</figure>{foot(5)}</section>""")
form = crop('11-klar', 12, 118, 820, 385, 118, ring=(18, 192, 264, 76),
            alt='Sidan där du skriver, med fälten Språk, Föreslå format, Föreslå sektion, Rubrik och Ingress.')
write = (chapter('4. Skriv din text', 'Börja med språk och rubrik') + f"""
<p class="lead">Klicka på <b>Ny text</b>. Välj språk först, svenska eller engelska. Det måste vara valt innan du kan skicka in.</p>
<figure>{form}<figcaption>Språk, förslag, rubrik och ingress. Texten och namnen är påhittade.</figcaption></figure>
<p>Du kan <b>föreslå format och sektion</b>. Det är ett förslag: redaktionen bestämmer.</p>
<p>Skriv en <b>rubrik</b>, högst 300 tecken, och en <b>ingress</b>, högst 2 000 tecken. Ingressen säger kort vad texten handlar om.</p>
<div class="tip"><p><b>Spara själv.</b> Texten sparas inte automatiskt. I rutan <b>Klar?</b> ser du när du senast sparade.</p></div>
{foot(8)}</section>""")
comment = crop('17-returnerad', 12, 112, 830, 280, 118, ring=(22, 188, 812, 96),
               alt='En returnerad text med rutan Kommentar från redaktionen.')
decide = (chapter('8. Redaktionens beslut', 'Vad betyder svaret?') + f"""
<p class="lead">Du får ett mejl när en redaktör har bestämt sig. I <b>Mina texter</b> ser du läget.</p>
<div class="st"><b>Returnerad</b><p>Redaktören vill att du ändrar något. Läs kommentaren, ändra och skicka in igen.</p>
<b>Avböjd</b><p>Texten publiceras inte. Du kan läsa den och kommentaren i 12 månader.</p>
<b>Schemalagd</b><p>Texten är godkänd och publiceras vid en bestämd tid.</p>
<b>Publicerad</b><p>Alla kan läsa texten på torgnymagasin.se.</p></div>
<figure>{comment}<figcaption>Kommentaren står överst på sidan.</figcaption></figure>
<p>En redaktör kan ha ändrat i texten. Då står det vid kommentaren.</p>{foot(16)}</section>""")
facts = [('Rubrik', 'Högst 300 tecken'), ('Ingress', 'Högst 2 000 tecken'), ('Text', 'Högst 200 000 tecken'),
         ('Bildfil', 'JPEG, PNG eller WebP, högst 10 MB'), ('Bilder', 'Högst 50 i en text, och 100 uppladdade per dygn'),
         ('Lösenord', 'Minst 12 tecken'), ('Länken i inbjudan', '7 dagar, en gång'),
         ('Länk för nytt lösenord', 'En timme, en gång'),
         ('Mejl till redaktionen', 'Högst tre per dygn om just dina texter. Skickar du in fler gånger kommer texten ändå fram.'),
         ('Avböjda texter', 'Raderas efter 12 månader. Det finns undantag, se integritetspolicyn.')]
table = ''.join(f'<tr><td>{a}</td><td>{b}</td></tr>' for a, b in facts)
limits = (chapter('10. Gränser och tider', 'Bra att veta innan') + f"""
<table><tr><th>Vad</th><th>Gräns</th></tr>{table}</table>
<div class="tip"><p>Hela reglerna: <b>torgnymagasin.se/skribentvillkor</b> och <b>torgnymagasin.se/integritetspolicy</b></p></div>
{foot(20)}</section>""")
page('guide', css, cover + contents + mail + write + decide + limits)

# ---------- The storyboard: A4 on its side, one page for each film ----------
css = """@page{size:297mm 210mm;margin:0} .p{width:297mm;height:210mm;padding:10mm 12mm;break-after:page;overflow:hidden}
h1{font-size:20pt;font-weight:900;letter-spacing:-.02em} .m{font-size:10pt;font-weight:600;color:#3a3a3a;margin:1mm 0 5mm}
.g{display:grid;grid-template-columns:repeat(3,87mm);gap:6mm 6mm} .g p{font-size:9.6pt;line-height:1.38;margin-top:2mm} .g .n{font-weight:800;color:#8a3a00}
.card{height:48.9mm;width:87mm;background:#111;color:#fff;padding:7mm;display:flex;flex-direction:column;justify-content:space-between}
.card svg{width:24mm;height:auto} .card b{font-size:19pt;font-weight:900;letter-spacing:-.025em;line-height:1} .card small{font-size:8.5pt;font-weight:600;color:#cfcfcf}
.mm{height:48.9mm;width:87mm;border:1px solid #111;background:#f4f2ef;padding:5mm}
.mm div{background:#fff;border:1px solid #111;height:100%;padding:4mm;font-size:8.6pt;line-height:1.45} .mm b{display:block;font-size:10.5pt;margin-bottom:1.5mm}"""
script = open(V + '/script.md').read()
films = [re.split(r'\n\n', p.strip()) for p in script.split('## ')[1:]]


def z(name, x, y, w=560, ring=None):
    return crop(name, x, y, w, w * 9 / 16, 87, ring=ring)


def card(title, small):
    return f'<div class="card">{MARK}<b>{title}</b><small>{small}</small></div>'


def letter(subject, text):
    return f'<div class="mm"><div><b>{subject}</b>{text}</div></div>'


# Each frame: the picture, the paragraph of the script, and its first and last sentence.
frames = [
    [(card('Så kommer du med', 'Film 1 av 4 · januari 2027'), 0, 0, 1),
     (z('01-skribenter', 40, 150, 700), 0, 1, 9),
     (letter('Du är inbjuden att skriva för Torgny', 'Hej Nils Prov!<br>Välj ett lösenord här, så kan du skriva och skicka in texter till redaktionen: …<br>Länken fungerar i 7 dagar.'), 1, 0, 2),
     (z('02-losenord', 380, 90, 520, (392, 262, 496, 56)), 1, 2, 9),
     (z('03-villkor', 300, 90, 680), 2, 0, 9),
     (z('05-mina-texter-tom', 0, 0, 640, (396, 6, 110, 52)), 3, 0, 9)],
    [(z('06-ny-text', 10, 110, 820, (18, 192, 808, 76)), 0, 0, 9),
     (z('11-klar', 10, 270, 560), 1, 0, 1),
     (z('08-text', 10, 110, 820, (20, 138, 800, 50)), 1, 1, 9),
     (z('09-bild', 320, 50, 840), 2, 0, 9),
     (z('11-klar', 800, 170, 480, (984, 288, 92, 56)), 3, 0, 2),
     (z('10-forhandsgranska', 10, 50, 720), 3, 2, 9)],
    [(z('11-klar', 800, 170, 480, (872, 292, 110, 50)), 0, 0, 9),
     (z('14-saknas', 10, 90, 640, (22, 186, 620, 124)), 1, 0, 2),
     (z('14-saknas', 10, 380, 560, (22, 420, 262, 78)), 1, 2, 9),
     (z('12-inskickad', 10, 90, 640, (278, 126, 78, 38)), 2, 0, 2),
     (z('13-lista-vantar', 0, 0, 1280), 2, 2, 9),
     (z('12-inskickad', 10, 130, 640, (20, 340, 122, 50)), 3, 0, 9)],
    [(letter('Din text har fått en kommentar', 'Redaktionen har returnerat din text med en kommentar. Kommentaren finns i Torgnys verktyg. Där kan du ändra texten och skicka in den igen.'), 0, 0, 9),
     (z('17-returnerad', 10, 90, 640, (20, 186, 622, 98)), 1, 0, 9),
     (letter('Beslut om din text', 'Redaktionen har avböjt din text. Det finns en kommentar till beslutet i Torgnys verktyg.'), 2, 0, 9),
     (z('18-publicerad', 0, 0, 1280, (1134, 176, 108, 36)), 3, 0, 9),
     (card('Lycka till!', 'Guiden: torgnymagasin.se/skribenter'), 4, 0, 9)],
]
body = ''
for film, parts in zip(films, frames):
    title, paras = film[0], film[1:]
    cells, spoken = '', []
    for i, (picture, p, first, last) in enumerate(parts, 1):
        said = ' '.join(re.split(r'(?<=[.?!]) ', paras[p])[first:last])
        spoken.append(said)
        cells += f'<div>{picture}<p><span class="n">{i}.</span> {said}</p></div>'
    assert ' '.join(spoken) == ' '.join(paras), title  # every word of the script has a picture
    words = len(' '.join(paras).split())
    chars = len('\n\n'.join(paras))
    body += (f'<section class="p"><h1>{title}</h1><p class="m">Rösten: Malin · omkring {round(words / 2.4)} sekunder · '
             f'{chars} tecken · svenska och engelska undertexter</p><div class="g">{cells}</div></section>')
page('storyboard', css, body)

# ---------- The site, wide and narrow, and the small changes ----------
SV = {'f': 'Se hur du gör',
      'g': 'Fyra korta filmer visar hela vägen, från första mejlet till publicerad text. Guiden har alla detaljer och går att skriva ut.',
      'k': ['Så kommer du med', 'Så skriver du', 'Så skickar du in', 'Efter beslutet'],
      'o': 'Öppna guiden (PDF, 4 MB)',
      'q': 'Filmerna har svenska och engelska undertexter. Rösten är gjord med AI. Filmerna och guiden visar hur det såg ut den 1 januari 2027.'}
EN = {'f': 'See how it works',
      'g': 'Four short films show the whole way, from the first e-mail to a published text. The guide has all the details and can be printed.',
      'k': ['How to join', 'How to write', 'How to submit', 'After the decision'],
      'o': 'Open the guide in Swedish (PDF, 4 MB)',
      'q': 'The films are in Swedish with English subtitles, and the guide is in Swedish. The voice is made with AI. The films and the guide show how it looked on 1 January 2027.'}


def films_block(t, width):
    pics = [('05-mina-texter-tom', 0, 0), ('11-klar', 10, 90), ('12-inskickad', 10, 80), ('17-returnerad', 10, 90)]
    cells = ''
    for i, ((name, x, y), title, seconds) in enumerate(zip(pics, t['k'], [51, 50, 45, 44]), 1):
        cells += (f'<div class="f"><div class="po">{crop(name, x, y, 640, 360, width, "px")}<span class="pl">▶</span></div>'
                  f'<b>{i}. {title}</b><small>0:{seconds}</small></div>')
    return (f'<section class="fs"><h2>{t["f"]}</h2><p>{t["g"]}</p><div class="fg">{cells}</div>'
            f'<a>{t["o"]}</a><p class="q">{t["q"]}</p></section>')


css = """@page{size:1280px 1660px;margin:0} .s{break-after:page;width:1280px;height:1660px;overflow:hidden}
header{background:#111;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:24px 34px;font-weight:700;font-size:15px}
header svg{height:38px;width:auto} nav{display:flex;gap:16px}
main{padding:56px 72px} h1{font-size:72px;font-weight:900;letter-spacing:-.03em;line-height:.98;max-width:640px}
main>p{font-size:18px;font-weight:500;line-height:1.4;max-width:640px;margin-top:14px}
.how{background:#f4f2ef;padding:28px;max-width:640px;margin-top:40px;display:flex;flex-direction:column;gap:14px}
h2{font-size:30px;font-weight:900;letter-spacing:-.01em} .how p,.fs p{font-size:18px;font-weight:500;line-height:1.4}
a{font-size:18px;font-weight:800;text-decoration:underline #ff8200 3px;text-underline-offset:4px;align-self:flex-start}
.fs{margin-top:48px;display:flex;flex-direction:column;gap:14px} .fs>p{max-width:640px}
.fg{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin:10px 0} .f b{display:block;font-size:18px;font-weight:800;margin-top:10px}
.f small{font-size:15px;font-weight:600;color:#3a3a3a} .po{position:relative}
.pl{position:absolute;left:12px;bottom:12px;background:#111;color:#fff;width:48px;height:48px;display:grid;place-items:center;font-size:18px}
.fs .q{font-size:15px;color:#3a3a3a}
.n{display:grid;grid-template-columns:375px 1fr;gap:60px;padding:40px} .ph{width:375px;border:2px solid #111;height:1560px;overflow:hidden}
.ph .fs{margin:0;padding:24px 14px} .ph .fg{grid-template-columns:1fr}
.k{font-size:15px;font-weight:800;margin-bottom:10px;color:#8a3a00} .box{margin-bottom:34px} .box p{font-size:17px;line-height:1.45;font-weight:500}
.box .in{border:2px solid #111;padding:10px 12px;height:48px;font-size:16px;font-weight:500} .box small{font-size:14px;color:#595959;font-weight:500}
.box .l{font-weight:800;font-size:16px;margin-bottom:6px} .ml{border:1px solid #111;padding:18px} .ml p{font-size:15px;margin-bottom:10px} mark{background:#ffe0bf}"""
menu = ''.join(f'<span>{x}</span>' for x in ['POLITIK', 'EU', 'SVERIGE', 'ANALYS', 'DEBATT', 'IDÉER', 'SKRIBENTER'])
wide = f"""<div class="s"><header>{MARK}<nav>{menu}</nav><span>SV | EN</span></header><main>
<h1>Saknar du socialliberala röster i debatten?</h1>
<p>Det gör vi också. Därför söker vi fler som vill skriva för Torgny, om politik, idéer och Europa.</p>
<p><mark>Skriv en krönika, en analys, en intervju eller en förklaring av något som händer just nu,</mark> på svenska eller engelska. Du behöver inte ha skrivit för en tidning förut. Det viktiga är att du har något att säga och goda argument för det.</p>
<div class="how"><h2>Så går det till</h2>
<p>Mejla oss din idé eller en färdig text. Redaktionen läser allt som kommer in och bestämmer vad som publiceras. Åsikterna i texten är dina egna.</p>
<p><mark>Vill vi att du skriver för oss får du en inbjudan med en länk. Du väljer ett lösenord, godkänner <u>villkoren</u> och skriver sedan i Torgnys eget verktyg. Där skickar du också in texten och ser vad redaktionen svarar.</mark></p>
<p>Torgny kan i dag inte betala för texter.</p><a>Skriv till redaktionen</a></div>{films_block(SV, 268)}</main></div>"""
rest = f"""<div class="s n"><div class="ph">{films_block(EN, 343)}</div><div>
<div class="box"><div class="k">I verktyget: gränserna syns direkt</div><div class="l">Rubrik</div><div class="in">Biblioteket är mer än böcker</div><small><mark>Högst 300 tecken.</mark></small></div>
<div class="box"><div class="l">Huvudbild</div><div class="in">Välj fil</div><small>JPEG, PNG eller WebP, högst 10 MB. <mark>Högst 50 bilder i en text, och 100 uppladdade bilder per dygn.</mark></small></div>
<div class="box"><div class="k">I verktyget: tom lista</div><p>Du har inga texter än.</p><p><b>Skriv din första text</b></p><p><mark>Ny här? Se filmerna och läs guiden (öppnas i en ny flik)</mark></p></div>
<div class="box"><div class="k">I verktyget: längst ner på varje sida</div><p><b>Villkor för skribenter &nbsp; Integritetspolicy &nbsp; Kontakt &nbsp; <mark>Guide för skribenter</mark></b></p></div>
<div class="box"><div class="k">I inbjudan</div><div class="ml"><p>… Länken fungerar i 7 dagar och kan användas en gång. Fungerar den inte, svara på det här mejlet så skickar vi en ny.</p>
<p><mark>Så går det till, i fyra korta filmer och en guide: https://torgnymagasin.se/skribenter</mark></p><p>Villkoren för skribenter: https://torgnymagasin.se/skribentvillkor</p></div></div>
<div class="box"><div class="k">Samma ord i mejlen som i verktyget</div><div class="ml"><p>Redaktionen har <mark>avböjt</mark> din text. Det finns en kommentar till beslutet i Torgnys verktyg.</p>
<p>Din text är <mark>schemalagd</mark>. Den publiceras i Torgny den 15 januari 2027 kl. 08:00, svensk tid.</p></div></div>
</div></div>"""
page('site', css, wide + rest)
