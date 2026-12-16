// Records scene.html into frames for the README GIF. Usage:
//   sh scripts/build-site.sh /tmp/site && cp scripts/readme-gif/scene.html /tmp/site/
//   (cd /tmp/site && python3 -m http.server 8090) &
//   node scripts/readme-gif/record.cjs light out-dir && ffmpeg … (see make.sh)
const { chromium } = require('playwright')
const fs = require('fs')
const [theme = 'light', dir = `/tmp/frames-${theme}`, lang = 'en'] = process.argv.slice(2)
;(async () => {
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: 1.5 })
  const frames = []
  const cdp = await page.context().newCDPSession(page)
  let i = 0
  let recording = false
  cdp.on('Page.screencastFrame', async ({ data, sessionId, metadata }) => {
    if (recording) {
      const path = `${dir}/${String(i++).padStart(4, '0')}.png`
      fs.writeFileSync(path, Buffer.from(data, 'base64'))
      frames.push({ path, t: metadata.timestamp * 1000 })
    }
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1, maxWidth: 1500, maxHeight: 900 })
  recording = true
  await page.goto(`http://127.0.0.1:8090/scene.html?theme=${theme}&lang=${lang}`)
  await page.waitForFunction(() => window.sceneDone === true, null, { timeout: 60000, polling: 100 })
  recording = false
  let list = 'ffconcat version 1.0\n'
  frames.forEach((f, n) => {
    const next = frames[n + 1]?.t ?? f.t + 400
    list += `file '${f.path}'\nduration ${Math.max(0.01, (next - f.t) / 1000).toFixed(3)}\n`
  })
  list += `file '${frames.at(-1).path}'\n`
  fs.writeFileSync(`${dir}/list.txt`, list)
  console.log(theme, frames.length, 'frames')
  await browser.close()
})()
