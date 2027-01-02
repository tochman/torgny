"""Draws the mockups of US-1014 with the site's own styles; print.sh makes them a PDF. Needs a build in dist/."""
import glob
import os

V = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(V, *['..'] * 8))
css = ''.join('<style>' + open(p).read().replace('url(/assets/', f'url(file://{ROOT}/dist/assets/') + '</style>'
              for p in glob.glob(ROOT + '/dist/assets/index-*.css'))
LOGO = f'<img src="file://{ROOT}/dist/torgny-wordmark.svg" style="height:%dpx;width:auto">'
LINK = 'font-extrabold underline decoration-accent decoration-2 underline-offset-3'

SV = dict(ask='Får vi räkna ditt besök?',
          text='Med Google Analytics ser vi vad som läses på Torgny. Säger du ja får Google veta vilka sidor du öppnar, om du läser klart och vilka webbplatser du går vidare till, och kakor sparas i din webbläsare i högst 12 månader. Allt fungerar lika bra om du säger nej.',
          more='Läs mer i integritetspolicyn', no='Nej', yes='Ja', close='Stäng',
          said='Du sa ja den 2 januari 2027.',
          change='Ändrar du till nej slutar vi räkna och tar bort kakorna. Det som redan har skickats finns kvar hos Google.',
          foot=['Läslista', 'Om Torgny', 'Kontakt', 'Integritetspolicy', 'Kakor och statistik', 'English'], tag='Politik, idéer och Europa – på svenska och engelska.')
EN = dict(ask='May we count your visit?',
          text='Google Analytics shows us what is read on Torgny. If you say yes, Google learns which pages you open, whether you read to the end and which websites you go on to, and cookies are kept in your browser for up to 12 months. Everything works just as well if you say no.',
          more='Read more in the privacy policy', no='No', yes='Yes')
BODY = ('Biblioteken är inte en kostnad som råkar ha böcker. De är en av få platser där ingen frågar vad du ska köpa. Det är värt att försvara, även när pengarna är knappa. '
        'När kommunerna ska spara är det lätt att se en lokal, några hyllor och en lista med löner. Det som inte syns i kalkylen är alla som kommer dit för att läsa läxor, söka jobb eller bara sitta i värmen.')
BODY_EN = 'Libraries are not a cost that happens to hold books. They are one of the few places where nobody asks what you are going to buy. That is worth defending, even when money is short.'


def strip(t, phone=False, choice=None):
    """The question. Both buttons always look the same; only a tick shows an earlier choice."""
    def button(label, chosen):
        return (f'<span class="border-2 border-ink bg-paper text-ink text-base font-bold" style="display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;'
                f'{"flex:1" if phone else "width:120px"}">{"✓ " if chosen else ""}{label}</span>')
    first = f'<b class="font-extrabold">{t["said"]}</b> {t["change"]}' if choice else t['text']
    close = f'<span class="{LINK} text-base" style="white-space:nowrap">{t["close"]}</span>' if choice else ''
    words = (f'<div style="flex:1"><p class="m-0 text-xl font-black">{t["ask"]}</p>'
             f'<p class="m-0 text-base font-medium" style="margin-top:6px">{first} <a class="{LINK}">{t["more"]}</a></p></div>')
    buttons = f'<div style="display:flex;gap:12px;align-items:center">{button(t["no"], choice == "no")}{button(t["yes"], choice == "yes")}{close}</div>'
    return (f'<div class="bg-paper text-ink" style="border-top:4px solid #111;padding:{"16px" if phone else "20px 32px"};display:flex;gap:{"14px" if phone else "40px"};'
            f'{"flex-direction:column" if phone else "align-items:center"}">{words}{buttons}</div>')


def head(phone=False):
    return f'<div class="bg-ink" style="height:{64 if phone else 104}px;display:flex;align-items:center;padding:0 {16 if phone else 32}px">{LOGO % (34 if phone else 50)}</div>'


