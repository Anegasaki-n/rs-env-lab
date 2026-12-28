(function(){
    const g = globalThis;

    // 设置代理 正式运行注释掉
//     function spy(name, obj) {
//     return new Proxy(obj, {
//     get(t, k) {
//       if (typeof k === "string" && !(k in t)) console.log("[缺]", name + "." + k);
//       return t[k];
//     },
//     set(t, k, v) { t[k] = v; return true; },
//   });
// };


    const cfg = JSON.parse(g.__CFG_JSON__);
    const profile = JSON.parse(g.__PROFILE_JSON__)

    // window
    // const w = spy('window', g)
    const w = g
    g.window = w; g.parent = w; g.top = w; g.self = w;
    g.name = ''
    g.attachEvent = function(){};
    g.addEventListener = function(){};

    function makeEl(tag) {
      const el = {
        tagName: String(tag).toUpperCase(),
        nodeName: String(tag).toUpperCase(),
        nodeType: 1,
        style: {},
        getElementsByTagName(){ return []},
      };
      return el
      // return spy("el<" + tag + ">", el);
}
    // 轮训获取
    const jar = {};
    for (const k in (cfg.cookies || {})) jar[k] = cfg.cookies[k];
    g.__JAR__ = jar;
    g.__LOGS__ = [];
    const document = {
        head: makeEl("head"),
        body: makeEl("body"),

        get cookie() {
            return Object.keys(jar).map((k) => k + "=" + jar[k]).join("; ");
        },
        set cookie(v) {
            const first = String(v).split(";")[0];      // 只要 "name=value"，丢掉 path=/expires=
            const i = first.indexOf("=");
            if (i > 0) {
              const name = first.slice(0, i).trim();
              jar[name] = first.slice(i + 1).trim();
              g.__LOGS__.push("set-cookie " + name);
            }
        },
        createElement(tag){
            return makeEl(tag);
        },
        getElementsByTagName(){
            return []
        },
        getElementById(){
            return null
        },
        appendChild(){},
        removeChild(){},
        addEventListener(){},
        attachEvent(){},


    };
    // g.document = spy('document', document);
    g.document = document;

    const location = {
      ancestorOrigins: {},
      href: cfg.url,
      protocol: 'https:',
      host: cfg.domain,
      hostname: cfg.domain,
      port: "",
      pathname: "",
      search: "",
      hash: "",
    };
    // g.location = spy('location', location);
    g.location = location;

    const navigator = {
      userAgent: profile.ua,
      platform: profile.platform,
      language: profile.language,
      languages: profile.languages,
      hardwareConcurrency: profile.hardwareConcurrency,
      deviceMemory: profile.deviceMemory,
      plugins: { length: profile.plugins },
      mimeTypes: { length: profile.mimeTypes },
      webdriver: false,
      cookieEnabled: true,
      onLine: true,
    }
    // g.navigator = spy('navigator', navigator)
    g.navigator = navigator;

    // 缺这个会报400
    g.screen = profile.screen;
    g.innerWidth = profile.innerWidth;
    g.innerHeight = profile.innerHeight;
    g.outerWidth = profile.innerWidth;
    g.outerHeight = profile.innerHeight + 60;
    g.devicePixelRatio = profile.devicePixelRatio;
})();

