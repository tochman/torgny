# How it works, step by step (US-0311)

## The reader

| State | What is shown | What the reader can do |
|---|---|---|
| Loading | Nothing. It is fetched when the reader nears the end of the article. | Read |
| No claps | The icon | Clap |
| Others have clapped | The icon and the total | Clap |
| Own claps, 1 to 49 | The filled icon and the total | Clap, take back |
| Own claps, 50 | The same. Another press shows "+50 är max". | Take back |
| Turned off, or cannot be fetched | Nothing | Read |

- The icon is a real button without a frame, with an area of at least 44 by 44 pixels.
- Each press raises the total and the own number at once. The icon moves a little, for at most 300 ms, and not for readers who have asked for less movement.
- The bubble shows the own number after a press. It goes away about four seconds after the last press, but stays while the pointer or the keyboard is on the icon or in the bubble. Escape closes it.
- On a phone there is no pointer, so the bubble comes back with the next press. That adds one clap, and "Ångra" takes all of them back.
- The claps are saved when the reader has paused for about a second, and when they leave the page. Nothing says "saving".
- If saving fails, the numbers go back to what is saved, and the bubble says so until the next press.
- "Ångra" takes back all the reader's claps without a question, since they can clap again. Claps that are not saved yet are also dropped. Focus moves to the icon.
- If the editor turns claps off while the reader has the page open, the next save fails with the ordinary text.
- The other language version shows the shared total, and the own number for that version.
- Two open tabs in the same browser show the same own number.

## The editor

- The part "Applåder" is on the page of every article that is saved and not archived. It is closed from the start, and its summary says whether claps are on.
- The button applies at once. It saves nothing else on the page, and unsaved text stays.
- If it fails, the setting is left as it was, and a text says so.
- Writers do not see the setting.

## On narrow screens

The icon and the total are on one row. The bubble fits within the page, and its text wraps when it must. The page never scrolls sideways from 320 pixels.
