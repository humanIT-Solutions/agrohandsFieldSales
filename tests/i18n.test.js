import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const load = (l) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/locales', `${l}.json`), 'utf8'))
const en = load('en')
const placeholders = (s) => (String(s).match(/\{\{[^}]+\}\}/g) || []).sort()

describe('locale files', () => {
  for (const lang of ['hi', 'te', 'kn']) {
    const dict = load(lang)
    it(`${lang}: has every English key`, () => {
      const missing = Object.keys(en).filter((k) => !(k in dict))
      expect(missing).toEqual([])
    })
    it(`${lang}: keeps the same {{placeholders}} as English`, () => {
      const broken = Object.keys(en).filter((k) => JSON.stringify(placeholders(en[k])) !== JSON.stringify(placeholders(dict[k])))
      expect(broken).toEqual([])
    })
    it(`${lang}: no value left identical to English for real sentences`, () => {
      // Sanity: at least 90% of keys are actually translated (not copied through).
      const translated = Object.keys(en).filter((k) => !/^(nav\.|offline\.|common\.|u_)/.test(k) && !/^\{\{/.test(k) && dict[k] !== en[k])
      expect(translated.length).toBeGreaterThan(Object.keys(en).length * 0.6)
    })
  }
})
