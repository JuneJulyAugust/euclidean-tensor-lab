const t=(zh,en)=>document.documentElement.lang.startsWith('zh')?zh:en
const byId=id=>document.getElementById(id)
const show=(id,value)=>{byId(id).textContent=value}
const point=([x,y])=>`(${x}, ${y})`
const percent=(p,places=2)=>(100*p).toFixed(places)+'%'

function grid(id,action) {
  return Array.from({length:64},(_,i)=>{
    const button=document.createElement('button')
    button.onclick=()=>action(i)
    byId(id).append(button)
    return button
  })
}

export {t, byId, show, point, percent, grid}
