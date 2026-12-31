"""Writes the mockups in project/. Run: python3 build.py"""
import json, os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'project')
LOGO = '/_blob/060b5ceb54116333d0ec66a285502c37'
INK, PAPER, MUTED, ACC, NOTE, META, SOFT = '#111111', '#ffffff', '#f4f2ef', '#ff8200', '#8a3a00', '#595959', '#edeae6'

def btn(t, look='secondary', extra=''):
    c = {'primary': f'background:{INK};color:{PAPER}', 'secondary': f'background:{PAPER};color:{INK}'}[look]
    return f'<button type="button" style="min-height:44px;padding:6px 16px;border:2px solid {INK};font-family:inherit;font-size:16px;font-weight:700;line-height:1.4;{c};{extra}">{t}</button>'

def badge(t, kind='line'):
    c = {'line': f'background:{PAPER};border:2px solid {INK}', 'fill': f'background:{INK};color:{PAPER};border:2px solid {INK}',
         'muted': f'background:{MUTED};border:2px solid {INK}', 'dash': f'background:{MUTED};border:2px dashed {INK}',
         'acc': f'background:{PAPER};border:2px solid {ACC}'}[kind]
    return f'<span style="{c};padding:2px 8px;font-size:15px;font-weight:800;white-space:nowrap">{t}</span>'

n = 0
def field(label, value='', hint='', kind='input', err='', rows=3, opts=None, typ='text'):
    global n; n += 1; i = f'f{n}'
    st = f'width:100%;box-sizing:border-box;border:2px solid {INK};background:{PAPER};color:{INK};font-family:inherit;font-size:16px;font-weight:500;padding:9px 12px'
    if kind == 'input': c = f'<input id="{i}" type="{typ}" value="{value}" style="{st};height:44px">'
    elif kind == 'area': c = f'<textarea id="{i}" rows="{rows}" style="{st};line-height:1.5">{value}</textarea>'
    else: c = f'<select id="{i}" style="{st};height:44px">' + ''.join(f'<option>{o}</option>' for o in (opts or [value])) + '</select>'
    e = f'<span style="font-size:15px;font-weight:700;color:{NOTE}">{err}</span>' if err else ''
    h = f'<span style="font-size:15px;color:{META}">{hint}</span>' if hint else ''
    return f'<div style="display:flex;flex-direction:column;gap:6px;min-width:0"><label for="{i}" style="font-size:16px;font-weight:800">{label}</label>{c}{e}{h}</div>'

def h1(t): return f'<h1 style="margin:0;font-size:32px;line-height:1.2;font-weight:900;letter-spacing:-0.01em">{t}</h1>'
def h2(t): return f'<h2 style="margin:0;font-size:22px;line-height:1.2;font-weight:900">{t}</h2>'
def p(t, extra=''): return f'<p style="margin:0;font-size:17px;line-height:1.45;{extra}">{t}</p>'
def meta(t): return f'<p style="margin:0;font-size:15px;line-height:1.4;color:{META}">{t}</p>'
def link(t, extra=''): return f'<a href="#" style="color:{INK};font-weight:700;text-decoration-color:{ACC};text-decoration-thickness:2px;text-underline-offset:4px;{extra}">{t}</a>'
def col(*a, gap=18, extra=''): return f'<div style="display:flex;flex-direction:column;gap:{gap}px;min-width:0;{extra}">' + ''.join(a) + '</div>'
def row(*a, gap=12, extra=''): return f'<div style="display:flex;flex-wrap:wrap;align-items:center;gap:{gap}px;{extra}">' + ''.join(a) + '</div>'
def frow(*a, extra=''): return f'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:16px;align-items:start;{extra}">' + ''.join(a) + '</div>'
def box(*a, gap=14, extra=''): return f'<section style="border:2px solid {INK};padding:18px;display:flex;flex-direction:column;gap:{gap}px;{extra}">' + ''.join(a) + '</section>'
def msg(t, kind='info'):
    c = f'border:2px solid {NOTE}' if kind == 'error' else f'background:{MUTED}'
    return f'<div role="{"alert" if kind=="error" else "status"}" style="{c};padding:14px;font-size:16px;line-height:1.45;font-weight:600">{t}</div>'

