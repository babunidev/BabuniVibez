# Direct offline wisdom library

2026-12-01 — current reference implementation. The creative asked to use the available material directly, without manual approval steps. The old review infrastructure is retained only as historical development work.

## Material now included

- 40 themes, 120 original complete messages, 160 sentence fragments and 10 templates from the existing project.
- 9 historical quote excerpts and 18 original source-inspired reflections from Stoicism, Taoism, Buddhism, Confucianism, Hindu traditions, Jewish/Christian scripture, Islam and Old Norse literature. See [source data](../content/world_wisdom.json) for each author, edition, passage and link. Quotations are brief excerpts of historical translations; adaptations are distinct original text.
- 201 factual Chinese New Year boundaries from 1900 to 2100. [Data and attribution](../knowledge/chinese_new_year.json) include the publisher's CC BY 4.0 notice for 1901–2100, the published table reference, and the 1900 context. The 56 previous values match the expanded transcription. Future dates may be revised.

No human approval flags or reviewer records. Source identity, attribution and real reuse terms remain part of the content.

## Run locally

```sh
python3 tools/library.py --build /tmp/wisdom.sqlite
python3 tools/library.py --database /tmp/wisdom.sqlite --birth 1990-03-15 --day 2026-12-01 --seed 00000000000000000000000000000000
```

All inputs above are synthetic. Alternatively omit --database to compile in memory. The database is a local SQLite schema-2 artifact containing sources, themes, texts, templates, calendar dates and metadata; it contains no user records. Daily generation uses a local date and seed. The historical quotation path preserves attribution separately from the original reflection. Symbolic mappings are creative associations rather than claims about a person's actual traits. The build reuses the existing prototype fixture reader solely for original source data; its historical approval fields do not enter the new database.

## Implementation and evidence

ChatGPT (GPT-6.2) researched the source editions, transcribed the date table, wrote the direct builder and selector, and revised the project direction. Static data check: 201 consecutive year values; all dates fall within Jan 21–Feb 20; all 56 previous boundary values match. The Python execution environment could not resolve GitHub for a local checkout, so no complete runtime or device test is claimed in this commit. No generated database binary or mobile app has been committed. The intended selection mix, calendar convention and schema version are implementation choices. Actual platform scheduling remains outstanding.

## Content version 4 and mobile export

The builder now reads all `content/world_wisdom*.json` collections. [Expansion](../content/world_wisdom_expansion.json) adds 13 historical-work references and 26 original inspired reflections (not verbatim quotations). Expected totals: 333 text records, 22 historical-work references, 9 exact-quote records, 44 inspired reflections, 120 original messages and 160 fragments. The new references are bibliographic pointers; no new edition verification is claimed. Content version 4, rules version 3.

Run `python3 tools/export_mobile.py app/assets/wisdom.json` to export the content tables and symbolic constants as a self-contained JSON asset. This is a proposed alternative transport format for mobile integration; SQLite remains the reference builder. No asset was generated or Python execution verified in this session. The future app must bundle its asset, never download it at runtime.

## Bundled mobile data

The [first mobile prototype](MOBILE_PROTOTYPE.md) includes `app/assets/wisdom.json`, assembled directly from canonical source data by the connector. It contains 333 text records and all current constants; no Python exporter execution or parity check was performed for this asset. The Dart implementation reads it locally. No new historical material was added in this step.

## W5 content v5

The direct builder now preserves optional fragment roles from world_wisdom collections. The new W5 collection adds eight historical excerpts, sixteen inspired reflections and eighty original fragments. Web bundle totals 437, with 32 source records and the same 40 themes, 201 calendar dates and 10 templates. Cache and content version updated; native asset intentionally remains at v4. A semantic comparison of the canonical exporter and the web bundle is now a CI step; no claim of v5 execution until results arrive.

## W5 content v6

The direct English builder includes forty additional complete originals. Web export also includes content/web_translations.json (80 German and 80 Swedish messages). The canonical comparison normalizes JSON tuples/lists; prior v5 comparison failed at symbolism. Content v6, rules v3, 477 English records. Localized selection is implemented in the web engine; the Python reference remains English. See [localization](LOCALIZATION.md).

## Complete localization of content v6

The English canonical library is unchanged. The web translation map now covers all 477 record IDs for both de and sv; same daily IDs in all three languages. The Python English reference remains unchanged. The web exporter and canonical content comparison include the complete map. See [localization](LOCALIZATION.md).

## Content version 7

The direct loader includes content/world_wisdom_w6.json (178 new records) and the canonical web translation map covers all 655 records in both German and Swedish. Source edition metadata and new locators are localized. Rules version 3 unchanged; the content version change can select a different message on the update day. The web bundle is 655 records, 40 themes, 36 source records; the deferred native asset is not updated. Automated export/runtime verification is pending.

## Content version 8

The direct loader includes world_wisdom_w7_proverbs.json and world_wisdom_w7_original.json; the canonical web translation map covers all 771 records. Proverbs use the existing quote/reflection mechanism. Nine new source records bring the total to 45. Rules version 3 and D010 one-tap update behavior remain unchanged. The content version changes to 8, so a release can change the message selected on the update day. The native asset remains deferred. Runtime checks pending.

## Content version 9

The direct loader includes `world_wisdom_w8_original.json` and `world_wisdom_w8_voices.json`. The English canonical collection contains 1,000 records: 320 complete originals, 520 fragments, 120 adaptations and 40 quotation records; 54 source records and the same 40 themes. Both translated maps cover all 1,000 IDs. Content/rules versions 9/3; the new cache fingerprints cover the bundled data and localized source dictionary. Selection on the update day may change because the content version changes. No change to the selection algorithm, interface or deferred native asset. Static structural verification passed; new CI and deployment pending.

## French localization

Content/rules versions remain 9/3. The canonical English library is unchanged (1,000 records, 54 sources, 40 themes). French adds a third complete translation map alongside German and Swedish, for 4,000 localized text versions including English. The same daily selection applies in every language; no external translation or runtime network dependency. Updated release fingerprints distinguish the French localization. Deferred native assets remain unchanged.

## Lithuanian localization

Content/rules versions remain 9/3. The canonical English library is unchanged (1,000 records, 54 sources, 40 themes). Lithuanian joins the German, Swedish and French translation maps, for 5,000 localized text versions including English. The same daily selection applies in every language; no external translation or runtime network dependency. Updated release fingerprints distinguish the Lithuanian localization. Deferred native assets remain unchanged.

## Spanish localization

Content/rules versions remain 9/3. The canonical English library is unchanged (1,000 records, 54 sources, 40 themes). Spanish joins the German, Swedish, French and Lithuanian translation maps, for 6,000 localized text versions including English. The same daily selection applies in every language; no external translation or runtime network dependency. Updated release fingerprints distinguish the Spanish localization. Deferred native assets remain unchanged.
