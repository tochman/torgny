# How it works, step by step (US-1014)

| State | What is shown | What happens with Google |
|---|---|---|
| No choice yet | The strip, on every public page | Nothing |
| No | No strip | Nothing |
| Yes | No strip | The script is loaded and the open page is counted |
| The choice is older than 12 months, or what is measured has changed | The strip, as the first time | Nothing until a new yes |
| Opened from the footer | The strip with the earlier choice | As before, until the choice is changed |
| The build has no measurement ID | Neither the strip nor the link in the footer | Nothing |

- The strip follows the bottom of the window while the visitor scrolls. At the end of the page it lies below the footer. It moves nothing when it appears.
- It stays when the visitor moves between pages, until there is an answer. It is never shown in the tool.
- "Nej" or "Ja" saves the choice and closes the strip at once. If nothing can be saved, the choice is valid while the page is open.
- The strip also goes away in other open tabs, and a changed choice applies there at once.
- Opened from the footer, focus moves to the strip's heading. When it closes, focus goes back to the link. Escape and "Stäng" close it without changing anything.
- The first time, focus is not moved. The strip comes early in the page's order, right after the skip link, so that keyboard users do not have to pass the whole page to answer.
- A tick shows the earlier choice, and a screen reader hears it as the chosen button.

## On narrow or low windows

Under 834 pixels the text is above the buttons, which share the width equally. If the window is so low that the strip would take more than half of it, the strip's text scrolls and the buttons stay visible. Nothing scrolls sideways from 320 pixels.
