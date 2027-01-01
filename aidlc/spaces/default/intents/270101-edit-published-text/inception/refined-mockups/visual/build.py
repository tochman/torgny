"""Draws the mockups of US-0211 with the tool's own styles; print.sh makes them a PDF. Needs a build in dist/."""
import glob
import os

V = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(V, *['..'] * 8))
# The site's own styles come first: they set the order of the layers that the tool's styles build on.
SHEETS = glob.glob(ROOT + '/dist/assets/index-*.css') + glob.glob(ROOT + '/dist/assets/EditorialApp-*.css')
css = ''.join('<style>' + open(p).read().replace('url(/assets/', f'url(file://{ROOT}/dist/assets/') + '</style>' for p in SHEETS)
LOGO = f'<img src="file://{ROOT}/dist/torgny-wordmark.svg" alt="Torgny" class="h-8.5 w-auto">'
BTN = 'inline-flex min-h-11 items-center justify-center border-2 border-ink px-4 py-1.5 text-base font-bold '
CTL = 'w-full border-2 border-ink bg-paper px-3 text-base font-medium text-ink '
A = 'text-base font-bold self-start'


def btn(t, primary=False):
    return f'<span class="{BTN}{"bg-ink text-paper" if primary else "bg-paper text-ink"}">{t}</span>'


def tag(t, look='border-ink bg-paper text-ink'):
    return f'<span class="border-2 px-2 py-0.5 text-meta font-extrabold whitespace-nowrap {look}">{t}</span>'


PUBLISHED = tag('Publicerad', 'border-ink bg-ink text-paper')
ATT = 'border-accent bg-paper text-ink'


def field(label, value, hint='', rows=1, cls=''):
    h = f'<span class="text-meta font-medium text-text-muted">{hint}</span>' if hint else ''
    return (f'<div class="flex min-w-0 flex-col gap-1.5"><b class="text-base font-extrabold">{label}</b>'
            f'<div class="{CTL} py-2.5 {cls}" style="min-height:{rows * 24 + 20}px">{value}</div>{h}</div>')


def box(title, body):
    t = f'<h2 class="m-0 text-2xl font-black">{title}</h2>' if title else ''
    return f'<section class="flex flex-col gap-3 border-2 border-ink bg-paper p-4.5 text-base font-medium">{t}{body}</section>'


def note(t, error=False):
    return f'<div class="p-3.5 text-base font-semibold {"border-2 border-status-note" if error else "bg-surface-muted"}">{t}</div>'


def p(t, c='text-base font-medium'):
    return f'<p class="m-0 max-w-200 {c}">{t}</p>'


def row(*b):
    return f'<div class="flex flex-wrap gap-2.5">{"".join(b)}</div>'


def head(t, tags='', back='Till mina texter'):
    return (f'<div class="flex flex-col gap-3"><a class="{A}">← {back}</a><div class="flex flex-wrap items-center gap-x-4 gap-y-2">'
            f'<h1 class="m-0 text-5xl font-black tracking-tight">{t}</h1>{tags}</div></div>')


def frame(body, who, menu):
    m = ''.join(f'<span class="flex min-h-11 items-center text-base font-bold text-paper {"underline decoration-accent decoration-3 underline-offset-8" if on else ""}">{t}</span>' for t, on in menu)
    new = 'Ny text' if who == 'Nils Prov' else 'Ny artikel'
    return (f'<div class="bg-surface"><header class="bg-ink text-paper"><div class="flex flex-wrap items-center gap-x-5 gap-y-1 px-6 py-2.5">'
            f'<span class="flex items-center gap-3">{LOGO}<span class="text-meta font-extrabold tracking-wide uppercase">Redaktion</span></span>{m}'
            f'<span class="inline-flex min-h-11 items-center bg-accent px-4 text-base font-extrabold text-ink">+ {new}</span>'
            f'<span class="ml-auto text-meta font-medium">Inloggad som {who}</span></div></header>'
            f'<main class="flex flex-col gap-6 px-6 py-7">{body}</main></div>')


writer = lambda body: frame(body, 'Nils Prov', [('Mina texter', True)])
editor = lambda body: frame(body, 'Eva Exempel', [('Artiklar', False), ('Inkommet <span class="ml-2 bg-accent px-2 text-meta font-extrabold text-ink">2</span>', True), ('Analyser', False), ('Anmälningar', False), ('Skribenter', False)])
new = lambda t: f'<ins class="bg-accent text-ink underline">{t}</ins>'
old = lambda t: f'<del class="line-through">{t}</del>'

