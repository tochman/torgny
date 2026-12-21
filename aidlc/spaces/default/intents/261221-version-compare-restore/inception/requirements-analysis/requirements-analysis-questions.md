# Requirements Analysis Questions: compare and restore article versions (US-0609)

## Q1. [Product owner] How should restoring an earlier version work?

Restoring never changes what readers see until the editor publishes. The question is what happens in the tool when the editor presses the button.

A. Put the old text in the form as unsaved changes. The editor reads it, can adjust it, and saves as usual. Nothing is overwritten until they save, and every existing check applies. The history does not say that the text came from an older version. (Recommended)
B. Replace the saved working version at once, after a confirmation. The history records who restored which version. Needs more database code that repeats the rules for saving.
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] What should an earlier version be compared with?

The article can have changes that are saved but not published, so "the current one" can mean two texts.

A. The text the editor is working on now. It is the same as the published text when there are no unpublished changes. (Recommended)
B. The text that readers see now
C. Any two versions that the editor picks, including the two above
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] How should the differences be shown?

A. One text with removed words struck through and added words highlighted, and a list of other changed fields, such as headline, sections and lead image, with before and after. Works on a phone. (Recommended)
B. The two versions side by side, with changed paragraphs marked. Needs a wide screen.
C. Only which fields and paragraphs have changed, without marking the words
X. Other (please specify)

[Answer]: A
