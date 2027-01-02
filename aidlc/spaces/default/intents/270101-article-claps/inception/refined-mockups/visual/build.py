"""Draws the mockups of US-0311 with the site's own styles; print.sh makes them a PDF. Needs a build in dist/."""
import glob
import os

V = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(V, *['..'] * 8))
SHEETS = glob.glob(ROOT + '/dist/assets/index-*.css') + glob.glob(ROOT + '/dist/assets/EditorialApp-*.css')
css = ''.join('<style>' + open(p).read().replace('url(/assets/', f'url(file://{ROOT}/dist/assets/') + '</style>' for p in SHEETS)
# A clapping hand with small lines around it, drawn for Torgny like the site's other icons. Filled when the reader has clapped.
HAND = ('M8.6 12.6 5.3 9.3a1.4 1.4 0 0 1 2-2l4.3 4.3M11 11 6.8 6.8a1.4 1.4 0 0 1 2-2l5 5M13.2 9.2 9.9 5.9a1.4 1.4 0 0 1 2-2l5.3 5.3V7.4a1.5 1.5 0 0 1 3 0v6.4'
        'a6 6 0 0 1-1.8 4.3l-1 1a6 6 0 0 1-8.5 0l-4.6-4.6a1.4 1.4 0 0 1 2-2l2.3 2.3')
LINES = 'M17.2 1v2.2M20.7 2.2l-1.3 1.7M3 17.5l-1.8.8M5.2 20.5l-1.2 1.5'
SAVE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 3h12v18l-6-5-6 5z"/></svg>'
BTN = 'inline-flex min-h-11 items-center gap-2.5 border-2 border-ink px-4.5 text-base font-bold '
LINK = 'font-extrabold underline decoration-accent decoration-2 underline-offset-3'
SV = dict(save='Spara artikeln', err=f'Har du sett ett fel i artikeln? <a class="{LINK}">Anmäl felet till redaktionen</a>. Länken öppnar ett mejl. Du kan också skriva till torgny-magasin@auctum.se.')
EN = dict(save='Save the article', err=f'Have you found an error in this article? <a class="{LINK}">Report it to the editors</a>. The link opens an e-mail. You can also write to torgny-magasin@auctum.se.')


def icon(mine):
    fill = f'<path d="{HAND}" fill="#ff8200" stroke="none"/>' if mine else ''
    return ('<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" style="overflow:visible">'
            f'{fill}<path d="{HAND}"/><path d="{LINES}"/></svg>')


def claps(total='', mine=False, bubble=''):
    b = f'<span class="bubble bg-ink text-paper text-base font-bold">{bubble}</span>' if bubble else ''
    n = f'<span class="text-lg font-extrabold">{total}</span>' if total else ''
    return f'<div class="claps">{b}<span class="hand">{icon(mine)}</span>{n}</div>'


def own(n, undo='Ångra'):
    return f'{n}<u class="decoration-accent decoration-2 underline-offset-3" style="margin-left:16px">{undo}</u>'


def end(t, body, text):
    """The end of an article as it is today, with the claps put in."""
    return (f'<div class="flex flex-col" style="gap:36px"><p class="m-0 article-body">{text}</p>{body}'
            f'<div><span class="{BTN}bg-paper text-ink">{SAVE}{t["save"]}</span></div>'
            f'<p class="m-0 border-t-2 border-border-soft pt-6 text-base font-medium">{t["err"]}</p></div>')


pages = []


def sheet(n, title, what, body):
    pages.append(f'<section class="sheet"><p class="cap"><b>{n}. {title}</b> {what}</p>{body}</section>')


TXT_SV = 'Biblioteken är inte en kostnad som råkar ha böcker. De är en av få platser där ingen frågar vad du ska köpa. Det är värt att försvara, även när pengarna är knappa.'
TXT_EN = 'Libraries are not a cost that happens to hold books. They are one of the few places where nobody asks what you are going to buy.'

sheet(1, 'I slutet av artikeln', 'Bara en ikon och ett antal, direkt efter texten. (FR2.1)',
      f'<div style="width:720px;margin:0 auto">{end(SV, claps("128"), TXT_SV)}'
      '<div class="border-t-2 border-border-soft" style="margin-top:52px;padding-top:36px"><b class="text-5xl font-black tracking-tight">Läs vidare</b></div></div>')


def state(title, body, text=''):
    return (f'<div class="border border-border" style="padding:20px 24px"><p class="m-0 text-base font-extrabold">{title}</p>'
            f'<div style="padding-top:62px">{body}</div><p class="m-0 mt-3 text-meta font-medium text-text-muted">{text}</p></div>')


