"""Bounded anonymous HTTP checks only; no credentials, DB, login, uploads or configuration writes."""
import argparse, json, urllib.request, urllib.error, urllib.parse

FILES = ['pdf-tools.html', 'pdf-page-editor.html', 'pdf-page-editor.js', 'pdf-text-editor.html', 'pdf-text-editor.js', 'pdf-text-edit-core.js']
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args): return None

def check(base):
    parsed = urllib.parse.urlsplit(base)
    if parsed.scheme not in ['http', 'https'] or parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError('Web origin must not contain credentials/query/fragment')
    opener = urllib.request.build_opener(NoRedirect)
    rows = []
    def get(path, cookie=None):
        headers = {'User-Agent':'KurumsalSinav-v202-ReadOnly', 'Cache-Control':'no-cache', 'Accept-Encoding':'identity'}
        if cookie: headers['Cookie'] = cookie
        try: response = opener.open(urllib.request.Request(base.rstrip('/') + path, headers=headers), timeout=20)
        except urllib.error.HTTPError as error: response = error
        with response:
            status = response.status
            control = response.headers.get('Cache-Control', '')
            # Never save or print response bodies: a failed hosting guard might return source.
            response.read(1024)
        return status, control
    for name in FILES:
        for cookie in [None, 'ks-tool-session=v202-deliberately-invalid; ks-tool-kind=account', 'ks-tool-session=v202-deliberately-invalid; ks-tool-kind=portal']:
            path = '/araclar/' + name + '?embedded=1&tool=merge&ks_release_probe=202'
            status, cache = get(path, cookie)
            rows.append({'path':path,'case':'anonymous' if not cookie else cookie.rsplit('=',1)[-1], 'status':status,'ok':status==401 and 'no-store' in cache.lower()})
        for path in ['/public/araclar/'+name, '/server-assets/pdf-tools/'+name, '/araclar/'+name+'.bak', '/araclar/'+name+'.gz', '/araclar/'+name+'.br', '/'+name]:
            status, _ = get(path)
            rows.append({'path':path,'status':status,'ok':status in [403,404]})
    for path in ['/package.json', '/package-lock.json', '/next.config.ts', '/middleware.ts', '/.git/HEAD', '/app/layout.tsx', '/scripts/release-headers.cjs', '/.ks-v202-probe', '/backups/v202-probe.bak']:
        status, _ = get(path)
        rows.append({'path':path,'status':status,'ok':status in [403,404]})
    return rows
if __name__ == '__main__':
    parser = argparse.ArgumentParser(); parser.add_argument('--web', required=True); args = parser.parse_args()
    try:
        rows = check(args.web)
        print(json.dumps({'checks':rows,'passed':sum(r['ok'] for r in rows),'total':len(rows)},ensure_ascii=False,indent=2))
        raise SystemExit(0 if all(r['ok'] for r in rows) else 1)
    except (OSError, ValueError):
        print(json.dumps({'error':'HTTP/TLS/XML operation could not complete; no response bodies or credentials printed.'})); raise SystemExit(1)
