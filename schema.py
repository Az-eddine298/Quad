"""Additive migration for Quad v1. No existing table is replaced."""
from contextlib import closing
import sqlite3
from pathlib import Path

columns = {
 'users': 'info TEXT DEFAULT "{}", prefs TEXT DEFAULT "{}", joined INTEGER DEFAULT 0, recovery BLOB, online INTEGER DEFAULT 0, typing INTEGER DEFAULT 0, typed INTEGER DEFAULT 0',
 'posts': 'aud TEXT DEFAULT "public", extra TEXT DEFAULT "[]", original INTEGER REFERENCES posts ON DELETE CASCADE, club INTEGER REFERENCES clubs ON DELETE CASCADE, pinned INTEGER DEFAULT 0, doc TEXT DEFAULT ""',
 'likes': 'kind TEXT DEFAULT "Like"',
 'comments': 'parent INTEGER REFERENCES comments ON DELETE CASCADE',
 'messages': 'club INTEGER REFERENCES clubs ON DELETE CASCADE, attachment TEXT DEFAULT ""',
 'alerts': 'kind TEXT, target INTEGER, tag TEXT',
 'sessions': 'started INTEGER DEFAULT 0'
}
sql="""
CREATE TABLE IF NOT EXISTS links(u REFERENCES users ON DELETE CASCADE,v REFERENCES users ON DELETE CASCADE,kind TEXT,PRIMARY KEY(u,v,kind),CHECK(u<>v));
CREATE TABLE IF NOT EXISTS marks(u REFERENCES users ON DELETE CASCADE,p REFERENCES posts ON DELETE CASCADE,kind TEXT,PRIMARY KEY(u,p,kind));
CREATE TABLE IF NOT EXISTS clubs(id INTEGER PRIMARY KEY AUTOINCREMENT,u REFERENCES users ON DELETE CASCADE,title TEXT,body TEXT,pic TEXT,category TEXT,private INTEGER);
CREATE TABLE IF NOT EXISTS members(g REFERENCES clubs ON DELETE CASCADE,u REFERENCES users ON DELETE CASCADE,role TEXT,PRIMARY KEY(g,u));
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,u REFERENCES users ON DELETE CASCADE,title TEXT,body TEXT,pic TEXT,place TEXT,start INTEGER);
CREATE TABLE IF NOT EXISTS attendance(e REFERENCES events ON DELETE CASCADE,u REFERENCES users ON DELETE CASCADE,status TEXT,PRIMARY KEY(e,u));
CREATE TABLE IF NOT EXISTS receipts(m REFERENCES messages ON DELETE CASCADE,u REFERENCES users ON DELETE CASCADE,PRIMARY KEY(m,u));
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY,u REFERENCES users ON DELETE SET NULL,kind TEXT,target INTEGER,reason TEXT,t INTEGER);
CREATE INDEX IF NOT EXISTS inbox ON messages(dest,u,id);
CREATE INDEX IF NOT EXISTS timeline ON posts(story,id);
CREATE INDEX IF NOT EXISTS discussion ON comments(p,id);
CREATE INDEX IF NOT EXISTS activity ON alerts(dest,id);
CREATE INDEX IF NOT EXISTS reverse_links ON links(v,kind);
CREATE INDEX IF NOT EXISTS post_likes ON likes(p);
CREATE INDEX IF NOT EXISTS membership ON members(u,g);
"""
def migrate(db,path):
    version=db.execute('pragma user_version').fetchone()[0]
    if version==1:
        return
    if version:
        raise RuntimeError('Unknown Quad database version')
    if db.execute('select 1 from users').fetchone():
        file=Path(str(path)+'.v1.bak')
        if not file.exists():
            with closing(sqlite3.connect(file)) as dest:
                db.backup(dest)
    db.execute('BEGIN IMMEDIATE')
    for line in sql.strip().splitlines():
        db.execute(line)
    for table,items in columns.items():
        for item in items.replace('"',"'").split(', '):
            db.execute(f'ALTER TABLE {table} ADD COLUMN {item}')
    db.execute("update alerts set kind=case when body='liked your post' then 'reaction' else 'comment' end")
    db.execute('pragma user_version=1')
    db.commit()
