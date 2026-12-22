/**
 * From capacitor-native-wrapper. There, the app always opened a website; here the screens are inside the app,
 * so it opens without signal. Set APP_URL only to point a test build at a running site:
 *   APP_URL=http://192.168.1.20:3044 npm run build
 * Without APP_URL any earlier address is removed, so a release can never open a test site by mistake.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const file = fileURLToPath(new URL('../capacitor.config.json', import.meta.url))
const config = JSON.parse(readFileSync(file, 'utf8'))
const url = process.env.APP_URL
if (url) config.server = { url, cleartext: url.startsWith('http://') }
else delete config.server
writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`)
console.log(url ? `App opens ${url}` : 'App opens its own built-in screens')
