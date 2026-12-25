import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'
const { output } = await build({
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: (file) =>
      /(?:magic_touch\.tflite|vision_wasm_internal\.(?:js|wasm))$/.test(file) ? true : undefined,
    chunkSizeWarningLimit: 1000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const asset = async (file) => (await readFile('public/' + file)).toString('base64')
const css = output.find((o) => o.fileName.endsWith('.css')).source
const script = output.find((o) => o.type === 'chunk').code.replace(/<\/script/gi, '<\\/script')
const logo = 'data:image/svg+xml;base64,' + (await asset('mark.svg'))
await writeFile(
  process.env.DAYMARK_OUTPUT || 'DayMark.html',
  `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DayMark · 日历设计工作室</title><link rel="icon" href="${logo}"><style>${css}</style></head><body style="margin:0"><div id="root"></div><script>
window.logoArt="${logo}";
window.fujiArt=URL.createObjectURL(new Blob([Uint8Array.from(atob("${await asset('fuji.png')}"),v=>v.charCodeAt(0))],{type:"image/png"}));
window.domoModel=URL.createObjectURL(new Blob([Uint8Array.from(atob("${await asset('daymark-domo.glb')}"),v=>v.charCodeAt(0))],{type:"model/gltf-binary"}));
window.domoPoster=URL.createObjectURL(new Blob([Uint8Array.from(atob("${await asset('daymark-domo.png')}"),v=>v.charCodeAt(0))],{type:"image/png"}));
</script><script type="module">${script}</script><!-- MediaPipe Tasks Vision & MagicTouch, Google
${await readFile('public/mediapipe-license.txt', 'utf8')}
--></body></html>`,
)
