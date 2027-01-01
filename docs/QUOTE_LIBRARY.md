# Quotation library

Since [D017](DECISIONS.md), every daily message is a real quotation. This page describes how the library is stored, checked and chosen from.

## Files

- `content/quotes/*.json`: one file per batch, each with `sources` and `quotes`.
- A **source** records id, author, title, tradition, edition, language, `url` (the edition's page), `text_url` (the plain text used for checking) and rights. An optional `i18n` object holds translated author names, traditions, editions and rights per language.
- A **quotation** records id, theme (one of the 40 themes), work (its source), locator, original language and a version for each app language (`en de sv fr lt es`).
  - `{"text", "source"}`: wording taken from that source, which must be in that language.
  - `{"text", "ai", "from"}`: a marked AI translation, naming its model and the language of the verified wording it was translated from.

## Originals in other languages

When the verified wording exists only in a language the app does not show (for example Bulgarian, Czech or Belarusian), the quotation stores it as `original_text` (`{"text", "source"}`, the source in that language), and all six versions are marked AI translations `from` that original language. `verify` checks the original word for word like any other sourced wording, and the source dialog shows it under the AI note.

## Corrections (D019)

When the edition or its scan has an obvious misprint inside the chosen words ("froin" for "from"), the quotation shows the corrected wording and records each change as `corrections: [{"printed", "reads"}]`. `verify` puts the printed form back and still finds the wording in the edition word for word.

## Countries (D018)

Every quotation lists its `origin`: country codes from `content/countries.json` (193 UN member states and 2 observer states). `python3 tools/quotes.py coverage` shows which countries have quotations and which are still missing. The aim is at least one quotation from every country; gaps without a lawful source stay visible.

## Checks

- `python3 tools/quotes.py check` checks structure offline: ids, themes, every language present, exactly one kind of provenance per version, the original language from a source when it is an app language.
- `python3 tools/quotes.py verify` downloads each `text_url` once (cached in `~/.cache/babunivibez/sources/`) and finds every sourced wording in it word for word. Only typography is normalized: quote marks (ignored, since old prints repeat them at every quoted line), dash styles, underscores for italics, spacing before punctuation, a trailing punctuation mark, old print forms (long s, a small e above a vowel for the umlaut) and words split by a hyphen at a line break.
- `tools/export_web.py` writes `web/wisdom-data.mjs`; `tools/test_web_content.py` (CI) checks that the bundle matches the library and contains no generated-text structures.

## Daily choice

The birthday and the day are read symbolically as before ([ALGORITHM.md](ALGORITHM.md)). Among the themes that have quotations, each theme weighs 2, plus 4 if it belongs to the birthday and 3 if it belongs to the day. One theme is drawn with the seeded SHA-256 draw, then one quotation of that theme. The language only chooses which version is shown, so every language shows the same quotation. `tools/library.py` is the Python reference; `tools/test_web_engine.mjs` checks that it agrees with `web/engine.mjs`.

## Status

| Date | Quotations | Sources | Note |
| --- | --- | --- | --- |
| 2027-01-01 | 103 | 32 editions + calendar | 36 rechecked earlier quotations, 67 from Tagore's *Stray Birds*; non-original languages are marked AI translations by Claude Opus 5.5 |
| 2027-01-01 | 167 | 35 editions + calendar | 64 French, German and Spanish proverbs from Bohn's *Polyglot of Foreign Proverbs* (1857): original and English wording both from the edition (the German in its 1857 spelling), the other four languages marked AI translations from the original |
| 2027-01-01 | 168 | 36 editions + calendar | Aristotle restored with the whole sentence from D. P. Chase's 1847 *Nicomachean Ethics* (Book II); content version 11. Whole sentences, no explanations ([CONTENT_STANDARD.md](CONTENT_STANDARD.md)) |
| 2027-01-01 | 239 | 36 editions + calendar | 31 verses of the *Dhammapada* (Müller 1881), 28 passages of Marcus Aurelius (Long 1862) and 12 of the *Tao Te Ching* (Legge 1891), each a whole verse or whole sentences; five earlier quotations that had been cut mid-sentence (Emerson, Gibran, Kabir, Booker T. Washington, Laozi 64) completed; content version 12 |
| 2027-01-01 | 298 | 37 editions + calendar | 28 sayings and fragments of Epictetus (*The Golden Sayings*, Hastings Crossley 1909) and 31 sayings of Confucius (Lyall 1909); the opening saying of the *Analects* completed; content version 13 |
| 2027-01-01 | 372 | 39 editions + calendar | 33 maxims of La Rochefoucauld in the French of 1678 with Bund and Friswell's English (1871), the other four languages marked AI translations from the French; 41 more aphorisms from Tagore's *Stray Birds*; content version 14 |
| 2027-01-01 | 406 | 65 editions + calendar | First world batch (D018): 34 quotations from 28 countries of Asia and the Pacific (Rumi, Khayyam, Rustaveli, Rizal in his Spanish, Adam Lindsay Gordon, Maori, Fijian, Samoan and Yap proverbs and more); the Dhammapada also counts for Nepal; 44 of 195 countries covered; content version 15 |
| 2027-01-01 | 449 | 94 editions + calendar | Second world batch: 43 quotations from 32 African countries (Ptah-hotep, Augustine, Terence, Aristippus of Cyrene, the Kebra Nagast, Edward Blyden, and proverbs recorded among the Wolof, Akan, Ewe, Fulani, Hausa, Swahili, Ganda, Sotho, Tswana, Kalanga, Malagasy and others); 76 of 195 countries covered; content version 16 |
| 2027-01-01 | 490 | 126 editions + calendar | Third world batch: 41 quotations from 35 European countries (Hávamál, Amiel and Maeterlinck in their French, Ebner-Eschenbach in her German, Daukantas in his Lithuanian, Shevchenko, Bjørnson, Carmen Sylva, the Triads of Ireland, Prešeren's Zdravljica, and proverbs collected by Bohn, Kelly, Christy, Dozon, Slaveykov, Hrubý, Záturecký and Karadžić); 105 of 195 countries covered; content version 17 |
| 2027-01-01 | 525 | 148 editions + calendar | Fourth world batch: 35 quotations from 21 countries of the Americas (Hernández, Martí, Darío, Rodó, Bolívar, Bello, Nervo, Barrett, Miró, González Prada, Molina, Silva, Mera, Chavarría in their Spanish; Montgomery; Machado de Assis; Creole, Dominican, Jamaican and Bahamian proverbs); 126 of 195 countries covered; content version 18 |
| 2027-01-01 | 558 | 181 editions + calendar | Gap batches: 33 quotations for 29 more countries (Qatar, the Emirates, Jordan, Yemen, Kazakhstan, Kyrgyzstan, Turkmenistan, Mongolia, Vietnam, Cambodia, Laos; Bosnia and Herzegovina, Moldova, Luxembourg, Liechtenstein, Andorra, Monaco, the Holy See; Suriname, Bolivia, Guatemala, Barbados, Saint Kitts and Nevis; Tonga, the Marshall Islands, Kiribati, the Solomon Islands, Tuvalu, Palau); 155 of 195 countries covered; content version 19 |
| 2027-01-01 | 561 | 184 editions + calendar | D019 open corrections: Imam Ahmad bin Said of Oman, Saint Marinus of San Marino and a Vietnamese song restored with their scan errors corrected; 157 of 195 countries covered; content version 20 |
| 2027-01-01 | 619 | 223 editions + calendar | Africa and the last gaps (D019): 32 African sayings (Irle, van der Burgt, Classe, Grébert, Nekes, Reinisch, Schlenker, Arnaud, Gaden, Baker, Schuchardt, Melland; and in their own languages Baoulé, Mooré, Guinea-Bissau Kriol, Gbaya, Bubi, siSwati, Seychellois Creole, Shimaore, Sudanese Arabic) and 26 from the Gulf, Malta, the Maldives, Papua New Guinea, Vanuatu, the Caribbean, Guyana and El Salvador (Masferrer); 191 of 195 countries covered; content version 21 |
| 2027-01-01 | 700 | 304 editions + calendar | Every country: Bhutan (Dzongkha sayings), Brunei (Syair Rakis), Timor-Leste (Tetum proverbs) and Nauru (Proverbs in Delaporte’s 1918 Nauruan Bible); 74 more quotations for countries that had only one; 172 countries now have at least two; 195 of 195 countries covered; content version 22 |
| 2027-01-02 | 1,009 | 449 editions + calendar | Goal of 1,000 reached: European classics in their own languages (Goethe, Nietzsche, Chamfort, Gracián, La Bruyère, Pascal, Cervantes, Antonio Machado, Joubert, Vauvenargues, Tegnér, Maironis, Victor Hugo, Concepción Arenal, Bécquer), English and classical writers (Emerson, Thoreau, Whitman, Dickinson, Twain, Shakespeare, Heraclitus, Aesop, Seneca, Cicero, Zhuangzi, Mencius, the Upanishads, the Panchatantra, Saadi, Hafiz), 85 proverbs in 25 languages from Wikiquote, and more for the countries that had only one (Maeterlinck and Amiel in French, Lawson, Paterson, Rizal in Spanish); content version 23 |

Target: 1,000 quotations, with published public-domain translations used where they can be found and checked.