def nav(items, on):
    out = ''
    for t in items:
        cur = f' aria-current="page"' if t == on else ''
        deco = f'text-decoration:underline;text-decoration-color:{ACC};text-decoration-thickness:3px;text-underline-offset:8px' if t == on else 'text-decoration:none'
        num = ''
        lab = t
        if t == 'Inkommet': num = f' <span style="background:{ACC};color:{INK};font-weight:800;padding:1px 8px;margin-left:6px">3</span>'
        out += f'<a href="#"{cur} style="display:inline-flex;align-items:center;min-height:44px;color:{PAPER};font-weight:700;{deco}">{lab}</a>' + (num and f'<span style="display:inline-flex;align-items:center;margin-left:-14px;color:{PAPER}">{num}</span>')
    return out

def header(who=None, on='', editor=False, lang='sv'):
    sv = lang == 'sv'
    items = ['Artiklar', 'Inkommet', 'Analyser', 'Anmälningar', 'Skribenter', 'Partier'] if editor else (['Mina texter'] if sv else ['My texts'])
    new = ('Ny artikel' if editor else 'Ny text') if sv else 'New text'
    mid = (f'<nav aria-label="{"Meny" if sv else "Menu"}" style="display:flex;flex-wrap:wrap;gap:0 20px">{nav(items, on)}</nav>'
           f'<a href="#" style="display:inline-flex;align-items:center;min-height:44px;padding:0 16px;background:{ACC};color:{INK};font-weight:800;text-decoration:none">+&nbsp;{new}</a>') if who else ''
    end = f'<span style="font-size:15px">{"Inloggad som" if sv else "Signed in as"} {who}</span><button type="button" style="min-height:44px;padding:0 14px;border:2px solid {PAPER};background:transparent;color:{PAPER};font-family:inherit;font-size:16px;font-weight:700">{"Logga ut" if sv else "Sign out"}</button>' if who else ''
    return (f'<header style="background:{INK};color:{PAPER};padding:10px clamp(16px,2vw,24px);display:flex;flex-wrap:wrap;align-items:center;gap:4px 20px">'
      f'<span style="display:flex;align-items:center;gap:12px"><img src="{LOGO}" alt="Torgny" style="height:34px;width:auto"><span style="font-size:15px;font-weight:800">{"Redaktion" if sv else "Editorial"}</span></span>{mid}'
      f'<span style="margin-left:auto;display:flex;flex-wrap:wrap;align-items:center;gap:4px 18px"><a href="#" style="color:{PAPER};font-weight:700;text-decoration:none;min-height:44px;display:inline-flex;align-items:center">{"Till webbplatsen" if sv else "To the site"}</a><a href="#" lang="{"en" if sv else "sv"}" style="color:{PAPER};font-weight:700;min-height:44px;display:inline-flex;align-items:center">{"English" if sv else "Svenska"}</a>{end}</span></header>')

def foot(lang='sv'):
    a, b, c = ('Villkor för skribenter', 'Integritetspolicy', 'Kontakta Torgny') if lang == 'sv' else ('Terms for contributors', 'Privacy policy', 'Contact Torgny')
    return f'<footer style="margin-top:auto;border-top:1px solid #d8d8d8;padding:14px clamp(16px,2vw,24px);display:flex;flex-wrap:wrap;gap:8px 24px;font-size:15px">{link(a)}{link(b)}{link(c)}</footer>'

def page(name, title, body, w, h, lang='sv', page_=True):
    root = f'min-height:{h}px;' + ('' if page_ else f'width:{w}px;')
    src = f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800;900&amp;display=swap" rel="stylesheet">
