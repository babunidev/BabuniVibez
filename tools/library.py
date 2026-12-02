"""Direct offline library and daily message reference engine."""
import argparse
import json
import sqlite3
from contextlib import closing
from datetime import date
from pathlib import Path
from prototype import (ROOT, THEMES, ALL_THEMES, RELATED, WEST, ANIMALS,
                       ELEMENTS, Draw, digest, compile_fixture)

SCHEMA = """
PRAGMA foreign_keys=ON;
PRAGMA user_version=2;
CREATE TABLE sources(id TEXT PRIMARY KEY, tradition TEXT NOT NULL, author TEXT NOT NULL, title TEXT NOT NULL, edition TEXT NOT NULL, url TEXT NOT NULL, rights TEXT NOT NULL);
CREATE TABLE themes(id TEXT PRIMARY KEY, definition TEXT NOT NULL);
CREATE TABLE texts(id TEXT PRIMARY KEY, source_id TEXT NOT NULL REFERENCES sources(id), kind TEXT NOT NULL, theme TEXT NOT NULL REFERENCES themes(id), role TEXT, text TEXT NOT NULL, locator TEXT NOT NULL);
CREATE TABLE templates(id TEXT PRIMARY KEY, roles_json TEXT NOT NULL, max_chars INTEGER NOT NULL);
CREATE TABLE chinese_new_year(year INTEGER PRIMARY KEY, month_day TEXT NOT NULL, source_id TEXT NOT NULL REFERENCES sources(id));
CREATE TABLE metadata(key TEXT PRIMARY KEY, value TEXT NOT NULL);
"""


def build():
    """Package original writing and sourced additions without manual approvals."""
    db = sqlite3.connect(':memory:')
    db.executescript(SCHEMA)
    db.execute("INSERT INTO sources VALUES (?,?,?,?,?,?,?)", (
        'original.babunivibez', 'BabuniVibez', 'BabuniVibez / ChatGPT',
        'Original daily messages', 'M2 collection', '', 'Original project writing'))
    # Existing fixture reader is reused solely as a content loader.
    with closing(compile_fixture()) as original:
        db.executemany('INSERT INTO themes VALUES (?,?)',
                       [(i.removeprefix('theme.'), d) for i,d in original.execute('SELECT id,definition FROM themes ORDER BY id')])
        rows = original.execute("""SELECT e.id,e.kind,et.theme_id,f.role,t.text
            FROM wisdom_entries e JOIN translations t ON e.id=t.entry_id
            JOIN entry_themes et ON et.entry_id=e.id LEFT JOIN fragments f ON f.entry_id=e.id
            ORDER BY e.id""")
        db.executemany('INSERT INTO texts VALUES (?,?,?,?,?,?,?)',
                       [(i,'original.babunivibez',k,th.removeprefix('theme.'),r,t,'original project collection') for i,k,th,r,t in rows])
        db.executemany('INSERT INTO templates VALUES (?,?,?)',
                       [(i,r,120 if i=='draft.template.9' else 300) for i,r in original.execute('SELECT id,roles_json FROM templates ORDER BY id')])
    materials = [json.loads(p.read_text(encoding='utf-8')) for p in sorted((ROOT/'content').glob('world_wisdom*.json'))]
    for s in [s for material in materials for s in material['sources']]:
        db.execute('INSERT INTO sources VALUES (?,?,?,?,?,?,?)',
                   [s[k] for k in ('id','tradition','author','title','edition','url','rights')])
    for e in [e for material in materials for e in material['entries']]:
        db.execute('INSERT INTO texts VALUES (?,?,?,?,?,?,?)',
                   (e['id'],e['source_id'],e['kind'],e['theme'],e.get('role'),e['text'],e['locator']))
    calendar = json.loads((ROOT/'knowledge/chinese_new_year.json').read_text(encoding='utf-8'))
    db.execute('INSERT INTO sources VALUES (?,?,?,?,?,?,?)', (
        calendar['source'], 'Chinese lunisolar calendar', 'ChineseZodiac.com',
        'Chinese New Year dates', '1901–2100 plus 1900 context', calendar['reference'],
        calendar['attribution']+' '+calendar['license']+' '+calendar['adaptation']))
    db.executemany('INSERT INTO chinese_new_year VALUES (?,?,?)',
                   [(int(y),d,calendar['source']) for y,d in sorted(calendar['dates'].items())])
    db.executemany('INSERT INTO metadata VALUES (?,?)',
                   [('schema_version','2'),('content_version','9'),('rules_version','3'),('locale','en')])
    db.commit()
    return db