pages = []


def sheet(n, title, what, body):
    pages.append(f'<section class="sheet"><p class="cap"><b>{n}. {title}</b> {what}</p>{body}</section>')


HEAD = 'Biblioteket är mer än böcker'
STAND = 'När kommunen sparar på biblioteken försvinner mer än hyllorna.'
# ---------- The writer ----------


def text_row(h, meta, tags):
    return (f'<li class="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft py-4 last:border-b-0"><span class="flex flex-col gap-1">'
            f'<a class="text-xl font-black">{h}</a><span class="text-meta font-medium text-text-muted">{meta}</span></span><span class="flex flex-wrap gap-2">{tags}</span></li>')


mine = '<ul class="m-0 list-none border border-border bg-paper px-4 py-0">' + ''.join([
    text_row(HEAD, 'Svenska · Publicerad 3 januari 2027 kl. 08:00 · Ändring inskickad 9 januari kl. 14:05', PUBLISHED + tag('Ändring väntar', ATT)),
    text_row('Tågen som aldrig kom', 'Svenska · Publicerad 28 december 2026 kl. 07:30 · Ändring returnerad 8 januari kl. 09:12', PUBLISHED + tag('Ändring returnerad', ATT)),
    text_row('En röst i kören', 'Svenska · Publicerad 20 december 2026 kl. 08:00 · Ändring sparad 7 januari kl. 19:40', PUBLISHED + tag('Ändring ej inskickad', ATT)),
    text_row('Fritt val för vem?', 'Svenska · Sparad 6 januari kl. 21:15', tag('Utkast'))]) + '</ul>'
sheet(1, 'Mina texter', 'Texten är publicerad hela tiden. En egen etikett visar var ändringen är. (FR5.3)',
      writer(f'<h1 class="m-0 text-5xl font-black tracking-tight">Mina texter</h1>{mine}'))

sheet(2, 'En publicerad text', 'Knappen ersätter "Vill du ändra något? Skriv till …". Rutan visas när en redaktör har ändrat texten. (FR1.1, FR5.4)', writer(
    head('Din text', PUBLISHED) + p('Svenska · Krönika · Publicerad 3 januari 2027 kl. 08:00', 'text-meta font-medium text-text-muted')
    + note('En redaktör ändrade den publicerade texten 5 januari 2027 kl. 10:12. Så här ser den ut nu.')
    + f'<a class="{A}">Öppna på torgnymagasin.se</a>'
    + f'<div class="flex flex-col gap-3">{row(btn("Ändra texten", True))}{p("Du skriver en ändring som en redaktör godkänner. Under tiden ser läsarna texten som den är nu.")}'
    + p('Vill du att texten tas bort? Skriv till <a class="font-bold">torgny-magasin@auctum.se</a>.') + '</div>'
    + f'<article class="max-w-200 flex flex-col gap-3"><h2 class="m-0 text-3xl font-black">{HEAD}</h2>{p(STAND, "text-lg font-bold")}{p("Sedan 2024 har tre bibliotek stängt i kommunen. För många var de den enda varma platsen utan kassa.")}</article>'))

form = (field('Rubrik', HEAD, 'Högst 200 tecken.', cls='text-2xl font-black') + field('Ingress', STAND, 'Högst 500 tecken.', 2)
        + field('Text', 'Sedan 2024 har två bibliotek stängt i kommunen. För många var de den enda varma platsen där ingen frågar vad du ska köpa.', '', 6)
        + field('Huvudbild', '<span class="text-text-muted">Välj en bild …</span>', 'Samma fält som för ett utkast.'))
ready = box('Klar?', field('Vad har du ändrat, och varför?', 'Två bibliotek stängde, inte tre. Jag räknade fel. Jag har också skrivit om meningen om den varma platsen.', 'Måste fyllas i. Bara redaktionen ser det. Högst 2 000 tecken.', 4)
            + '<span class="self-start px-2.5 py-1 text-base font-extrabold bg-surface-muted">Sparad 9 januari 2027 kl. 14:02</span>'
            + row(btn('Skicka in ändringen', True), btn('Spara'), btn('Förhandsgranska'), btn('Visa vad som skiljer'), btn('Radera ändringen'))
            + p('"Skicka in ändringen" sparar också.', 'text-meta font-medium text-text-muted')
            + p('En redaktör läser ändringen och kan justera den innan den publiceras.')
            + p('Redaktionen får ett mejl när du skickar in, men högst tre per dygn om just dina texter. Skickar du in fler gånger kommer ändringen ändå fram.'))