sheet(2, 'Vad läsaren ser', 'Allt utom ikonen och antalet visas bara när det behövs, i en liten bubbla.', '<div class="grid2">' + ''.join([
    state('Ingen har applåderat', claps(), 'Ingen nolla.'),
    state('Andra har applåderat', claps('128')),
    state('Läsaren trycker, här tolv gånger', claps('140', True, own('+12')), 'Ikonen fylls. Bubblan visar de egna applåderna och försvinner efter några sekunder.'),
    state('Efteråt, och när läsaren kommer tillbaka', claps('140', True), 'Bubblan kommer tillbaka när läsaren pekar på ikonen, går till den med tangentbordet eller trycker.'),
    state('Läsaren trycker en 51:a gång', claps('178', True, own('+50 är max'))),
    state('Det gick inte att spara', claps('128', False, 'Kunde inte sparas')),
    state('För många applåder från samma nätverk', claps('128', False, 'För många applåder från ditt nätverk i dag')),
    state('Antalet kan inte hämtas, eller applåder är avstängda', '', 'Varken ikonen eller antalet visas. Artikeln ser ut som i dag.'),
]) + '</div>')


def phone(t, body, text):
    return f'<div class="border-2 border-border" style="width:390px;padding:28px 16px">{end(t, body, text)}</div>'


sheet(3, 'På mobilen, på svenska och engelska', 'Artikeln och översättningen visar samma antal så länge de är kopplade. (FR2.3, FR2.4)',
      '<div style="display:flex;gap:72px;justify-content:center;align-items:flex-start">'
      + phone(SV, claps('1&nbsp;340', True), TXT_SV) + phone(EN, claps('1,340'), TXT_EN) + '</div>')

EB = 'inline-flex min-h-11 items-center justify-center border-2 border-ink px-4 py-1.5 text-base font-bold bg-paper text-ink'


def fold(title, summary, body=''):
    return (f'<section class="border-2 border-ink bg-paper"><div class="flex min-h-14 w-full items-center gap-3 px-4.5 py-2.5"><span class="flex min-w-0 flex-1 flex-col gap-0.5">'
            f'<span class="text-xl font-black text-ink">{title}</span><span class="text-meta font-medium text-text-muted">{summary}</span></span>'
            f'<span class="text-2xl font-black text-ink">{"−" if body else "+"}</span></div>' + (f'<div class="flex flex-col gap-3 px-4.5 pb-4.5">{body}</div>' if body else '') + '</section>')


def column(title, body):
    return (f'<div style="width:400px"><p class="m-0 mb-3 text-base font-extrabold">{title}</p><div class="flex flex-col gap-4">{fold("Anmälningar och rättelser", "Öppna anmälningar: 0, rättelser som läsarna ser: 0")}{body}'
            f'{fold("Historik", "Senast sparad i dag kl. 09:12")}</div></div>')


P = '<p class="m-0 text-base font-medium">'
sheet(4, 'Redaktörens verktyg', 'En ny del i sidospalten på artikelns sida. Den gäller direkt och behöver inte publiceras. (FR4.2, FR4.3)',
      '<div style="display:flex;gap:80px;justify-content:center;align-items:flex-start">'
      + column('Påslaget, som från början', fold('Applåder', 'Läsarna kan applådera', f'{P}Stäng av applåder om de kan se fel ut, till exempel för en nyhet om ett attentat eller ett dödsfall.</p>{P}Det gäller direkt, också för den andra språkversionen. Applåderna som redan finns sparas.</p><div><span class="{EB}">Stäng av applåder</span></div>'))
      + column('Avstängt', fold('Applåder', 'Avstängda', f'{P}Läsarna ser varken ikonen eller antalet. Det gäller också den andra språkversionen.</p>{P}Avstängt av Eva Exempel i dag kl. 09:14.</p><div><span class="{EB}">Slå på applåder</span></div>'))
      + '</div>')

with open(V + '/screens.html', 'w') as f:
    f.write('<!doctype html><html lang="sv"><meta charset="utf-8"><title>Applådera en artikel</title>' + css
            + '<style>@page{size:1360px 1120px;margin:0}html,body{background:#fff;-webkit-print-color-adjust:exact}.sheet{width:1360px;height:1120px;padding:28px 40px;break-after:page;overflow:hidden;box-sizing:border-box}'
            '.claps{position:relative;display:flex;align-items:center;gap:8px;min-height:44px}.hand{display:inline-flex;width:44px;height:44px;align-items:center;justify-content:center;margin-left:-6px}'
            '.bubble{position:absolute;left:-6px;bottom:52px;padding:8px 14px;white-space:nowrap}'
            '.grid2{display:grid;gap:18px 24px;grid-template-columns:1fr 1fr}.sheet:last-child{break-after:auto}.cap{margin:0 0 28px;font-size:18px;font-weight:500}.cap b{font-weight:900;font-size:22px;margin-right:8px}</style><body>'
            + ''.join(pages) + '</body></html>')
