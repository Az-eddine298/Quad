import time, secrets, hashlib, base64, json, re, threading
from collections import defaultdict, deque

hits=defaultdict(deque)
lock=threading.Lock()
revision=secrets.randbelow(10**9)
def changed():
    global revision
    revision+=1
def check(condition,msg='Invalid request'):
    if not condition:
        raise ValueError(msg)

def throttle(key,limit):
    now=time.monotonic()
    with lock:
        history=hits[key]
        while history and history[0]<now-60:
            history.popleft()
        check(len(history)<limit,'Try again in a minute')
        history.append(now)

def recover(db,email,code,pw,digest):
    row=db.execute('select recovery,id from users where email=?',(email,)).fetchone()
    check(row and row[0] and secrets.compare_digest(row[0],hashlib.sha256(code.encode()).digest()),'Incorrect login')
    reset(db,row[1],pw,digest)
    return {}

def reset(db,u,pw,digest):
    salt=secrets.token_bytes(16)
    db.execute('update users set pw=?,salt=?,recovery=null where id=?',(digest(pw,salt),salt,u))
    db.execute('delete from sessions where u=?',(u,))

def media(s,docs=False):
    if s is None or s=='':
        return ''
    check(isinstance(s,str) and len(s)<=2000000 and ',' in s,'Invalid file')
    kind,payload=s.split(',',1)
    raw=base64.b64decode(payload,validate=True)
    check(0<len(raw)<=1500000,'Photo too large')
    if docs and kind=='data:application/pdf;base64':
        check(raw.startswith(b'%PDF-') and b'%%EOF' in raw[-1024:],'Invalid file')
    else:
        check(kind=='data:image/jpeg;base64' and raw.startswith(b'\xff\xd8\xff') and raw.endswith(b'\xff\xd9'),'Invalid file')
        # Verify a JPEG frame and its dimensions before storage.
        pos=2
        while pos+9<len(raw) and raw[pos]==255:
            marker=raw[pos+1]
            size=int.from_bytes(raw[pos+2:pos+4],'big')
            check(size>=2 and pos+2+size<=len(raw),'Invalid file')
            if marker in (192,193,194):
                h=int.from_bytes(raw[pos+5:pos+7],'big')
                w=int.from_bytes(raw[pos+7:pos+9],'big')
                check(0<w<=4096 and 0<h<=4096 and b'\xff\xda' in raw[pos+size:],'Invalid file')
                break
            pos+=2+size
        else:
            raise ValueError('Invalid file')
    return s