sheet(3, 'Skriva en ändring', 'Samma sida som för ett utkast. Nytt: förklaringen, jämförelsen och knapparnas ord. Språk, format och sektion kan inte ändras och visas inte. (FR1.2, FR2.1)', writer(
    head('Ändra publicerad text', tag('Ändring ej inskickad', ATT)) + note('Läsarna ser den publicerade texten som vanligt tills en redaktör har godkänt ändringen.')
    + f'<div class="two"><div class="flex flex-col gap-5">{form}</div>{ready}</div>'))


def phone(cap, body):
    return (f'<div style="width:390px" class="flex flex-col gap-2"><b class="text-base font-extrabold">{cap}</b><div class="border-2 border-ink bg-surface"><header class="bg-ink text-paper px-4 py-2.5">{LOGO}</header>'
            f'<main class="flex flex-col gap-5 px-4 py-6">{body}</main></div></div>')


h_small = lambda t, g: f'<div class="flex flex-col gap-3"><a class="{A}">← Till mina texter</a><h1 class="m-0 text-4xl font-black tracking-tight">{t}</h1><span class="flex flex-wrap gap-2">{g}</span></div>'
sheet(4, 'På telefon', 'Ändringen väntar, är returnerad, eller den publicerade texten har ändrats under tiden. (FR2.3, FR2.4, FR3.6, FR4.2)',
      '<div class="flex gap-8 items-start">'
      + phone('Väntar', h_small('Din ändring', PUBLISHED + tag('Ändring väntar', ATT)) + note('Ändringen är inskickad.') + p('Den väntar på beslut. Läsarna ser den publicerade texten som vanligt.')
              + p('Inskickad 9 januari 2027 kl. 14:05', 'text-meta font-medium text-text-muted') + row(btn('Ta tillbaka ändringen'), btn('Visa vad som skiljer'))
              + p('Din förklaring', 'text-base font-extrabold') + p('Två bibliotek stängde, inte tre. Jag räknade fel. Jag har också skrivit om meningen om den varma platsen.'))
      + phone('Returnerad', h_small('Ändra publicerad text', PUBLISHED + tag('Ändring returnerad', ATT))
              + box('Kommentar från redaktionen', p('Bra att du hittade felet. Skriv också varifrån uppgiften kommer, så att vi kan kontrollera den.'))
              + p('Texten är publicerad som den var. Du kan arbeta om ändringen och skicka in den igen, eller radera den.') + field('Rubrik', HEAD) + field('Ingress', STAND, '', 2))
      + phone('Texten har ändrats under tiden', h_small('Ändra publicerad text', PUBLISHED + tag('Ändring ej inskickad', ATT))
              + note('<p class="m-0 mb-3">En redaktör har ändrat den publicerade texten sedan du började. Jämför innan du skickar in, så att inget försvinner av misstag.</p>' + row(btn('Visa vad som skiljer')), True)
              + field('Rubrik', HEAD) + field('Ingress', STAND, '', 2))
      + '</div>')

# ---------- The editor ----------
inbox = '<ul class="m-0 list-none border border-border bg-paper px-4 py-0">' + ''.join(
    f'<li class="flex flex-col gap-1 border-b border-border-soft py-4 last:border-b-0"><a class="self-start text-xl font-black">{h}</a><span class="text-meta font-medium text-text-muted">{m}</span>{t}</li>'
    for h, m, t in [(HEAD, 'Nils Prov · Svenska · Inskickad 9 januari 2027 kl. 14:05', f'<span class="flex gap-2">{tag("Ändring av publicerad text", ATT)}</span>'),
                    ('Vem äger havet?', 'Anna Prov · Svenska · Inskickad 9 januari 2027 kl. 16:30', '')]) + '</ul>'
sheet(5, 'Inkommet', 'Ändringar ligger i samma lista som nya texter, med en egen etikett. (FR3.1)', editor(
    f'<div class="flex items-baseline gap-4"><h1 class="m-0 text-5xl font-black tracking-tight">Inkommet</h1>{p("2 texter väntar på beslut, den äldsta först")}</div>{inbox}'))

radio = lambda on, t, s: (f'<div class="flex gap-3"><span class="mt-1 h-5 w-5 shrink-0 rounded-full border-2 border-ink" style="{"box-shadow:inset 0 0 0 3px #fff;background:#111" if on else "background:#fff"}"></span>'
                          f'<span><b class="font-bold">{t}</b><br><span class="text-meta font-medium text-text-muted">{s}</span></span></div>')
