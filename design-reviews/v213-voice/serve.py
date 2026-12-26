"""Loopback-only speech workbench, excluded from the product and cPanel."""
import json
import math
import threading
import shutil
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from pathlib import Path
from runtime import EVIDENCE, MODELS, VOICES, LocalSynthesizer, memory

HERE = Path(__file__).resolve().parent
ORIGINS = {'http://127.0.0.1:3223', 'http://localhost:3223', 'http://127.0.0.1:3221', 'http://127.0.0.1:3215', 'http://127.0.0.1:3231'}
HOSTS = {'127.0.0.1:3223', 'localhost:3223'}
ASSETS = {'/': (HERE / 'index.html', 'text/html; charset=utf-8'),
          '/design-system.css': (HERE.parents[1] / 'apps/web/app/design-system.css', 'text/css; charset=utf-8'),
          '/lab.css': (HERE / 'lab.css', 'text/css; charset=utf-8'),
          '/lab.js': (EVIDENCE / 'lab.js', 'text/javascript; charset=utf-8')}
CLIENT_MANIFEST = HERE.parents[1] / 'test-results/v213-vosk/client-asset-manifest.json'
CLIENT_PACK = json.loads(CLIENT_MANIFEST.read_text()) if CLIENT_MANIFEST.is_file() else None
PUBLIC = HERE.parents[1] / 'apps/web/public'
ASSETS['/voice-pcm-worklet.js'] = (PUBLIC / 'voice-pcm-worklet.js', 'text/javascript; charset=utf-8')
for key, mime in ([('scriptPath', 'text/javascript; charset=utf-8'), ('modelPath', 'application/gzip')] if CLIENT_PACK else []):
    relative = CLIENT_PACK[key]
    assert relative.startswith('/voice-assets/') and '..' not in relative
    ASSETS[relative] = (PUBLIC / relative.lstrip('/'), mime)
for voice in VOICES:
    for index in range(5):
        file = voice['id'] + '-' + str(index) + '.wav'
        ASSETS['/samples/' + file] = (EVIDENCE / 'samples' / file, 'audio/wav')
LOCK = threading.Lock()
SYNTH = LocalSynthesizer()
LAST_METRICS = None

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        pass  # No request URL, text, body, transcript or student log.

    def allowed(self):
        return self.headers.get('Host') in HOSTS and (not self.headers.get('Origin') or self.headers.get('Origin') in ORIGINS)

    def send(self, status, data=b'', mime='application/json; charset=utf-8', metrics=None, content_length=None):
        self.send_response(status)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data) if content_length is None else content_length))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Robots-Tag', 'noindex, nofollow')
        self.send_header('Permissions-Policy', 'microphone=(self), camera=(), geolocation=(), on-device-speech-recognition=(self)')
        self.send_header('Content-Security-Policy', "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self'; connect-src 'self' http://127.0.0.1:3223; media-src 'self' blob:; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
        origin = self.headers.get('Origin')
        if origin in ORIGINS:
            self.send_header('Access-Control-Allow-Origin', origin)
            self.send_header('Vary', 'Origin')
        if metrics:
            self.send_header('X-Synthesis-Ms', str(metrics['synthesisMs']))
            self.send_header('X-CPU-Ms', str(metrics['cpuMs']))
            self.send_header('X-RSS-Bytes', str(metrics['rssBytes']))
            self.send_header('X-Audio-Seconds', str(metrics['audioSeconds']))
        self.end_headers()
        if self.command != 'HEAD':
            try:
                self.wfile.write(data)
            except (BrokenPipeError, ConnectionResetError):
                pass  # A cancelled reply is discarded; never cached.

    def do_OPTIONS(self):
        if not self.allowed() or self.headers.get('Origin') not in ORIGINS:
            self.send(403)
            return
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', self.headers['Origin'])
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, X-KS-Voice')
        self.send_header('Access-Control-Max-Age', '0')
        self.send_header('Vary', 'Origin')
        self.end_headers()

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        if not self.allowed():
            self.send(403)
            return
        path = urlsplit(self.path).path
        if path == '/health':
            voices = [{**voice, 'ready': (MODELS / (voice['id'] + '.onnx')).is_file(),
                       'modelBytes': (MODELS / (voice['id'] + '.onnx')).stat().st_size if (MODELS / (voice['id'] + '.onnx')).is_file() else 0} for voice in VOICES]
            self.send(200, json.dumps({'voices': voices, 'engine': 'Piper 1.9.2 / ONNX CPU; local research only',
                                     'clientRecognition': {'engine': 'vosk-browser', 'assetsReady': bool(CLIENT_PACK) and all(ASSETS[CLIENT_PACK[key]][0].is_file() for key in ['scriptPath', 'modelPath']),
                                                           'browserModelReadiness': 'unknown until explicit client preparation', 'runsOnDevice': True,
                                                           'assetBytes': CLIENT_PACK['modelBytes'] + CLIENT_PACK['scriptBytes'] if CLIENT_PACK else None},
                                     'rawAudioStored': False, 'externalInference': False, 'selectedFinalVoice': None, **memory()}).encode())
        elif path == '/metrics':
            self.send(200, json.dumps({'lastSynthesis': LAST_METRICS, 'process': memory(), 'scope': 'local TTS process only; no browser CPU or full device RAM', 'rawAudioStored': False}).encode())
        elif path in ASSETS and ASSETS[path][0].is_file():
            file, mime = ASSETS[path]
            self.send(200, mime=mime, content_length=file.stat().st_size)
            if self.command != 'HEAD':
                try:
                    with file.open('rb') as stream:
                        shutil.copyfileobj(stream, self.wfile, 65536)
                except (BrokenPipeError, ConnectionResetError):
                    pass
        else:
            self.send(404)

    def do_POST(self):
        global LAST_METRICS
        if not self.allowed() or self.headers.get('Origin') not in ORIGINS or self.headers.get('X-KS-Voice') != '1':
            self.send(403)
            return
        if urlsplit(self.path).path != '/synthesize' or self.headers.get('Content-Type', '').split(';')[0] != 'application/json':
            self.send(404)
            return
        if not LOCK.acquire(blocking=False):
            self.send(429, b'{"error":"Yerel ses motoru mesgul."}')
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 16000:
                self.send(413)
                return
            self.connection.settimeout(5)
            payload = json.loads(self.rfile.read(length))
            rate = payload.get('rate', 1)
            if not isinstance(rate, (int, float)) or not math.isfinite(rate):
                raise ValueError('Invalid rate')
            audio, measurement = SYNTH.synthesize(payload.get('voice'), payload.get('text'), rate)
            LAST_METRICS = measurement  # Measurements only, never the spoken text or waveform.
            self.send(200, audio, 'audio/wav', metrics=measurement)
        except (ValueError, TypeError, KeyError, json.JSONDecodeError):
            self.send(400, b'{"error":"Gecersiz ses istegi."}')
        except Exception:
            self.send(503, b'{"error":"Yerel sentez tamamlanamadi."}')
        finally:
            LOCK.release()

if __name__ == '__main__':
    print('Speech review: http://127.0.0.1:3223/ — loopback only', flush=True)
    ThreadingHTTPServer(('127.0.0.1', 3223), Handler).serve_forever()