def dispatch(db,u,a,d,field,token,digest):
    q=db.execute
    now=int(time.time())
    def rows(sql,*args):
        return [dict(r) for r in q(sql,args)]
    def one(sql,*args):
        r=q(sql,args).fetchone()
        return r[0] if r else None
    def num(k):
        x=d.get(k,0)
        check(type(x)==int and abs(x)<2**53)
        return x
    p=num('id')
    body=field('body',2000)
    kind=field('kind',40)
    me=dict(q('select * from users where id=?',(u,)).fetchone())
    prefs=json.loads(me['prefs'])
    blocked={r[0] for r in q("select case when u=? then v else u end from links where kind='block' and ? in (u,v)",(u,u))}
    friends={r[0] for r in q("select v from links where u=? and kind='friend'",(u,))}
    roles=dict(q('select g,role from members where u=?',(u,)))
    def member(g):
        return roles.get(g) in ('admin','moderator','member')
    def student(v):
        check(v!=u and v not in blocked and one('select email from users where id=?',v))
    def allowed(v,aud):
        return v not in blocked and (v==u or aud=='public' or aud=='friends' and v in friends)
    def visible(i,depth=0):
        r=q('select u,aud,club,original,story,t from posts where id=?',(i,)).fetchone()
        if not r or depth>4 or not allowed(r[0],r[1]) or r[4] and r[5]<=now-86400:
            return False
        if r[2] and not member(r[2]) and one('select private from clubs where id=?',r[2]):
            return False
        return not r[3] or visible(r[3],depth+1)
    def notify(v,k,target,post=None,tag=''):
        if v==u or v in blocked or not one('select email from users where id=?',v):
            return
        if k in json.loads(one('select prefs from users where id=?',v)).get('mute',[]):
            return
        if tag:
            q('delete from alerts where dest=? and u=? and tag=?',(v,u,tag))
        q('insert into alerts(u,dest,p,body,t,kind,target,tag) values(?,?,?,?,?,?,?,?)',(u,v,post,k,now,k,target,tag))
    if a not in ('state','live','read','typing'):
        throttle(u,100)
    if a=='profile':
        name=field('name',40)
        check(name,'Enter your name')
        info=json.loads(me['info'])
        for k in ['university','department','major','year','location']:
            if k in d:
                info[k]=field(k,100)
        for k in ('avatar','cover'):
            if k in d:
                info[k]=media(d[k])
        q('update users set name=?,bio=?,info=? where id=?',(name,field('bio',150),json.dumps(info),u))
    elif a=='prefs':
        for key,choices in dict(theme='light dark system',accent='blue purple green orange',lang='en fr ar',profile='public friends private',posts='public friends private',stories='public friends private').items():
            if key in d:
                check(d[key] in choices.split())
                prefs[key]=d[key]
        if 'mute' in d:
            check(isinstance(d['mute'],list) and len(str(d['mute']))<400)
            prefs['mute']=d['mute']
        q('update users set prefs=? where id=?',(json.dumps(prefs),u))
    elif a in ('friend','accept','cancel','remove','follow','unfollow','block','unblock'):
        if a=='unblock':
            q("delete from links where u=? and v=? and kind='block'",(u,p))
            return {}
        student(p)
        if a=='block':
            q('delete from links where (u=? and v=?) or (u=? and v=?)',(u,p,p,u))
            q("insert into links values(?,?,'block')",(u,p))
        elif a=='friend':
            check(p not in friends and not one("select 1 from links where u=? and v=? and kind='request'",p,u))
            if q("insert or ignore into links values(?,?,'request')",(u,p)).rowcount:
                notify(p,'request',u,tag='request')
        elif a=='accept':
            check(q("delete from links where u=? and v=? and kind='request'",(p,u)).rowcount)
            q("insert into links values(?,?,'friend'),(?,?,'friend')",(u,p,p,u))
            notify(p,'accepted',u,tag='accepted')
        elif a in ('cancel','remove'):
            q('delete from links where kind=? and ((u=? and v=?) or (u=? and v=?))',('request' if a=='cancel' else 'friend',u,p,p,u))
        elif a=='follow':
            if q("insert or ignore into links values(?,?,'follow')",(u,p)).rowcount:
                notify(p,'follow',u,tag='follow')
        else:
            q("delete from links where u=? and v=? and kind='follow'",(u,p))
    elif a in ('post','story','share'):
        story=a=='story'
        g=num('club')
        check(not g or member(g) and not story)
        original=None
        if a=='share':
            check(visible(p) and not one('select story from posts where id=?',p))
            original=one('select original from posts where id=?',p) or p
        pics=d.get('pics',[])
        check(isinstance(pics,list) and len(pics)<=(1 if story else 4))
        pics=[media(s) for s in pics]
        doc=media(d.get('doc'),True)
        check(not doc or not story)
        image=pics[0] if pics else media(d.get('image'))
        check(body or image or doc or original,'Add text or a photo')
        aud=d.get('aud',prefs.get('stories' if story else 'posts','public'))
        check(aud in ('public','friends','private'))
        q('insert into posts(u,body,image,t,story,aud,extra,original,club,doc) values(?,?,?,?,?,?,?,?,?,?)',(u,body,image,now,int(story),aud,json.dumps(pics[1:]),original,g or None,doc))
    elif a in ('delete','edit','pin'):
        if one('select u from posts where id=?',p)!=u:
            check(a=='delete')
            return {} 
        if a=='delete':
            q('delete from posts where id=?',(p,))
        elif a=='pin':
            q('update posts set pinned=1-pinned where id=? and story=0',(p,))
        else:
            check(body and kind in ('public','friends','private'))
            q('update posts set body=?,aud=? where id=?',(body,kind,p))
    elif a in ('like','react','comment','save','view'):
        check(visible(p))
        owner,story=q('select u,story from posts where id=?',(p,)).fetchone()
        check(story==(a=='view'))
        if a=='view':
            if owner!=u:
                q("insert or ignore into marks values(?,?,'view')",(u,p))
        elif a=='save':
            if not q("delete from marks where u=? and p=? and kind='save'",(u,p)).rowcount:
                q("insert into marks values(?,?,'save')",(u,p))
        elif a=='comment':
            check(body,'Enter a comment')
            parent=num('parent')
            if parent:
                v=one('select u from comments where id=? and p=?',parent,p)
                check(v and v not in blocked)
                notify(v,'reply',p,p)
            if not parent or v!=owner:
                notify(owner,'comment',p,p)
            q('insert into comments(u,p,body,t,parent) values(?,?,?,?,?)',(u,p,body,now,parent or None))
        else:
            kind=kind or 'Like'
            check(kind in ('Like','Love','Haha','Wow','Sad','Angry'))
            tag='r'+str(p)
            if q('delete from likes where u=? and p=? and kind=?',(u,p,kind)).rowcount:
                q("delete from alerts where u=? and p=? and kind='reaction'",(u,p))
            else:
                q("delete from alerts where u=? and p=? and kind='reaction'",(u,p))
                q('insert or replace into likes values(?,?,?)',(u,p,kind))
                notify(owner,'reaction',p,p,tag)
    elif a in ('editComment','deleteComment'):
        check(visible(one('select p from comments where id=? and u=?',p,u)))
        if a=='editComment':
            check(body)
            q('update comments set body=? where id=?',(body,p))
        else:
            q('delete from comments where id=?',(p,))
    elif a in ('send','typing','read'):
        if p<0:
            check(member(-p))
        else:
            student(p)
        if a=='typing':
            throttle(('typing',u),90)
            q('update users set typing=?,typed=? where id=?',(p,now,u))
        elif a=='read':
            if p>0:
                q('update messages set seen=1 where dest=? and u=? and club is null',(u,p))
            else:
                q('insert or ignore into receipts select id,? from messages where club=? and u<>?',(u,-p,u))
            q("update alerts set seen=1 where dest=? and kind='message' and target=?",(u,p))
        else:
            file=media(d.get('attachment'),True)
            check(body or file,'Enter a message')
            q('insert into messages(u,dest,body,t,club,attachment) values(?,?,?,?,?,?)',(u,p if p>0 else None,body,now,-p if p<0 else None,file))
            q('update users set typed=0 where id=?',(u,))
            for v in ([p] if p>0 else [r[0] for r in q("select u from members where g=? and role!='invited'",(-p,))]):
                notify(v,'message',u if p>0 else p,tag='msg'+str(p))
    elif a=='unsend':
        q('delete from messages where id=? and u=?',(p,u))
    elif a=='seen':
        q('update alerts set seen=1 where dest=? and (?=0 or id=?)',(u,p,p))
    elif a in ('group','event'):
        title=field('title',100)
        pic=media(d.get('pic'))
        check(title)
        if a=='group':
            g=q('insert into clubs(u,title,body,pic,category,private) values(?,?,?,?,?,?)',(u,title,body,pic,field('category',60),int(kind=='private'))).lastrowid
            q("insert into members values(?,?,'admin')",(g,u))
        else:
            check(num('start')>now and field('place',120))
            q('insert into events(u,title,body,pic,place,start) values(?,?,?,?,?,?)',(u,title,body,pic,field('place',120),num('start')))
    elif a in ('enter','leave','invite','role'):
        owner=one('select u from clubs where id=?',p)
        check(owner and owner not in blocked)
        if a=='enter':
            check(roles.get(p)=='invited' or not one('select private from clubs where id=?',p) and not member(p))
            q("insert or replace into members values(?,?,'member')",(p,u))
        elif a=='leave':
            check(owner!=u)
            q('delete from members where g=? and u=?',(p,u))
        else:
            v=num('v')
            student(v)
            check(member(p))
            if a=='invite':
                if q("insert or ignore into members values(?,?,'invited')",(p,v)).rowcount:
                    notify(v,'group',p,tag='g'+str(p))
            else:
                old=one('select role from members where g=? and u=?',p,v)
                check(v!=owner and (roles[p]=='admin' or roles[p]=='moderator' and old=='member' and kind=='kick'))
                if kind=='kick':
                    q('delete from members where g=? and u=?',(p,v))
                else:
                    check(old and old!='invited' and kind in ('admin','member','moderator'))
                    q('update members set role=? where g=? and u=?',(kind,p,v))
    elif a in ('rsvp','inviteEvent'):
        host=one('select u from events where id=?',p)
        check(host and host not in blocked)
        if a=='inviteEvent':
            v=num('v')
            student(v)
            check(host==u)
            notify(v,'event',p,tag='e'+str(p))
        else:
            check(kind in ('attending','interested','cancel'))
            q('delete from attendance where e=? and u=?',(p,u))
            if kind!='cancel':
                q('insert into attendance values(?,?,?)',(p,u,kind))
    elif a=='report':
        check(body)
        if kind=='user':
            student(p)
        elif kind=='post':
            check(visible(p))
        else:
            check(kind=='comment' and visible(one('select p from comments where id=?',p)))
        q('insert into reports(u,kind,target,reason,t) values(?,?,?,?,?)',(u,kind,p,body,now))
    elif a=='revoke':
        if kind=='all':
            q('delete from sessions where u=? and token<>?',(u,token))
        else:
            q('delete from sessions where u=? and rowid=? and token<>?',(u,p,token))
    elif a in ('password','code','erase'):
        throttle(('verify',u),8)
        check(secrets.compare_digest(me['pw'],digest(d.get('current','') if isinstance(d.get('current'),str) else '',me['salt'])),'Incorrect login')
        if a=='code':
            code=secrets.token_urlsafe(24)
            q('update users set recovery=? where id=?',(hashlib.sha256(code.encode()).digest(),u))
            return {'code':code}
        if a=='password':
            check(isinstance(d.get('pw'),str) and 8<=len(d['pw'])<=256)
            reset(db,u,d['pw'],digest)
        else:
            for table in ['sessions','alerts','likes','comments','messages','posts']:
                q('delete from '+table+' where u=?'+(' or dest=?' if table in ('messages','alerts') else ''),(u,u) if table in ('messages','alerts') else (u,))
            q('delete from users where id=?',(u,))
        return {'cookie':''}
    elif a in ('state','live'):
        q('update users set online=? where id=? and online<?',(now,u,now-8))
        if a=='live' and num('revision')==revision:
            presence=[[v,online>now-25,typed>now-4 and (typing==u and p==v or p<0 and typing==p and member(-p))]
                      for v,online,typed,typing in q('select id,online,typed,typing from users') if v not in blocked]
            return dict(presence=presence,revision=revision)
        users=[]
        for x in rows("select id,name,bio,email is null as demo,info,prefs,joined,online,typed,typing from users"):
            v=x['id']
            if v in blocked:
                continue
            show=allowed(v,json.loads(x.pop('prefs')).get('profile','public'))
            info=json.loads(x.pop('info'))
            if show:
                x.update(info)
            else:
                x.update(bio='',joined=0)
            x['online']=x['online']>now-25
            x['typing']=x.pop('typed')>now-4 and (x['typing']==u and p==v or p<0 and x['typing']==p and member(-p))
            users.append(x)
        msgs=[]
        for m in rows("""select id,u,dest,body,t,club,seen,case when (club is null and (u=? or dest=?) or club=?) then attachment else '' end attachment
            from messages where (club is null and (u=? or dest=?)) or club in (select g from members where u=? and role!='invited') order by id""",p,p,-p,u,u,u):
            if m['u'] in blocked or m['dest'] in blocked:
                continue
            if m['club']:
                m['seen']=one('select count(*) from receipts where m=? and (u=? or ?=?)',m['id'],u,m['u'],u)
            msgs.append(m)
        alerts=[r for r in rows('select * from alerts where dest=? order by id desc',u) if r['u'] not in blocked and (not r['p'] or visible(r['p']))]
        if a=='live':
            return dict(revision=revision,messages=msgs,alerts=alerts,presence=[[x['id'],x['online'],x['typing']] for x in users])
        q('delete from posts where story=1 and t<=?',(now-86400,))
        groups=[g for g in rows('select * from clubs order by id desc') if g['u'] not in blocked or member(g['id'])]
        events=[e for e in rows('select * from events where start>=? order by start',now) if e['u'] not in blocked]
        members=[m for m in rows('select * from members') if m['u'] not in blocked and (m['u']==u or member(m['g']) or not one('select private from clubs where id=?',m['g']))]
        links=[r for r in rows("select * from links where kind in ('friend','follow') or (kind='request' and ? in (u,v))",u) if r['u'] not in blocked and r['v'] not in blocked and (u in (r['u'],r['v']) or all(allowed(v,json.loads(one('select prefs from users where id=?',v)).get('profile','public')) for v in [r['u'],r['v']]))]
        posts=[]
        more=False
        mode=field('mode',30)
        target=num('target')
        limit=min(100,max(10,num('limit')))
        search=field('search',100).casefold()
        # Pinning changes profile order only. Preserve the cursor across pages.
        cursor=num('before')
        order='story desc,'+('pinned desc,' if mode=='profile' else '')+'id desc'
        where='where (story=1 or u=?)' if mode=='profile' else ''
        args=(target,) if mode=='profile' else ()
        if cursor and not one('select 1 from posts where id=?',cursor):
            cursor=0
        for r in q('select id,u,story,club,body from posts '+where+' order by '+order,args):
            i,v,story,g,b=r
            if not story:
                if cursor:
                    if i==cursor:
                        cursor=0
                    continue
                if mode=='friends' and v not in friends or mode=='groups' and not g or mode=='group' and g!=target or mode=='profile' and v!=target or mode=='single' and i!=target:
                    continue
                if mode=='saved' and not one("select 1 from marks where u=? and p=? and kind='save'",u,i):
                    continue
                if search and search not in b.casefold():
                    continue
            if not visible(i):
                continue
            if not story and limit<=0:
                more=True
                break
            x=dict(q('select * from posts where id=?',(i,)).fetchone())
            first=x['image'] if story else x.pop('image')
            x['pics']=[] if story else [s for s in [first]+json.loads(x.pop('extra')) if s]
            x['saved']=bool(one("select 1 from marks where u=? and p=? and kind='save'",u,i))
            if story and v==u:
                x['views']=[t[0] for t in q("select u from marks where p=? and kind='view'",(i,)) if t[0] not in blocked]
            if not story:
                limit-=1
            posts.append(x)
        if mode=='profile' and not target:
            posts=[]
        def related(table):
            ids=[x['id'] for x in posts]
            return [r for r in rows('select * from '+table+' where p in ('+','.join('?'*len(ids))+')',*ids) if r['u'] not in blocked]
        return dict(revision=revision,me=u,users=users,posts=sorted(posts,key=lambda x:-x['id']),more=more,comments=related('comments'),likes=related('likes'),
            messages=msgs,alerts=alerts,prefs=prefs,links=links,groups=groups,events=events,members=members,
            attendance=[r for r in rows('select * from attendance') if r['u'] not in blocked],
            blocks=rows("select id,name from users where id in (select v from links where u=? and kind='block')",u),
            sessions=rows('select rowid id,started,expires,token=? current from sessions where u=? and expires>?',token,u,now))
    else:
        check(False)
    return {}
