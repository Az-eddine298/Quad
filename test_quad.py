"""Run with python test_quad.py. Uses a temporary database."""
import json, tempfile, threading, urllib.request, http.cookiejar
import app

with tempfile.TemporaryDirectory() as folder:
    app.DB=app.Path(folder)/'test.db'
    app.setup()
    with app.ThreadingHTTPServer(('127.0.0.1',0),app.Handler) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        def client():
            browser=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
            def request(action,**data):
                url='http://127.0.0.1:%d/%s'%(server.server_port,action)
                req=urllib.request.Request(url,json.dumps(data).encode(),{'Host':'127.0.0.1:8000','X-Quad':'1'})
                with browser.open(req) as r:
                    out=json.load(r)
                    assert 'error' not in out,out
                    return out
            return request
        a,b,c=client(),client(),client()
        for who,n in zip([a,b,c],'ABC'):
            who('join',name=n,email=n+'@example.com',pw='testpass')
        a('post',body='hello')
        p=b('state')['posts'][0]['id']
        b('like',id=p)
        b('comment',id=p,body='Hi!')
        assert len(a('state')['alerts'])==2
        b('delete',id=p)
        assert a('state')['posts'][0]['id']==p
        b('send',id=a('state')['me'],body='private')
        assert a('state')['messages'][0]['body']=='private' and not c('state')['messages']
        a('story',body='expires')
        assert b('state')['posts'][0]['story']
        with app.closing(app.connect()) as db,db:
            db.execute('update posts set t=0 where story=1')
        assert not any(x['story'] for x in b('state')['posts'])
        a('profile',name='New',bio='test')
        a('logout')
        assert a('state')['guest']
        a('login',email='A@example.com',pw='testpass')
        assert a('state')['users'][3]['name']=='New'
        a('delete',id=p)
        assert not b('state')['comments']
        server.shutdown()
        print('All checks passed')