def profile(db, day):
    n = day.month*100+day.day
    sign, theme = 'capricorn','patience'
    for boundary, name, topic in WEST:
        if n >= boundary:
            sign, theme = name, topic
    number = 1+(sum(int(c) for c in day.isoformat() if c.isdigit())-1)%9
    topics = [THEMES[day.weekday()],THEMES[number-1],THEMES[day.month-1],theme]
    result = db.execute('SELECT month_day FROM chinese_new_year WHERE year=?',(day.year,)).fetchone()
    animal=element=None
    if result:
        year = day.year-(day.strftime('%m-%d') < result[0])
        animal=ANIMALS[(year-1984)%12]
        element=ELEMENTS[((year-1984)%10)//2]
        topics.extend([THEMES[(year-1984)%12],THEMES[((year-1984)%10)//2+7]])
    return {'western':sign,'chinese':animal,'element':element,'weekday':day.isoweekday(),
            'number':number,'themes':sorted(set(topics)|{t for topic in topics for t in RELATED[topic]})}


def daily(db,birth,day,seed):
    meta=dict(db.execute('SELECT key,value FROM metadata'))
    rng=Draw(digest(birth,day,seed,int(meta['rules_version']),int(meta['content_version'])))
    b,d=profile(db,date.fromisoformat(birth)),profile(db,date.fromisoformat(day))
    def weight(theme):
        return 2+4*(theme in b['themes'])+3*(theme in d['themes'])
    quotes=db.execute("SELECT id,theme,text,source_id,locator FROM texts WHERE kind='quote' ORDER BY id").fetchall()
    mode=rng.choose(['quote','compose','complete'],[25,60,15]) if quotes else rng.choose(['compose','complete'],[60,40])
    if mode=='quote':
        q=rng.choose(quotes,[weight(r[1]) for r in quotes])
        reflections=db.execute("SELECT id,text FROM texts WHERE source_id=? AND theme=? AND kind='adaptation' ORDER BY id",(q[3],q[1])).fetchall()
        reflection=rng.choose(reflections)
        source=db.execute('SELECT author,title,edition,url FROM sources WHERE id=?',(q[3],)).fetchone()
        return {'mode':'quote','theme':q[1],'ids':[q[0],reflection[0]],'text':'“'+q[2]+'” '+reflection[1],
                'quote':q[2],'reflection':reflection[1],'attribution':dict(zip(('author','title','edition','url'),source))|{'locator':q[4]}}
    themes=sorted(ALL_THEMES)
    theme=rng.choose(themes,[weight(t) for t in themes])
    rows=db.execute('SELECT id,text,role,source_id,kind FROM texts WHERE theme=? AND kind!=? ORDER BY id',(theme,'quote')).fetchall()
    complete=[r for r in rows if r[2] is None]
    selected=[]
    if mode=='compose':
        template,roles,cap=rng.choose(db.execute('SELECT id,roles_json,max_chars FROM templates ORDER BY id').fetchall())
        selected=[rng.choose([r for r in rows if r[2]==role]) for role in json.loads(roles)]
        if len(' '.join(r[1] for r in selected))>cap:
            selected=[]
    if not selected:
        selected=[rng.choose(complete)]
        mode='complete'
    result={'mode':mode,'theme':theme,'ids':[r[0] for r in selected],'text':' '.join(r[1] for r in selected)}
    if selected[0][4]=='adaptation':
        source=db.execute('SELECT author,title,edition,url FROM sources WHERE id=?',(selected[0][3],)).fetchone()
        result['inspired_by']=dict(zip(('author','title','edition','url'),source))
    return result


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--build',type=Path,help='write complete local SQLite library')
    parser.add_argument('--database',type=Path,help='read an existing library offline')
    parser.add_argument('--birth')
    parser.add_argument('--day')
    parser.add_argument('--seed')
    args=parser.parse_args()
    if args.build:
        if args.build.exists():
            parser.error('output already exists; choose a fresh path')
        if args.database or any((args.birth,args.day,args.seed)):
            parser.error('use build or daily mode, not both')
        with closing(build()) as db, closing(sqlite3.connect(args.build)) as out:
            db.backup(out)
        return
    if not all((args.birth,args.day,args.seed)):
        parser.error('daily mode requires --birth, --day and --seed')
    db=sqlite3.connect(args.database.resolve().as_uri()+'?mode=ro',uri=True) if args.database else build()
    with closing(db):
        print(json.dumps(daily(db,args.birth,args.day,args.seed),ensure_ascii=False,indent=2))


if __name__=='__main__':
    main()
