import json, os, re, subprocess
from urllib.parse import urljoin, urlparse, quote, unquote
import requests

#

HERE = os.path.dirname(os.path.abspath(__file__))
HEADERS = {}   # 请求头
URL = ''    # url
QUERY = quote('公司')    # 查询参数
PAGE = 1        # 页码
DATA = ''

def save_material(sess, resp):
    """412 挑战页 → ts.js + vmp.js + cfg.json"""
    # $_ts
    m = re.search(r"<script type=\"text/javascript\" r='m'>(.*?)</script>", resp.text, re.S)
    if m:
        open(os.path.join(HERE, "ts.js"), "w", encoding="utf-8").write(m.group(1))
    # 外链 vmp.js
    sm = re.search(r"<script[^>]+src=[\"']([^\"']+\.js)[\"']", resp.text)
    if sm:
        vmp_url = urljoin(resp.url, sm.group(1))
        js = sess.get(vmp_url, headers=HEADERS).text
        open(os.path.join(HERE, "vmp.js"), "w", encoding="utf-8").write(js)
    # cfg.json 用于补齐 env.js 中的 location、document.cookie...
    cfg = {
        "url": resp.url,
        "domain": urlparse(resp.url).netloc,
        "cookies": sess.cookies.get_dict(),   # 412 下发的种子 cookie
        "t_cookie": "",          # T cookie
        "timeout_ms": 3000,
    }
    json.dump(cfg, open(os.path.join(HERE, "cfg.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=2)


def run_sandbox():
    """跑 node sandbox.js，解析 __COOKIES__...__END__ 返回 dict"""
    p = subprocess.run(["node", os.path.join(HERE, "sandbox.js")], cwd=HERE,
                       capture_output=True, text=True, encoding="utf-8",
                       errors="ignore", timeout=60)
    out = (p.stdout or "") + "\n" + (p.stderr or "")
    m = re.search(r"__COOKIES__(.*?)__END__", out, re.S)
    if not m:
        return None
    cookies = {}
    for kv in m.group(1).strip().split(";"):
        if "=" in kv:
            k, v = kv.split("=", 1)
            cookies[k.strip()] = v.strip()
    return cookies


sess = requests.Session()
resp = sess.post(URL, headers=HEADERS, data=DATA)
print("第一次:", resp.status_code, len(resp.text))

if resp.status_code != 200:
    save_material(sess, resp)
    new_cookies = run_sandbox()     # 沙箱生成T cookie
    if new_cookies:
        merged = dict(sess.cookies.get_dict())
        merged.update(new_cookies)
        resp = requests.post(URL, headers=HEADERS, data=DATA, cookies=merged)
        print("发出的 Cookie 头:", resp.request.headers.get("Cookie"))
        print("带 T 重试:", resp.status_code, len(resp.text))
        print("resp headers:", dict(resp.headers))
        print("resp body repr:", repr(resp.content[:300]))