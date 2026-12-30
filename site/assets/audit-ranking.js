export const criteria = ['attention','output','gap','linear_risk']

export function readAudit(csv) {
  const [header, ...lines] = csv.trim().split(/\r?\n/)
  const fields = ['seed','index','label','full','approx', ...criteria]
  if (header !== fields.join(',')) throw Error('Unexpected audit header')
  const groups = [[],[],[]]
  for (const line of lines) {
    const values = line.split(',')
    const seed = Number(values[0]), index = Number(values[1])
    if (values.length !== fields.length || values.some(s=>s==='' || !Number.isFinite(Number(s))) ||
        !groups[seed] || index !== groups[seed].length) throw Error('Invalid audit record')
    groups[seed].push(Object.fromEntries(fields.map((name,i)=>[name,Number(values[i])])))
  }
  if (groups.some(rows=>rows.length!==10000)) throw Error('Incomplete test set')
  return groups
}

export function rankAudit(rows) {
  return Object.fromEntries(criteria.map(key=>{
    const direction = key==='gap' ? 1 : -1
    const order = [...rows].sort((a,b)=>direction*(a[key]-b[key]) || a.index-b.index)
    return [key,order]
  }))
}

export function outcomes(rows, target) {
  const changed = row => row.full !== row.approx
  if (target==='changed') return rows.filter(changed)
  const field = target==='fixed' ? 'approx' : 'full'
  return rows.filter(row=>changed(row) && row[field]===row.label)
}