GUIDE = 'Sakfel som påverkar förståelsen rättas synligt. Stavfel och språkputs behöver ingen rättelse till läsarna.'


def decide(yes):
    return box('Beslut', p('Behöver läsarna en rättelse?', 'text-base font-extrabold') + p(GUIDE, 'text-meta font-medium text-text-muted')
               + radio(yes, 'Ja, ett sakfel rättas', 'Läsarna ser rättelsen under texten.')
               + (field('Vad som ändrades', 'Två bibliotek har stängt, inte tre.', '', 2) + field('Varför', 'Antalet var fel räknat.', 'Skriv på artikelns språk. Rättelsen kan inte ändras när den är publicerad.', 2) if yes else '')
               + radio(not yes, 'Nej, inget sakfel rättas', 'Läsarna ser bara att texten är uppdaterad.')
               + row(btn('Publicera ändringen', True), btn('Returnera'))
               + p('Ändringen syns direkt. Adressen, namnet och publiceringsdatumet är kvar, och "Uppdaterad" får en ny tid.', 'text-meta font-medium text-text-muted'))


diff = (f'<div class="flex flex-col gap-3 border-2 border-border bg-paper p-3.5 text-base"><div class="text-xl font-black">{HEAD}</div><div>{STAND}</div>'
        f'<div>Sedan 2024 har {old("tre")}{new("två")} bibliotek stängt i kommunen. För många var de den enda varma platsen {old("utan kassa")}{new("där ingen frågar vad du ska köpa")}.</div></div>')
closed = lambda t, s: f'<section class="border-2 border-ink bg-paper px-4.5 py-3 flex items-baseline gap-4"><b class="text-xl font-black">{t}</b><span class="text-meta font-medium text-text-muted">{s}</span><span class="ml-auto font-black">+</span></section>'
sheet(6, 'Redaktören bestämmer', 'En egen sida, så att redaktionens arbetsversion aldrig skrivs över i tysthet. Inget publiceras förrän frågan om rättelse är besvarad. (FR3.2 till FR3.6, FR4.3)', editor(
    head('Ändring av publicerad text', tag('Väntar'), 'Till inkomna texter')
    + f'<div class="two"><div class="flex flex-col gap-5">'
    + box('', p('Från Nils Prov, inskickad 9 januari 2027 kl. 14:05', 'font-extrabold') + p('<b>Förklaring:</b> Två bibliotek stängde, inte tre. Jag räknade fel. Jag har också skrivit om meningen om den varma platsen.') + row(f'<a class="{A}">Öppna på torgnymagasin.se</a>', f'<a class="{A}">Öppna artikeln i verktyget</a>'))
    + '<h2 class="m-0 text-2xl font-black">Det här ändras för läsarna</h2>' + p('Överstruket tas bort. Understruket på orange är nytt.', 'text-meta font-medium text-text-muted') + diff
    + closed('Justera ändringen', 'Rubrik, ingress, text och bild') + closed('Tidigare beslut', '2') + row(btn('Förhandsgranska')) + f'</div>{decide(True)}</div>'))


def dialog(t, body):
    return f'<div class="border-2 border-ink bg-paper p-6 flex flex-col gap-4 text-base font-medium"><h2 class="m-0 text-3xl font-black">{t}</h2>{body}</div>'


sheet(7, 'Redaktören: övriga lägen', 'Returnera, ingen rättelse, och när något har hänt under tiden. (FR3.4, FR3.6, FR4.2 till FR4.4)',
      '<div class="grid grid-cols-2 gap-8 items-start"><div class="flex flex-col gap-6">'
      + dialog('Returnera ändringen till Nils Prov?', p('Den publicerade texten ligger kvar som den är. Nils Prov kan arbeta om ändringen och skicka in den igen, eller radera den.')
               + field('Kommentar till Nils Prov', '', 'Nils Prov läser kommentaren, men ser inte vem som skrev den.', 4) + row(btn('Avbryt'), btn('Returnera', True)))
      + note('<p class="m-0 mb-1.5 text-lg font-black">Ditt beslut gäller inte</p><p class="m-0">Nils Prov tog tillbaka ändringen 9 januari 2027 kl. 14:20.</p>', True)
      + note('Texten är avpublicerad, så ändringen kan inte publiceras. Nils Prov har den kvar.', True)
      + '</div><div class="flex flex-col gap-6">' + decide(False)
      + note('<p class="m-0 mb-1.5 text-lg font-black">Den publicerade texten har ändrats</p><p class="m-0">En redaktör ändrade den 9 januari kl. 15:10, efter att Nils Prov började. Jämförelsen visar ändringen mot texten som läsarna ser nu. Kontrollera att inget försvinner.</p>', True)
      + note('<p class="m-0 mb-1.5 text-lg font-black">Det finns sparade ändringar som inte är publicerade</p><p class="m-0 mb-3">En redaktör har ändrat i artikeln utan att publicera. De ändringarna försvinner om du publicerar den här.</p>' + row(btn('Öppna artikeln först'), btn('Publicera ändå')), True)
      + '</div></div>')