def foot(t, mark):
    links = ''.join(f'<span class="text-base font-bold" style="{"text-decoration:underline;text-decoration-color:#ff8200;text-decoration-thickness:3px;text-underline-offset:4px" if x == mark else ""}">{x}</span>' for x in t['foot'])
    return (f'<div class="bg-ink text-paper" style="padding:32px;display:flex;align-items:center;gap:32px">{LOGO % 40}<span class="text-meta font-medium text-on-dark-soft" style="width:200px">{t["tag"]}</span>'
            f'<span style="margin-left:auto;display:flex;flex-wrap:wrap;gap:8px 26px">{links}</span></div>')


def screen(w, h, inner, bottom):
    return (f'<div style="width:{w}px;height:{h}px;border:2px solid #d8d8d8;margin:0 auto;display:flex;flex-direction:column">'
            f'<div style="flex:1;overflow:hidden">{inner}</div>{bottom}</div>')


def article(title, body, w, size):
    return (f'<div style="max-width:{w}px;margin:0 auto;padding:36px 16px"><p class="m-0 font-black" style="font-size:{size}px;line-height:1.02;letter-spacing:-.025em">{title}</p>'
            f'<p class="article-body" style="margin:22px 0 0">{body}</p><p class="article-body" style="margin:22px 0 0">{body}</p></div>')


pages = []


def sheet(n, title, what, body):
    pages.append(f'<section class="sheet"><p class="cap"><b>{n}. {title}</b> {what}</p>{body}</section>')


T = 'Biblioteken är mer än böcker'
sheet(1, 'Första besöket', 'Frågan ligger längst ned. Sidan går att läsa och använda som vanligt, och inget räknas förrän någon säger ja. (FR1)',
      screen(1280, 900, head() + article(T, BODY, 720, 58), strip(SV)))
sheet(2, 'På mobilen, på svenska och engelska', 'Samma fråga. Nej och ja är lika stora och ser likadana ut. (FR1.2, NFR4)',
      '<div style="display:flex;justify-content:center;gap:72px">'
      + f'<div>{screen(390, 844, head(True) + article(T, BODY, 390, 36), strip(SV, True))}</div>'
      + f'<div>{screen(390, 844, head(True) + article("Libraries are more than books", BODY_EN, 390, 36), strip(EN, True))}</div></div>')
sheet(3, 'Ändra sitt val', 'Länken ”Kakor och statistik” finns i sidfoten på varje sida. Den öppnar samma fråga, med det nuvarande valet. (FR2.2, FR2.3)',
      '<p class="m-0 text-base font-extrabold" style="margin-bottom:10px">Längst ned på sidan, när valet är gjort</p>'
      + f'<div style="border:2px solid #d8d8d8;margin-bottom:44px">{foot(SV, "Kakor och statistik")}</div>'
      + '<p class="m-0 text-base font-extrabold" style="margin-bottom:10px">Efter ett tryck på länken, för den som har sagt ja</p>'
      + f'<div style="border:2px solid #d8d8d8">{foot(SV, "Kakor och statistik")}{strip(SV, False, "yes")}</div>'
      + '<p class="m-0 text-base font-medium" style="margin-top:28px">Ett tryck på nej eller ja sparar valet och stänger frågan. ”Stäng” ändrar inget.</p>')

with open(V + '/screens.html', 'w') as f:
    f.write('<!doctype html><html lang="sv"><meta charset="utf-8"><title>Frågan om statistik</title>' + css
            + '<style>@page{size:1360px 1060px;margin:0}html,body{background:#fff;-webkit-print-color-adjust:exact}.sheet{width:1360px;height:1060px;padding:28px 40px;break-after:page;overflow:hidden;box-sizing:border-box}'
            '.sheet:last-child{break-after:auto}.cap{margin:0 0 28px;font-size:18px;font-weight:500}.cap b{font-weight:900;font-size:22px;margin-right:8px}</style><body>'
            + ''.join(pages) + '</body></html>')
