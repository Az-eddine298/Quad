"""Behavior and permission checks. No access to your working database."""
import app, time, tempfile, sqlite3, json, sys
from pathlib import Path
from contextlib import closing
from features import hits
def test(root):
    app.DB=Path(root)/'test.db'
    app.setup()
    app.setup()
    class Client:
        token=''
        def __call__(self,action,**d):
            with closing(app.connect()) as db, db:
                out=app.api(db,action,d,self.token)
                self.token=out.pop('cookie',self.token)
                return out
        def denied(self,*args,**kw):
            try:
                self(*args,**kw)
            except ValueError:
                return
            raise AssertionError(args)
        def state(self,**kw):
            return self('state',**kw)
    a,b,c=Client(),Client(),Client()
    for x,n in zip((a,b,c),'ABC'):
        x('join',name=n,email=n+'@test.com',pw='password',lang='fr')
        x.id=x.state()['me']
    A,B,C=a.id,b.id,c.id
    assert a.state()['prefs']['lang']=='fr'
    a('prefs',theme='dark',accent='green',lang='ar',profile='friends',stories='friends')
    a('profile',name='Alice',bio='hello',major='CS',year='2',university='Quad')
    assert not b.state()['users'][3]['bio']
    a('friend',id=B)
    a('friend',id=B)
    assert len(b.state()['alerts'])==1
    b('accept',id=A)
    a('follow',id=B)
    b('follow',id=A)
    assert b.state()['users'][3]['major']=='CS'
    a('friend',id=C)
    c('cancel',id=A)
    b('unfollow',id=A)
    a('story',body='hello')
    story=a.state()['posts'][0]['id']
    c.denied('view',id=story)
    b('view',id=story)
    assert a.state()['posts'][0]['views']==[B]
    a('post',body='post',aud='friends')
    p=a.state()['posts'][0]['id']
    c.denied('react',id=p)
    b.denied('edit',id=p,body='no',kind='public')
    a('edit',id=p,body='hello',kind='friends')
    a('pin',id=p)
    for k in ['Like','Wow','Haha','Sad','Angry','Love']:
        b('react',id=p,kind=k)
    assert len(a.state()['likes'])==1
    assert len([n for n in a.state()['alerts'] if n['kind']=='reaction'])==1
    b('save',id=p)
    assert b.state(mode='saved')['posts'][0]['id']==p
    assert not [x for x in a.state(mode='saved')['posts'] if not x['story']]
    b('share',id=p,body='share')
    assert 'share' not in [x['body'] for x in c.state()['posts']]
    b('comment',id=p,body='hi')
    i=a.state()['comments'][0]['id']
    a('comment',id=p,parent=i,body='reply')
    b('editComment',id=i,body='changed')
    c.denied('deleteComment',id=i)
    a('report',kind='comment',id=i,body='review')
    b('report',kind='post',id=p,body='review')
    b('report',kind='user',id=A,body='review')
    a('group',title='Biology',kind='private',category='Science')
    g=a.state()['groups'][0]['id']
    a('post',club=g,body='restricted')
    c.denied('enter',id=g)
    c.denied('send',id=-g,body='no')
    a('invite',id=g,v=B)
    b('enter',id=g)
    b.denied('role',id=g,v=A,kind='kick')
    a('role',id=g,v=B,kind='moderator')
    a('send',id=-g,body='group message')
    assert b.state()['messages'][0]['body']=='group message'
    b('read',id=-g)
    assert a.state()['messages'][0]['seen']
    assert not c.state()['messages']
    a('event',title='Meet',place='Library',start=int(time.time())+6000)
    e=a.state()['events'][0]['id']
    a('inviteEvent',id=e,v=B)
    for k in ['interested','cancel','attending']:
        b('rsvp',id=e,kind=k)
    assert len(a.state()['attendance'])==1
    b('typing',id=A)
    assert [B,True,True] in a('live',id=B)['presence']
    a('send',id=B,body='hello')
    b('read',id=A)
    assert a.state()['messages'][-1]['seen']
    b('seen',id=b.state()['alerts'][0]['id'])
    b('seen')
    assert all(x['seen'] for x in b.state()['alerts'])
    if len(sys.argv)>1:
        Path(sys.argv[1]).write_text(json.dumps(a.state()))
    a('unsend',id=a.state()['messages'][-1]['id'])
    a('prefs',mute=['message'])
    b('send',id=A,body='no alert')
    assert all(n['kind']!='message' for n in a.state()['alerts'])
    b('leave',id=g)
    assert all(x['body']!='restricted' for x in b.state()['posts'])
    b('deleteComment',id=i)
    a('remove',id=B)
    a('block',id=B)
    b.denied('send',id=A,body='no')
    assert B not in [r['id'] for r in a.state()['users']]
    a('unblock',id=B)
    for i in range(15):
        c('post',body='page '+str(i))
    data=c.state(search='page')
    assert data['more']
    assert len([x for x in c.state(search='page',before=data['posts'][9]['id'])['posts'] if not x['story']])==5
    c.denied('post',image='data:image/jpeg;base64,AAAA')
    c.denied('send',id=B,attachment='bad')
    other=Client()
    other('login',email='A@test.com',pw='password')
    a('revoke',kind='all')
    assert other.state()['guest']
    code=a('code',current='password')['code']
    other('recover',email='A@test.com',pw='password2',code=code)
    assert a.state()['guest']
    other.denied('recover',email='A@test.com',pw='password3',code=code)
    a('login',email='A@test.com',pw='password2')
    a('password',current='password2',pw='password3')
    a('login',email='A@test.com',pw='password3')
    a('erase',current='password3')
    assert a.state()['guest']
    with closing(app.connect()) as db:
        assert not db.execute('pragma foreign_key_check').fetchall()
    print('Upgrade checks passed')
if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        test(tmp)
