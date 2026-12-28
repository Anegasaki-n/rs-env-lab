# rs-env-lab

瑞数 6 挑战页的**自研补环境**实验：不依赖 sdenv / jsdom，用 Node 原生 `vm` 手写浏览器环境，
跑通「412 挑战页 → 执行 `$_ts` + VMP → 生成 T → 带 T 重试 200」的完整流程。

> ⚠️ 仅供学习与技术研究。仓库不包含任何目标站点的脚本样本、真实 cookie 或抓取数据；
> 原站脚本（`ts.js` / `vmp.js`）与 `cfg.json` 均不入库，需要自行获取。
> 本仓库为**展示版**：`spider.py` 顶部的目标 URL / HEADERS / DATA 留空待填；
> `profiles/win-chrome.json`是示例设备档案；
> `ts.js` / `vmp.js` 从 412 挑战页自取（见 `samples/README.md`）。

## 实测结果

- `document.cookie` 里生成 T：长度 **321**（与 sdenv 一致），耗时约 **130 ms**
- 带 T 重试：**HTTP 200**，正常返回页面

## 目录

```
rs-env-lab/
├── spider.py                # Python：发请求 → 412 存素材 → 跑 sandbox.js → 带 T 重试一次
├── sandbox.js               # Node vm 沙箱：env.js → ts.js → vmp.js → 等新 cookie → 输出
├── env.js                   # 手写的浏览器环境（window / document / location / navigator / cookie jar）
├── profiles/win-chrome.json # 设备档案（UA / 语言 / 屏幕 / 硬件并发 / WebGL …）
├── cfg.example.json         # 页面配置模板（复制成 cfg.json，实际由 spider.py 自动生成）
├── requirements.txt
├── docs/                    # 常见环境字段速查 / 排查笔记
└── samples/README.md        # 说明 ts.js / vmp.js 从哪来（样本不入库）
```

## 运行

```bash
pip install -r requirements.txt
# Node 18+ 即可

# 1) 在 spider.py 顶部填你自己的目标（URL / HEADERS / DATA）
# 2) 直接跑：
python spider.py
```

`spider.py` 会：

1. POST 目标页 → 拿到 412 挑战页
2. 从 412 HTML 里提取内联 `$_ts` 脚本存成 `ts.js`，下载外链主脚本存成 `vmp.js`，把页面信息写进 `cfg.json`
3. 调 `node sandbox.js` 生成 T
4. 把 session 里的 cookie 与 sandbox 返回的 cookie 合并成 dict（避免同名 cookie 重复），带 T 重试一次

也可以单独调试沙箱（不发请求）：

```bash
node sandbox.js          # 读同目录 cfg.json / ts.js / vmp.js / env.js / profiles/win-chrome.json
```

## 原理

```
spider.py
  ├─ POST → 412 挑战页：内联 $_ts（→ ts.js）+ 外链主脚本（→ vmp.js）
  ├─ 写 cfg.json：{ url, domain, cookies(种子), t_cookie, timeout_ms }
  └─ node sandbox.js
        ├─ env.js：在 vm 里造 window / document / location / navigator / cookie jar
        ├─ ts.js ：设置 $_ts 配置
        ├─ vmp.js：VMP 探测环境 → document.cookie 写入 T
        └─ 轮询 __JAR__ 出现新 cookie → 输出 __COOKIES__k=v;...__END__
  └─ 合并 cookie → 重试 → 200
```

- `env.js` 全程在 vm 沙箱里执行：宿主只传 `console` + 两段 JSON 字符串 + 定时器，内建对象全在沙箱 realm 内生成
- `document.cookie` 由 getter/setter 接到闭包里的 `jar`，`g.__JAR__` 暴露给 `sandbox.js` 读取
- `profiles/win-chrome.json` 里的指纹字段（UA、屏幕、窗口尺寸…）全部由 `env.js` 从 `__PROFILE_JSON__` 读取，换设备 = 换 json

## 踩坑记录

1. **混淆报错定位**：`_$db[_$bK] is not a function` / `_$iR[_$aR] is not a function` 这类报错看不出缺什么 →
   用 `spy` Proxy 记录 `[缺] 对象.属性`，**element 也要套 spy**；报错前最后一条 `[缺]` 就是缺口。
2. **T 长度是指纹**：缺 `window.innerWidth / innerHeight / outerWidth / outerHeight / devicePixelRatio`
   时 T 只有 **300** 字符，服务端返回 400；补上后 T 变 **321**（与 sdenv 一致）→ 200。
3. **cookie 重复**：`requests.Session` 的 CookieJar 按 `(domain, path, name)` 存，同名不同 path/domain 会存多条，
   `Cookie` 头里就会出现两个同名 cookie → 合并成 dict（同名覆盖）后用全新的 `requests.post(cookies=merged)` 发送。
4. **`createElement` 要返回 element 对象**：返回字符串 / 缺 `getElementsByTagName` 等方法都会在 VMP 调用时报
   `is not a function`。

## Roadmap

- [ ] 多站点 / 多设备档案池（profile pool）
- [ ] 更多环境字段（canvas / webgl 指纹、`performance.now` 噪声）
- [ ] 与 Scrapy 工程化项目对接

## License

MIT，见 [LICENSE](LICENSE)。仅供学习交流，禁止用于任何未授权的商业采集或绕过风控。
