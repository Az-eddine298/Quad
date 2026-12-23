import base64, hashlib, json, re, secrets, sqlite3, time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from http.cookies import SimpleCookie
from contextlib import closing

from schema import migrate
from features import dispatch, throttle, recover, changed
ROOT = Path(__file__).resolve().parent
DB = ROOT / 'quad.db'
def connect():
    db = sqlite3.connect(DB, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute('pragma foreign_keys=on')
    return db

def setup():
    with closing(connect()) as db, db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT,email TEXT UNIQUE,salt BLOB,pw BLOB,bio TEXT);
        CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,u REFERENCES users,expires INTEGER);
        CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY AUTOINCREMENT,u REFERENCES users,body TEXT,image TEXT,t INTEGER,story INTEGER);
        CREATE TABLE IF NOT EXISTS likes(u REFERENCES users,p REFERENCES posts ON DELETE CASCADE,PRIMARY KEY(u,p));
        CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY,u REFERENCES users,p REFERENCES posts ON DELETE CASCADE,body TEXT,t INTEGER);
        CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,u REFERENCES users,dest REFERENCES users,body TEXT,t INTEGER,seen INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS alerts(id INTEGER PRIMARY KEY,u REFERENCES users,dest REFERENCES users,p REFERENCES posts ON DELETE CASCADE,body TEXT,t INTEGER,seen INTEGER DEFAULT 0);
        """)
        migrate(db,DB)
        if not db.execute('select 1 from users').fetchone():
            for i,(name,bio,post,story) in enumerate([
                ('Salma Idrissi','Photography club','Golden hour photo walk this Friday! Meet at the library steps at 5 pm. Bring your phone or camera.','Scouting spots for Friday 📷'),
                ('Adam Benali','Computer science','Anyone studying for AWS Cloud Practitioner? I booked study room B for 3 pm.','Cloud study group ☁️'),
                ('Lina Amrani','Student life','We need two more players for basketball after class. Who’s in?','See you on the court 🏀')],1):
                db.execute('insert into users(name,bio) values(?,?)',(name,bio))
                for s,b in enumerate([post,story]):
                    db.execute('insert into posts(u,body,image,t,story) values(?,?,?,?,?)',(i,b,'campus.svg' if i==1 else '',int(time.time())-i*720,s))

def check(ok,msg='Invalid request'):
    if not ok:
        raise ValueError(msg)

def digest(password,salt):
    return hashlib.pbkdf2_hmac('sha256',password.encode(),salt,600000)

def api(db,a,d,token):
    q=db.execute
    def rows(sql,*args):
        return [dict(r) for r in q(sql,args)]
    def field(key,size):
        x=d.get(key,'')
        check(isinstance(x,str) and len(x)<=size,'Check length of '+key)
        return x.strip()
    now=int(time.time())
    if a in ('join','login','recover'):
        throttle('auth',20)
        email=field('email',254).lower()
        check(re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+',email),'Enter a valid email')
        pw=d.get('pw')
        check(isinstance(pw,str) and 8<=len(pw)<=256,'Use 8–256 characters for your password')
        if a=='recover':
            return recover(db,email,field('code',100),pw,digest)
        if a=='join':
            name=field('name',40)
            check(name,'Enter your name')
            salt=secrets.token_bytes(16)
            q("insert into users(name,email,salt,pw,bio) values(?,?,?,?,'')",(name,email,salt,digest(pw,salt)))
            lang=d.get('lang','en')
            check(lang in ('en','fr','ar'))
            q('update users set joined=?,prefs=? where email=?',(now,json.dumps({'lang':lang}),email))
        user=q('select * from users where email=?',(email,)).fetchone()
        check(user and secrets.compare_digest(user['pw'],digest(pw,user['salt'])),'Incorrect login')
        key=secrets.token_urlsafe(32)
        q('delete from sessions where token=? or expires<=?',(token,now))
        q('insert into sessions values(?,?,?,?)',(key,user['id'],now+604800,now))
        return {'cookie':key}
    if a=='logout':
        q('delete from sessions where token=?',(token,))
        return {'cookie':''}
    session=q('select u from sessions where token=? and expires>?',(token,now)).fetchone()
    if not session:
        return {'guest':True}
    u=session[0]
    return dispatch(db,u,a,d,field,token,digest)

class Handler(BaseHTTPRequestHandler):
    def reply(self,data,mime='application/json',cookie=None):
        self.send_response(200)
        self.send_header('Content-Type',mime+'; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'")
        if cookie is not None:
            self.send_header('Set-Cookie',f'quad={cookie}; HttpOnly; SameSite=Strict; Path=/; Max-Age={604800 if cookie else 0}')
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        files={'/':('index.html','text/html'),'/style.css':('style.css','text/css'),'/app.js':('app.js','text/javascript'),'/campus.svg':('campus.svg','image/svg+xml')}
        files['/i18n.js']=('i18n.js','text/javascript')
        if self.path not in files:
            return self.send_error(404)
        name,mime=files[self.path]
        self.reply((ROOT/'static'/name).read_bytes(),mime)
    def do_POST(self):
        try:
            check(self.headers.get('X-Quad')=='1' and self.headers.get('Host') in ('127.0.0.1:8000','localhost:8000'))
            n=int(self.headers.get('Content-Length','0'))
            check(0<n<=8500000,'Photo too large')
            data=json.loads(self.rfile.read(n))
            check(isinstance(data,dict))
            check(all(isinstance(v,str) for v in data.keys()))
            cookie=SimpleCookie(self.headers.get('Cookie','')).get('quad')
            with closing(connect()) as db, db:
                db.execute('begin immediate')
                result=api(db,self.path[1:],data,cookie.value if cookie else '')
                if db.total_changes and self.path not in ('/state','/live','/typing'):
                    changed()
        except sqlite3.IntegrityError:
            result={'error':'Email already registered or invalid selection'}
        except (ValueError,TypeError,OverflowError,sqlite3.Error):
            import sys
            e=sys.exc_info()[1]
            result={'error':str(e) if type(e)==ValueError else 'Invalid request'}
        key=result.pop('cookie',None)
        self.reply(json.dumps(result).encode(),cookie=key)

if __name__=='__main__':
    setup()
    print('Open http://127.0.0.1:8000   -   Ctrl+C to stop')
    ThreadingHTTPServer(('127.0.0.1',8000),Handler).serve_forever()
