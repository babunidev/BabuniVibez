import 'dart:convert';
import 'package:crypto/crypto.dart';

typedef Row = Map<String, dynamic>;

String civilDate(DateTime d) =>
    '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

DateTime parseCivil(String text) {
  final d = DateTime.tryParse(text);
  if (!RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(text) ||
      d == null || civilDate(d) != text || d.year < 1901 || d.year > 2100) {
    throw const FormatException('Unsupported calendar date');
  }
  return DateTime(d.year, d.month, d.day);
}

class _Draw {
  _Draw(this.digest);
  final List<int> digest;
  int counter = 0;
  T choose<T>(List<T> items, [List<int>? weights]) {
    final w = weights ?? List.filled(items.length, 1);
    final total = w.fold<int>(0, (a, b) => a + b);
    if (items.isEmpty || w.length != items.length || total <= 0 ||
        w.any((n) => n < 0)) throw StateError('Invalid content selection');
    final bound = BigInt.one << 64;
    final size = BigInt.from(total);
    final limit = bound - bound % size;
    BigInt n;
    do {
      if (counter >= 0x100000000) throw StateError('Draw counter exhausted');
      final bytes = [for (final shift in [24,16,8,0]) (counter >> shift) & 255];
      counter++;
      n = BigInt.zero;
      for (final byte in sha256.convert([...digest, ...bytes]).bytes.take(8)) {
        n = (n << 8) | BigInt.from(byte);
      }
    } while (n >= limit);
    var index = (n % size).toInt();
    for (var i = 0; i < items.length; i++) {
      if (index < w[i]) return items[i];
      index -= w[i];
    }
    throw StateError('Invalid selection');
  }
}

class DailyWisdom {
  const DailyWisdom(this.text, this.theme, this.ids,
      {this.quote, this.reflection, this.source, this.locator});
  final String text, theme;
  final List<String> ids;
  final String? quote, reflection, locator;
  final Row? source;
}

class WisdomLibrary {
  WisdomLibrary(String json) : data = jsonDecode(json) as Row;
  final Row data;
  List<Row> rows(String key) =>
      (data[key] as List).map((e) => Map<String,dynamic>.from(e as Map)).toList();
  Map<String,String> get metadata => {
    for (final r in rows('metadata')) r['key'] as String: r['value'] as String
  };
  Row get symbolism => data['symbolism'] as Row;
  List<String> strings(String key) => List<String>.from(symbolism[key] as List);

  Set<String> themesFor(DateTime d) {
    final base = strings('base_themes');
    final n = d.month * 100 + d.day;
    String theme = 'patience';
    for (final item in symbolism['western'] as List) {
      final band = item as List;
      if (n >= (band[0] as int)) theme = band[2] as String;
    }
    final number = 1 + (civilDate(d).replaceAll('-', '').split('')
        .map(int.parse).reduce((a,b) => a+b)-1) % 9;
    final topics = <String>{base[d.weekday-1], base[number-1], base[d.month-1], theme};
    final boundaries = {for(final r in rows('chinese_new_year'))
        r['year'] as int: r['month_day'] as String};
    final boundary = boundaries[d.year];
    if (boundary != null) {
      final year = d.year - (civilDate(d).substring(5).compareTo(boundary) < 0 ? 1 : 0);
      topics.add(base[(year-1984)%12]);
      topics.add(base[((year-1984)%10)~/2+7]);
    }
    final related = symbolism['related'] as Map;
    final result = {...topics};
    for(final t in topics) {
      result.addAll(List<String>.from(related[t] as List));
    }
    return result;
  }

  DailyWisdom daily(String birth, String day, String seed) {
    final b = parseCivil(birth), d = parseCivil(day);
    if (b.isAfter(d) || !RegExp(r'^[0-9a-f]{32}$').hasMatch(seed)) {
      throw const FormatException('Invalid profile');
    }
    final meta = metadata;
    final digest = sha256.convert(utf8.encode(
        'BV1|$birth|$day|$seed|${meta['rules_version']}|${meta['content_version']}')).bytes;
    final rng = _Draw(digest);
    final bt = themesFor(b), dt = themesFor(d);
    int weight(String t) => 2 + (bt.contains(t)?4:0) + (dt.contains(t)?3:0);
    final texts = rows('texts')..sort((a,b)=>(a['id'] as String).compareTo(b['id'] as String));
    final sources = {for(final s in rows('sources')) s['id'] as String:s};
    final quotes = texts.where((r)=>r['kind']=='quote').toList();
    final mode = quotes.isEmpty
        ? rng.choose(['compose','complete'],[60,40])
        : rng.choose(['quote','compose','complete'],[25,60,15]);
    if (mode=='quote') {
      final q = rng.choose(quotes,quotes.map((r)=>weight(r['theme'] as String)).toList());
      final notes = texts.where((r)=>r['source_id']==q['source_id'] &&
          r['theme']==q['theme'] && r['kind']=='adaptation').toList();
      final note = rng.choose(notes);
      final quote = q['text'] as String, reflection = note['text'] as String;
      return DailyWisdom('“$quote” $reflection',q['theme'] as String,
          [q['id'] as String,note['id'] as String],quote:quote,reflection:reflection,
          source:sources[q['source_id']],locator:q['locator'] as String);
    }
    final themes = strings('all_themes')..sort();
    final theme = rng.choose(themes,themes.map(weight).toList());
    final candidates = texts.where((r)=>r['theme']==theme && r['kind']!='quote').toList();
    final complete = candidates.where((r)=>r['role']==null).toList();
    List<Row> selected = [];
    if(mode=='compose') {
      final templates = rows('templates')..sort((a,b)=>(a['id'] as String).compareTo(b['id'] as String));
      final template = rng.choose(templates);
      for(final role in jsonDecode(template['roles_json'] as String) as List) {
        selected.add(rng.choose(candidates.where((r)=>r['role']==role).toList()));
      }
      if(selected.map((r)=>r['text'] as String).join(' ').runes.length > (template['max_chars'] as int)) selected = [];
    }
    if(selected.isEmpty) selected = [rng.choose(complete)];
    return DailyWisdom(selected.map((r)=>r['text'] as String).join(' '),theme,
      selected.map((r)=>r['id'] as String).toList(),
      source:selected.first['kind']=='adaptation'?sources[selected.first['source_id']]:null);
  }
}
