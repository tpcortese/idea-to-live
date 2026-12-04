# Grammar, usage, and spelling

Read this for everything written in this project. It covers mechanics: the rules from Strunk & White's *The Elements of Style* and American English. `SKILL.md` decides how the writing sounds; this file decides whether each sentence is correct.

## Strunk & White: usage

Punctuation

- Form the possessive of a singular noun with 's, even when it ends in s: the owner's site, the class's method, James's account. A plural ending in s takes the apostrophe alone: the users' settings.
- In a series of three or more, put a comma before the "and" or "or": "pages, routes, and tests."
- Set off a parenthetic expression with a comma on each side, or with none: "The check, as it turns out, was right."
- Put a comma before a conjunction that joins two independent clauses: "The build passed, but the live site still served the old version."
- Never join two independent clauses with a comma alone. Use a period or a semicolon, or add a conjunction.
  - Not: "The test failed, the fix is in."
  - But: "The test failed. The fix is in."
- Don't break one sentence into two with a period in the wrong place. A fragment is allowed only when it is short and deliberate ("Live now.").
- Use a colon after a complete clause to introduce a list, an example, or an explanation. Never put one between a verb and its object.
- A dash marks an abrupt break, and only when a comma or parentheses will not do. `SKILL.md` limits a message to one.

Sentences

- A participial phrase at the start of a sentence must refer to the grammatical subject.
  - Not: "Loading the page, the list was empty."
  - But: "When I loaded the page, the list was empty."
- Keep related words together. Put the modifier next to the word it modifies.
- Keep one tense through a passage, and in summaries.
- Put the word or idea to stress at the end of the sentence.

Composition

- One topic per paragraph. In a short message, a paragraph may be one or two sentences.
- Use the active voice: "The verifier found two bugs," not "Two bugs were found."
- Put statements in positive form: "The route ignores empty input" beats "The route does not do anything with input that is not filled in."
- Use definite, specific, concrete language: "the sign-up form drops the email on refresh," not "there is an issue with the form."
- Omit needless words. Cut "the fact that," "in order to," "at this point in time," "who is," "which was," "basically," "actually," and "very."
- Avoid a string of loose sentences joined by "and" or "so." Vary the structure.
- Express parallel ideas in parallel form, especially in lists.
- Use nouns and verbs; lean less on adjectives and adverbs.
- Do not overstate, and do not explain too much. Prefer the standard word to the offbeat one, and the plain word to the fancy one.

Usage

- "Fewer" counts; "less" measures. "Affect" is the verb; "effect" is the noun. "Its" is possessive; "it's" means "it is." "Who" is a subject; "whom" is an object. "That" restricts; "which," after a comma, adds.
- Avoid stock qualifiers ("rather," "very," "pretty," "little," "quite") unless they carry meaning.
- No "-wise" coinages ("performance-wise") and no nouns forced into verbs ("to action," "to calendar"). This kit's own term "the ask" is a name and stays.

## American English

Spelling

- -or, not -our: color, behavior, favor, honor.
- -ize, not -ise: organize, prioritize, realize, optimize.
- -er, not -re: center, meter, theater. (A proper name keeps its own spelling.)
- -se, not -ce, for nouns: license, defense, offense.
- One l before a suffix: canceled, labeled, modeling, traveled.
- Other American forms: program, catalog, gray, check (not cheque), judgment, acknowledgment, enroll, fulfill, aluminum. <!-- spelling-ok: names the British form to rule it out -->
- CSS and code keep their own spellings (`color`, a library's `colour` option); this rule is for prose.
- `npm run check` flags common British spellings in the app, the docs, and the instructions. It skips code in backticks and fences. For a proper name, a quotation, or another library's spelling, put the marker on that line: `<!-- spelling-ok -->` in Markdown, `// spelling-ok` in code, and `{/* spelling-ok */}` in JSX text, where a plain comment would show on the page. Never use it to silence a real slip.

Punctuation and form

- Double quotation marks; single marks only for a quotation inside a quotation.
- Periods and commas go inside closing quotation marks. Colons and semicolons go outside. A question mark or exclamation point goes inside only if it belongs to the quoted words. Code in backticks is not a quotation: punctuation stays outside the backticks.
- Abbreviated titles take a period: Mr., Ms., Dr.
- Dates in prose (chat, docs, commits) are month first: "December 4, 2026," or "Dec. 4" in a tight space. Never "4 December" or 4/12 for December 4. Dates in the kit's templates keep `YYYY-MM-DD`.
- Time: "3:30 p.m.," with a time zone when the reader may be elsewhere ("3:30 p.m. ET").
- Numbers: spell out one through nine in prose, and use digits for 10 and up. Always digits for money, percentages, measurements, versions, and anything a reader will compare.
- Money in dollars, written "$20/month" or "$1,200." Measurements in US customary units. When the app's audience or subject calls for another currency or metric units, that is the owner's decision; record it in `docs/design.md` and follow it.

Vocabulary

- American terms: apartment, vacation, cell phone, check (at a restaurant), fall (the season), line (not queue), parking lot, zip code, "on the weekend."
- "Different from," not "different to" or "different than."
- Collective nouns take singular verbs: "The team is," "The company has."

## Dates on the site

The app's date format is the owner's choice. Until they make one, use the default.

- **The default.** `Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone })`: "December 4, 2026." Where space is tight (a table cell, a card), `{ dateStyle: "medium", timeZone }`: "Dec 4, 2026." Intl writes the short month without a period, and on screen that is fine.
- **Always name the time zone,** or the server and each visitor's browser can show different days. A date with no time (a deadline, a birthday) is stored as `YYYY-MM-DD` and shown with `timeZone: "UTC"`, so it never moves. A moment (when something was posted) is shown in the app's time zone: the owner's own, until they choose another.
- **When to ask.** The first slice that shows a date, if `docs/design.md` has no *Dates* line yet. Ask one question and offer the default, with the time zone in the same breath: "Dates will read 'December 4, 2026,' and times will show in Eastern time. Keep that, or would you like another form or time zone?" Name the zone you believe is the owner's (from the conversation or `docs/vision.md`); if you cannot tell, ask for it in that same question.
- **Where the choice lives.** Record it on a *Dates* line in `docs/design.md`, with the Intl locale, the options, and the app's time zone. Put those options in one formatting helper in `lib/`, so every screen uses it and a later change is one line.
- **Once chosen, it wins** over the default here, on every public page and email. Prose to the owner and in the repo keeps the American form above.
