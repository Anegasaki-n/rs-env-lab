# samples —— 原站脚本样本不入库

本目录只放说明。运行时需要的两个文件由 `spider.py` 自动抓取并写到项目根目录（已被 `.gitignore` 忽略）：

| 文件 | 来源 | 说明 |
| --- | --- | --- |
| `ts.js` | 412 挑战页 HTML 里内联的 `<script>$_ts=...</script>` | 设置 `$_ts` 配置（`$_ts.nsd` / `$_ts.cd`） |
| `vmp.js` | 412 挑战页里外链 `<script src="...">` 下载的 JS | 瑞数 VMP 主脚本 |
| `cfg.json` | `spider.py` 运行时生成 | `{ url, domain, cookies(种子), t_cookie, timeout_ms }` |

也可以手动准备：随便发一次请求触发 412，从响应里把上面两个脚本分别存成 `ts.js`、`vmp.js` 放到项目根目录，然后：

```bash
node sandbox.js
```

看到 `__COOKIES__...__END__` 即说明环境跑通。