<style>
body{{margin:0}}
a{{color:#111111}}
</style>
</helmet>
<div style="{root}box-sizing:border-box;background:{PAPER};color:{INK};font-family:Archivo,system-ui,sans-serif;font-size:16px;font-weight:500;line-height:1.4;display:flex;flex-direction:column">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
    open(os.path.join(OUT, name), 'w').write(src)

def main(*a, narrow=0, gap=24, pad='28px 24px'):
    mw = f'max-width:{narrow}px;margin:0 auto;' if narrow else ''
    return f'<main style="box-sizing:border-box;width:100%;padding:{pad};{mw}display:flex;flex-direction:column;gap:{gap}px">' + ''.join(a) + '</main>'

def dialog(title, *a):
    return (f'<div style="flex:1;background:rgb(17 17 17 / 60%);display:flex;align-items:center;justify-content:center;padding:16px"><div role="dialog" aria-modal="true" aria-label="{title}" style="box-sizing:border-box;width:100%;max-width:560px;background:{PAPER};border:2px solid {INK};padding:28px;display:flex;flex-direction:column;gap:18px">'
            f'<h2 style="margin:0;font-size:26px;line-height:1.1;font-weight:900">{title}</h2>' + ''.join(a) + '</div></div>')

def listrow(head, sub, state, right='', lang='sv'):
    return (f'<li style="display:flex;flex-wrap:wrap;align-items:center;gap:10px 20px;padding:16px;border-bottom:1px solid {SOFT}">'
            f'<div style="flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:5px"><a href="#" lang="{lang}" style="font-size:21px;line-height:1.3;font-weight:900;color:{INK};text-decoration-color:{ACC};text-decoration-thickness:2px;text-underline-offset:4px">{head}</a>{sub}</div>{state}{right}</li>')
def lst(*a): return '<ul style="margin:0;padding:0;list-style:none;border:1px solid #d8d8d8">' + ''.join(a) + '</ul>'

B = {}
def add(name, title, body, w, h, **k):
    page(name, title, body, w, h, **k); B[name] = (title, w, h)

KARIN, ELIAS = 'Karin Holm', 'Elias Berg'
HEAD = 'Därför behöver småkommunerna en egen röst'
STAND = 'När besluten flyttar till regionen försvinner också insynen. Det går att ändra.'
BODY = 'I vår kommun bor 6 200 personer. När vårdcentralen skulle slås ihop med grannkommunens fick vi veta det av en lapp på dörren.\n\n## Vem frågade vi?\n\nIngen, visade det sig. Beslutet hade fattats fyra månader tidigare.'

# 1 my texts
add('Main.dc.html', 'Mina texter', header(KARIN, 'Mina texter') + main(
    row(h1('Mina texter'), meta('6 texter')),
    msg('”Landsbygdens tåg” är inte längre publicerad. Den är ditt utkast igen. ' + link('Öppna texten')),
    lst(
     listrow(HEAD, meta('Svenska · Returnerad i dag kl. 09.12') + p('En redaktör har skrivit en kommentar och ändrat i texten.', 'font-size:16px;font-weight:600'), badge('Returnerad', 'acc')),
     listrow('Landsbygdens tåg', meta('Svenska · Avpublicerad i går kl. 16.40'), badge('Utkast')),
     listrow('What Brussels gets right about small towns', meta('Engelska · Inskickad 28 december kl. 14.05'), badge('Väntar', 'muted'), lang='en'),
     listrow('Byskolan är ingen utgift', meta('Svenska · Publiceras 2 januari kl. 07.00'), badge('Schemalagd', 'muted')),
     listrow('Vem äger skogen?', meta('Svenska · Publicerad 12 december · ') .replace('</p>', link('Läs på webbplatsen', 'font-size:15px') + '</p>'), badge('Publicerad', 'fill')),
     listrow('Bensinskatten, igen', meta('Svenska · Avböjd 3 december · Raderas 3 december 2027'), badge('Avböjd', 'dash')))
    ) + foot(), 1280, 860)

# 2 returned text
def writer(pre='Föreslå '):
    f, s = (pre + 'format').capitalize(), (pre + 'sektion').capitalize()
    return (col(frow(field('Språk', 'Svenska', kind='select'), field(f, 'Krönika', kind='select'), field(s, 'Politik', kind='select')),
        field('Rubrik', HEAD), field('Ingress', STAND, kind='area', rows=2),
        col(row(*[btn(x, extra='padding:4px 12px') for x in ['Mellanrubrik', 'Citat', '<b>Fet</b>', '<i>Kursiv</i>', 'Länk', 'Lista', 'Bild']], gap=6),
            field('Text', BODY, 'En tom rad mellan styckena.', 'area', rows=11), gap=8), gap=20, extra='flex:999 1 560px'))
PIC = f'<div data-picture-slot style="width:100%;box-sizing:border-box;aspect-ratio:16/9;background:{MUTED};border:1px solid #d8d8d8;display:flex;align-items:center;justify-content:center;font-size:15px;color:{META}">Karins bild: torget i december</div>'
add('Write.dc.html', 'Skriv: en returnerad text', header(KARIN, 'Mina texter') + main(
    row(h1('Redigera text'), badge('Returnerad', 'acc'), meta('Senast sparad i dag kl. 09.12 av redaktionen')),
    box(h2('Kommentar från redaktionen'), p('Stark text! Berätta vem som fattade beslutet, och när. Jag har kortat ingressen.'),
        meta('I dag kl. 09.12. Redaktören har också ändrat i texten. Ändringarna finns i texten nedan.'), extra=f'border-color:{ACC}'),
    row(writer(), col(
        box(h2('Klar?'), row(btn('Skicka in', 'primary'), btn('Spara'), btn('Förhandsgranska')), meta('Du har ändringar som inte är sparade. ”Skicka in” sparar dem också.'),
            p('En redaktör läser texten och kan ändra i den innan den publiceras.', 'font-size:16px')),
        box(h2('Huvudbild'), PIC, field('Beskriv bilden', 'Tomt torg med snö och en stängd vårdcentral', 'För den som inte kan se den. Krävs.', 'area', rows=2), field('Vem tog bilden?', 'Karin Holm'), row(btn('Byt bild'), btn('Ta bort')),
            meta('JPEG, PNG eller WebP, högst 10 MB. Ingen annan än du och redaktionen kan se bilden förrän texten är publicerad.')),
        row(btn('Radera texten')), gap=20, extra='flex:1 1 330px'), gap=28, extra='align-items:flex-start')) + foot(), 1280, 1390)

# 3 submit problems + mobile waiting
add('MobileWaiting.dc.html', 'Mobil: texten väntar', header(KARIN, 'Mina texter') + main(
    link('Till mina texter'), msg('Texten är inskickad. Du får ett mejl när en redaktör har bestämt.'),
    badge('Väntar', 'muted').replace('white-space:nowrap', 'white-space:nowrap;align-self:flex-start'),
    f'<h1 style="margin:0;font-size:32px;line-height:1.05;font-weight:900">{HEAD}</h1>', p(STAND, 'font-weight:600'), meta('Svenska · Krönika · Inskickad i dag kl. 10.30'), PIC,
    p('I vår kommun bor 6 200 personer. När vårdcentralen skulle slås ihop med grannkommunens fick vi veta det av en lapp på dörren.'),
    box(h2('Vill du ändra något?'), p('Ta tillbaka texten så blir den ditt utkast igen. Det går tills en redaktör har bestämt.', 'font-size:16px'), btn('Ta tillbaka texten')), gap=16, pad='20px 16px') + foot(), 390, 1240, page_=False)

add('MobileProblems.dc.html', 'Mobil: något saknas', header(KARIN, 'Mina texter') + main(
    h1('Ny text'),
    msg('<strong style="font-weight:900">Det här behöver rättas:</strong><br>' + link('Skriv en ingress.') + '<br>' + link('Beskriv huvudbilden.') + '<br><span style="font-weight:500">Texten är sparad som utkast, men inte inskickad.</span>', 'error'),
    field('Språk', 'Svenska', kind='select'), field('Rubrik', 'Byn som byggde sin egen fiber'), field('Ingress', '', kind='area', rows=2, err='Skriv en ingress.'), PIC.replace('Karins bild: torget i december', 'Bilden du valde'),
    field('Beskriv bilden', '', 'För den som inte kan se den. Krävs.', err='Beskriv huvudbilden.'),
    row(btn('Skicka in', 'primary'), btn('Spara')), gap=16, pad='20px 16px') + foot(), 390, 1240, page_=False)

# 4 way in
add('MobilePassword.dc.html', 'Mobil: välj lösenord', header() + main(
    h1('Välkommen till Torgny'), p('Du är inbjuden att skriva för Torgny med adressen karin@example.org. Välj ett lösenord så är du klar.'),
    field('Lösenord', '', 'Minst 12 tecken.', typ='password'), row(btn('Spara och fortsätt', 'primary'), btn('Visa lösenordet')),
    meta('Använder du samma adress i Fulcrum gäller lösenordet där också.'), gap=18, pad='28px 16px'), 390, 730, page_=False)
add('MobileLink.dc.html', 'Mobil: länken fungerar inte', header() + main(
    h1('Länken fungerar inte längre'), p('Den kan vara använd eller för gammal, eller så har du fått en nyare.'),
    box(h2('Du är inbjuden men har inte varit inne'), p('Skriv till redaktionen så skickar vi en ny inbjudan: ' + link('redaktionen@example.org') + '.', 'font-size:16px')),
    box(h2('Du har redan ett konto'), field('E-post', '', typ='email'), btn('Skicka en ny länk')), gap=18, pad='28px 16px'), 390, 730, page_=False)
add('MobileForgot.dc.html', 'Mobil: glömt lösenordet', header() + main(
    h1('Glömt lösenordet?'), msg('Om adressen har tillgång till Torgny har vi skickat ett mejl med en länk. Titta i skräpposten också.'),
    field('E-post', 'karin@example.org', typ='email'), btn('Skicka en ny länk', extra='align-self:flex-start'),
    meta('Inget mejl efter en stund? Skriv till redaktionen@example.org. Det nya lösenordet gäller även i Fulcrum, om du använder samma adress där.'), link('Till inloggningen'), gap=18, pad='28px 16px'), 390, 730, page_=False)
add('TermsEnglish.dc.html', 'Villkoren vid första inloggningen (engelska)', header('Alex Moore', '', lang='en').replace('+&nbsp;New text', '').replace(f'padding:0 16px;background:{ACC}', 'display:none;background:none').replace('My texts', '') + main(
    h1('Before you write'), p('These are the terms for writing for Torgny. You accept them once, and again if we make an important change.'),
    box(*[p(f'<strong style="font-weight:800">{a}</strong> {b}', 'font-size:16px') for a, b in [
      ('An editor decides.', 'An editor chooses what is published, and may change anything in your text, its headline and its pictures without asking you first.'),
      ('Your real name.', 'Your text is published under your real name, with a public profile that an editor writes.'),
      ('Your own work.', 'You have written the text yourself and have the right to use the pictures.'),
      ('How Torgny may use it.', '[To be settled with the lawyer.]'),
      ('No payment.', 'Torgny does not pay for texts today.'),
      ('If you stop.', 'Published texts stay, with your name and profile. Unpublished texts are deleted after 30 days. A text that has once been public is kept until an administrator deletes it.')]],
      p(link('Read the terms in full') + ' · Version 1, [date]', 'font-size:16px')),
    row(btn('I accept the terms', 'primary'), btn('Sign out')), meta('The wording is a draft. A lawyer checks it before anything goes live.'), narrow=760) + foot('en'), 1280, 820, lang='en')

# 5 editor: inbox
def irow(h, who, when, extra='', lang='sv', l='Svenska'):
    return listrow(h, row(meta(f'{who} · {l} · Inskickad {when}'), extra), '', lang=lang)
add('Inbox.dc.html', 'Redaktör: Inkommet', header(ELIAS, 'Inkommet', True) + main(
    row(h1('Inkommet'), meta('3 texter väntar på beslut, den äldsta först')),
    lst(irow('What Brussels gets right about small towns', KARIN, '28 december kl. 14.05', lang='en', l='Engelska'),
        irow('Tre frågor om fisket i Östersjön', 'Nils Åker', '29 december kl. 08.20', badge('Profil saknas', 'acc')),
        irow(HEAD, KARIN, 'i dag kl. 10.30', badge('Inskickad igen', 'acc'))),
    col(h2('Inte längre här'), meta('Texter som har returnerats, tagits tillbaka eller avböjts. Du kan se besluten, men inte vad skribenten skriver nu.'),
      '<ul style="margin:0;padding:0;list-style:none;border:1px solid #d8d8d8">' + ''.join(
        f'<li style="display:flex;flex-wrap:wrap;gap:6px 20px;align-items:center;padding:14px 16px;border-bottom:1px solid {SOFT}"><span style="flex:1 1 320px;display:flex;flex-direction:column;gap:4px"><strong style="font-size:18px;font-weight:800">{a}</strong>{meta(b)}</span>{badge(c, k)}{btn("Visa besluten")}</li>'
        for a, b, c, k in [('Ett ja till kärnkraft', 'Nils Åker · Returnerad 27 december av Elias Berg', 'Returnerad', 'acc'), ('Vad är ett bygdegårdsmöte?', 'Karin Holm · Tillbakatagen 22 december', 'Tillbakatagen', 'line'), ('Bensinskatten, igen', 'Karin Holm · Avböjd 3 december av Amira Lind', 'Avböjd', 'dash')]) + '</ul>', gap=12)), 1280, 900)

# 6 editor: decide
add('Decide.dc.html', 'Redaktör: läs, ändra och bestäm', header(ELIAS, 'Inkommet', True) + main(
    link('Till inkomna texter'), row(h1('Inskickad text'), badge('Väntar', 'muted'), meta(f'{KARIN} · Inskickad i dag kl. 10.30 · Sparad kl. 10.41 av Elias Berg')),
    row(writer(''), col(
        box(h2('Beslut'), row(btn('Publicera nu', 'primary'), btn('Välj tid')), row(btn('Returnera'), btn('Avböj')),
            meta('Karin får ett mejl när du har bestämt. Mejlet innehåller inte din kommentar.'), f'<hr style="border:0;border-top:1px solid #d8d8d8;width:100%;margin:0">', row(btn('Spara'), btn('Förhandsgranska')), meta('Allt är sparat. Skribenten ser inte ändringarna medan texten väntar.')),
        box(h2('Skribent'), p(f'<strong style="font-weight:800">{KARIN}</strong>', 'font-size:16px'), meta('Publiceras med etiketten SKRIBENT. Namn och etikett kan inte ändras.'), row(badge('Profil klar', 'line'), link('Ändra profilen'))),
        box(h2('Tidigare beslut'), p('Returnerad i dag kl. 09.12 av Elias Berg', 'font-size:16px;font-weight:700'), p('”Stark text! Berätta vem som fattade beslutet, och när. Jag har kortat ingressen.”', 'font-size:16px')),
        box(row(h2('Detaljer'), '<span aria-hidden="true" style="margin-left:auto;font-size:24px;font-weight:900">+</span>'), meta('Krönika · Politik · darfor-behover-smakommunerna-en-egen-rost')), gap=20, extra='flex:1 1 330px'), gap=28, extra='align-items:flex-start')), 1280, 1220)

add('ReturnDialog.dc.html', 'Dialog: returnera', dialog('Returnera texten?',
    p(f'”{HEAD}” går tillbaka till Karin Holm, som kan ändra och skicka in den igen.'), msg('Dina sparade ändringar följer med i texten.'),
    field('Kommentar till skribenten', '', 'Karin läser den i verktyget, inte i mejlet.', 'area', rows=4, err='Skriv en kommentar.'), row(btn('Avbryt'), btn('Returnera', 'primary'))), 640, 620, page_=False)
add('DeclineDialog.dc.html', 'Dialog: avböj', dialog('Avböja texten?',
    p('Beslutet är slutligt. Texten kan inte ändras eller skickas in igen, och raderas efter 12 månader.'), msg('Du har ändrat i texten. Karin Holm ser den med dina ändringar.'),
    field('Kommentar till skribenten', 'Tack för texten. Vi har nyligen publicerat två om samma fråga.', 'Krävs. Skribenten läser den i verktyget.', 'area', rows=4), row(btn('Avbryt'), btn('Avböj', 'primary'))), 640, 620, page_=False)
add('LateDialog.dc.html', 'Någon hann före', main(h2('När någon hann före'),
    msg('<strong style="font-weight:900">Ditt beslut gäller inte.</strong><br>Karin Holm tog tillbaka texten kl. 10.52. Den är ett utkast igen, och det du sparade före dess finns i den. <br><br>' + btn('Till inkomna texter'), 'error'),
    msg('<strong style="font-weight:900">Texten kunde inte tas tillbaka.</strong><br>En redaktör publicerade den kl. 10.51. Du kan läsa den på webbplatsen.<br><br>' + btn('Läs på webbplatsen'), 'error'),
    meta('Överst: redaktörens sida. Nederst: skribentens.')), 640, 620, page_=False)

# 7 contributors
def person(name, role, when, state, k, acts):
    return f'<li style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));align-items:center;gap:10px 20px;padding:16px;border-bottom:1px solid {SOFT}"><span style="display:flex;flex-direction:column;gap:3px"><strong style="font-size:21px;font-weight:900">{name}</strong>{meta(role)}</span><span style="display:flex;flex-direction:column;align-items:flex-start;gap:4px">{badge(state, k)}{meta(when)}</span><span style="display:flex;flex-wrap:wrap;gap:8px">{acts}</span></li>'
add('Contributors.dc.html', 'Redaktör: Skribenter', header(ELIAS, 'Skribenter', True) + main(
    row(h1('Skribenter'), f'<span style="margin-left:auto;display:flex;flex-wrap:wrap;gap:10px">{btn("Lägg till skribent")}{btn("Bjud in skribent", "primary")}</span>'),
    p('En ny skribents profil syns för läsarna först när den första texten publiceras. Andra ändringar syns så fort de sparas.'),
    msg('Inbjudan är skickad till Sam Dahl.'),
    frow(field('Sök namn', typ='search'), field('Tillgång', kind='select', opts=['Alla', 'Aktiv', 'Inbjuden', 'Borttagen', 'Utan konto']), extra='border:1px solid #d8d8d8;padding:16px'),
    '<ul style="margin:0;padding:0;list-style:none;border:1px solid #d8d8d8">' + ''.join([
      person(KARIN, 'Skriver om landsbygd · Profilen är publik', 'Sedan 2 december', 'Aktiv', 'fill', btn('Ändra profil') + btn('Ta bort tillgång')),
      person('Nils Åker', 'Profil saknas · Syns inte för läsarna', 'Sedan 20 december', 'Aktiv', 'fill', btn('Skriv profil') + btn('Ta bort tillgång')),
      person('Sam Dahl', 'Profilen är klar men syns inte än', 'Skickad i dag kl. 11.02', 'Inbjuden', 'muted', btn('Ändra profil') + btn('Skicka igen') + btn('Ta bort tillgång')),
      person('Eva Lund', 'Statsvetare · Profilen är publik', 'Sedan 14 november', 'Borttagen', 'dash', btn('Ändra profil') + btn('Ge tillbaka tillgång')),
      person('Torgnys redaktion', 'Redaktionen · Profilen är publik', '', 'Utan konto', 'line', btn('Ändra profil'))]) + '</ul>'), 1280, 960)
add('InviteDialog.dc.html', 'Dialog: bjud in', dialog('Bjud in skribent',
    field('Namn', 'Sam Dahl', 'Visas som byline.'), field('E-post', 'sam@example.org', typ='email'), field('Språk i mejlen', kind='select', opts=['Svenska', 'Engelska']),
    field('Profil', kind='select', opts=['Ny profil, skrivs senare', 'Koppla till en profil som finns']),
    meta('Sam får ett mejl med en länk för att komma in. Adressen visas aldrig för läsarna.'), row(btn('Avbryt'), btn('Skicka inbjudan', 'primary'))), 640, 720, page_=False)
add('InviteBack.dc.html', 'Dialog: adressen är känd', dialog('Bjud in skribent',
    field('Namn', 'Eva Lund'), field('E-post', 'eva@example.org', typ='email', err='Eva Lund har adressen. Tillgången togs bort 14 november.'),
    msg('Ingen ny inbjudan behövs. Om du ger tillbaka tillgången kan Eva logga in som förut. De opublicerade texterna är raderade.'), row(btn('Avbryt'), btn('Ge tillbaka tillgång', 'primary'))), 640, 720, page_=False)
add('RemoveDialog.dc.html', 'Dialog: ta bort tillgång', dialog('Ta bort tillgången för Karin Holm?',
    '<ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;font-size:17px;line-height:1.4"><li>Karin kan inte längre logga in här. Det gäller direkt.</li><li><strong>1 text som väntar</strong> tas tillbaka.</li><li><strong>3 opublicerade texter</strong> raderas 29 januari 2027, om du inte ger tillbaka tillgången före dess.</li><li><strong>1 text som har varit publicerad</strong> blir kvar hos redaktionen.</li><li><strong>1 publicerad</strong> och <strong>1 schemalagd</strong> text påverkas inte. Namn och profil finns kvar.</li></ul>',
    row(btn('Avbryt'), btn('Ta bort tillgången', 'primary'))), 640, 720, page_=False)

add('ProfileDialog.dc.html', 'Dialog: profil som inte syns än', dialog('Ändra Sam Dahl', msg('Profilen syns för läsarna först när skribentens första text publiceras.'),
    field('Namn', 'Sam Dahl'), field('Roll', 'Skriver om skog och klimat'), field('Presentation', 'Sam Dahl är skogsbrukare i Jämtland.', kind='area', rows=3), field('Ämnen', 'Skog, klimat'),
    row(btn('Avbryt'), btn('Spara', 'primary')), meta('När profilen är publik säger rutan och knappen som i dag: ”Spara och visa för läsarna”.')), 640, 760, page_=False)
add('CancelTime.dc.html', 'Dialog: ta bort tiden', dialog('Ta bort tiden?', p('”Byskolan är ingen utgift” publiceras inte 2 januari kl. 07.00. Texten blir skribentens utkast igen, och Karin Holm får ett mejl.'), row(btn('Avbryt'), btn('Ta bort tiden', 'primary'))), 640, 400, page_=False)
add('TakenDown.dc.html', 'Redaktör: avpublicerad text', header(ELIAS, 'Artiklar', True) + main(
    lst(listrow('Landsbygdens tåg', row(meta('Karin Holm · Svenska · Avpublicerad i går kl. 16.40'), badge('Hos skribenten, inte ändrad', 'acc')), badge('Utkast')),
        listrow('Fler bönder i riksdagen', row(meta('Nils Åker · Svenska · Avpublicerad 20 december'), badge('Skribenten arbetar med texten', 'acc')), badge('Utkast'))),
    frow(box(h2('Landsbygdens tåg'), p('Karin Holm har inte ändrat texten sedan den avpublicerades. Du kan ändra i den och publicera den igen.', 'font-size:16px'), row(btn('Publicera igen', 'primary'), btn('Välj tid'), btn('Spara'), btn('Förhandsgranska')), meta('Panelen bredvid texten. Sidan ser annars ut som för en inskickad text.')),
         box(h2('Fler bönder i riksdagen'), p('Nils Åker arbetar med texten. Du kan läsa den när den har skickats in igen.', 'font-size:16px'), p('<strong style="font-weight:800">Tidigare beslut</strong><br>Avpublicerad 20 december av Amira Lind<br>Publicerad 11 december av Elias Berg', 'font-size:16px'), row(btn('Till artiklarna'), btn('Radera permanent')), meta('Hela sidan. Bara administratörer ser ”Radera permanent”.')))), 1280, 680)

rows = [('Skribenten: texter', ['Main.dc.html', 'Write.dc.html', 'MobileWaiting.dc.html', 'MobileProblems.dc.html']),
        ('Skribenten: komma in', ['MobilePassword.dc.html', 'MobileLink.dc.html', 'MobileForgot.dc.html', 'TermsEnglish.dc.html']),
        ('Redaktören: inkomna texter', ['Inbox.dc.html', 'Decide.dc.html', 'ReturnDialog.dc.html', 'DeclineDialog.dc.html', 'LateDialog.dc.html', 'TakenDown.dc.html', 'CancelTime.dc.html']),
        ('Redaktören: skribenter', ['Contributors.dc.html', 'InviteDialog.dc.html', 'InviteBack.dc.html', 'RemoveDialog.dc.html', 'ProfileDialog.dc.html'])]
boards, notes, order, y = {}, {}, [], 0
for i, (t, names) in enumerate(rows):
    x = 0
    for nme in names:
        ti, w, h = B[nme]; boards[nme] = {'x': x, 'y': y, 'w': w, 'h': h, 'title': ti}
        if w == 1280: boards[nme]['expand'] = 'fill'
        x += w + 80; order.append(nme)
    notes[f't{i}'] = {'x': 0, 'y': y - 240, 'text': t, 'kind': 'title1', 'maxW': 2000}
    y += max(B[m][2] for m in names) + 420
notes['about'] = {'x': -460, 'y': 0, 'w': 380, 'fill': 'orange', 'size': 'm', 'text': 'Alla namn, adresser och texter är påhittade. Villkorstexten är ett utkast.'}
json.dump({'v': 3, 'createdOnFiles': {'v': 1, 'at': '2026-12-30T17:00:00Z'}, 'title': 'Torgny – contributor publishing mockups', 'launch': {'view': 'canvas'}, 'pages': [], 'boards': boards, 'order': order, 'notes': notes, 'designSystems': []},
          open(os.path.join(OUT, 'canvas.json'), 'w'), ensure_ascii=False, indent=1)