# ---------- What happens when the text is taken down, and the words outside the tool ----------


def mail(to, s, t):
    return f'<div class="border border-ink bg-paper p-5 flex flex-col gap-2 text-base font-medium"><span class="text-meta text-text-muted">{to}</span><b class="text-lg font-extrabold">{s}</b>{t}</div>'


tail = p(f'Rubrik: {HEAD}') + p('Öppna texten här. Du behöver logga in: …')
sheet(8, 'Avpublicerad text, mejl, guide och film 4', '(FR4.4, FR5.1, FR6.1)',
      '<div class="grid grid-cols-2 gap-8 items-start"><div class="flex flex-col gap-5">'
      + '<b class="text-base font-extrabold">Överst på skribentens sida när texten har avpublicerats</b>'
      + box('Ändringen som inte hann publiceras', p('Texten avpublicerades 9 januari 2027 kl. 17:00 innan en redaktör hade bestämt om din ändring. Utkastet nedan är den text som läsarna såg.') + row(btn('Läs ändringen'), btn('Kopiera den'), btn('Radera den')))
      + '<b class="text-base font-extrabold">Guiden, kapitel 9: Om något behöver ändras</b>'
      + box('', p('Öppna texten i <b>Mina texter</b> och välj <b>Ändra texten</b>. Skriv ändringen, berätta vad du har ändrat och varför, och välj <b>Skicka in ändringen</b>. En redaktör bestämmer. Läsarna ser den publicerade texten som vanligt under tiden.')
            + p('Rättas ett sakfel kan redaktören också skriva en rättelse som läsarna ser under texten.') + p('Vill du att texten tas bort? Skriv till torgny-magasin@auctum.se. Då bestämmer en redaktör.'))
      + '<b class="text-base font-extrabold">Film 4, sista stycket</b>'
      + box('', p('<b>Malin:</b> När texten är publicerad kan du föreslå ändringar. Läsarna ser dem först när en redaktör har godkänt dem. Mer finns i guiden. Lycka till med skrivandet!')
            + p('<b>Engelsk undertext:</b> Once the text is published, you can suggest changes. Readers see them only when an editor has approved them.'))
      + '</div><div class="flex flex-col gap-5"><b class="text-base font-extrabold">Mejlen</b>'
      + mail('Till Torgnys brevlåda', 'En ändring väntar på beslut', p('En skribent har skickat in en ändring av en publicerad text. Läsarna ser texten som vanligt tills ni har bestämt.') + p(f'Rubrik: {HEAD}<br>Skribent: Nils Prov'))
      + mail('Till skribenten', 'Din ändring är publicerad', p('Redaktionen har godkänt din ändring. Texten i Torgny är uppdaterad.') + tail)
      + mail('Till skribenten', 'Din ändring har fått en kommentar', p('Redaktionen har returnerat din ändring med en kommentar. Din text är publicerad som den var. Kommentaren finns i Torgnys verktyg. Där kan du arbeta om ändringen och skicka in den igen.') + tail)
      + '</div></div>')

with open(V + '/screens.html', 'w') as f:
    f.write('<!doctype html><html lang="sv"><meta charset="utf-8"><title>Ändra en publicerad text</title>' + css
            + '<style>@page{size:1360px 1120px;margin:0}html,body{background:#fff;-webkit-print-color-adjust:exact}.sheet{width:1360px;height:1120px;padding:28px 40px;break-after:page;overflow:hidden;box-sizing:border-box}'
            '.two{display:grid;align-items:start;gap:32px;grid-template-columns:minmax(0,1fr) 400px}.px-6{padding-left:24px;padding-right:24px}'
            '.sheet:last-child{break-after:auto}.cap{margin:0 0 18px;font-size:18px;font-weight:500}.cap b{font-weight:900;font-size:22px;margin-right:8px}</style><body>'
            + ''.join(pages) + '</body></html>')
