import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

export async function checkDistance(page) {
  const csv = readFileSync('data/attention_summary.csv','utf8').trim().split('\n').slice(1)
  const spectra = JSON.parse(readFileSync('data/attention_spectrum.json','utf8'))
  for (const {seed,mean} of spectra) {
    await page.selectOption('#replay-seed',String(seed))
    for (const rank of [1,4,8,15]) {
      await page.selectOption('#replay-rank',String(rank))
      assert.equal(await page.locator('.replay-spectrum .kept').count(),rank)
      assert.ok((await page.textContent('#replay-tail')).includes(Math.hypot(...mean.slice(rank)).toFixed(3)))
      const expected = csv.filter(row=>row.startsWith(`${seed},${rank},`)).map(row=>row.split(','))
      assert.equal(expected.length,2)
      for (const [i,key] of ['changes','gains','losses','correct'].entries()) {
        const values = await page.locator(`[data-metric="${key}"] td`).allTextContents()
        assert.deepEqual(values.map(x=>x.replaceAll(',','')),expected.map(row=>row[5+i]))
      }
    }
  }
}
