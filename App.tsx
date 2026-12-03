import { useMemo, useState } from 'react'
import { skills, rarityColor, evolution, xpForNext, type Skill } from './game'

type Screen = 'home' | 'arena' | 'skills' | 'community' | 'profile' | 'shop' | 'tasks'
type Save = { level:number; xp:number; power:number; crystals:number; coins:number; wins:number; losses:number; owned:string[]; equipped:string[] }
const initial:Save = {level:1,xp:0,power:0,crystals:1200,coins:0,wins:0,losses:0,owned:['Чёрное пламя|Обычный','Пламенные крылья|Обычный','Искра возрождения|Обычный'],equipped:['Чёрное пламя|Обычный','Пламенные крылья|Обычный','Искра возрождения|Обычный']}
const load = ():Save => { try { const s=localStorage.getItem('phoenix-arena-save'); return s ? {...initial,...JSON.parse(s)} : initial } catch { return initial } }
export default function App() {
  const [save,setSave] = useState<Save>(load)
  const [screen,setScreen] = useState<Screen>('home')
  const [message,setMessage] = useState('Добро пожаловать на арену!')
  const [selected,setSelected] = useState<string[]>(save.equipped)
  const [battle,setBattle] = useState(false)
  const [chest,setChest] = useState('')
  const stats = useMemo(()=>({hp:1000+(save.level-1)*35, attack:100+(save.level-1)*5, defense:50+(save.level-1)*2}),[save.level])
  const persist = (next:Save) => { setSave(next); localStorage.setItem('phoenix-arena-save',JSON.stringify(next)) }
  const addXp = (amount:number, s:Save) => {
    if(s.level>=100) return {...s,xp:0}
    let level=s.level, xp=s.xp+amount
    while(level<100 && xp>=xpForNext(level)){ xp-=xpForNext(level); level++ }
    return {...s,level,xp:level>=100?0:xp}
  }
  const fight = (win:boolean) => {
    let next:Save = {...save, crystals:save.crystals+(win?Math.floor(200+Math.random()*800):Math.floor(100+Math.random()*400)), power:Math.max(0,save.power+(win?(save.power<500?15:save.power<1000?8:4):-(save.power<500?15:save.power<1000?8:4))), wins:save.wins+(win?1:0), losses:save.losses+(win?0:1)}
    next=addXp(Math.floor(Math.random()*(win?531:301)),next)
    if(win && Math.random()<.1) setChest('За победу выпал обычный сундук!')
    persist(next); setBattle(false); setMessage(win?'Победа! Награды начислены.':'Поражение. Награды начислены.')
  }
  const buyChest = (rarity:string,cost:number) => {
    if(save.coins<cost){setMessage('Недостаточно премиальных монет.');return}
    const available=skills.filter(s=>s.rarity===rarity && !save.owned.includes(s.name+'|'+s.rarity))
    if(!available.length){setMessage('Навыки этой редкости уже собраны.');return}
    const prize=available[Math.floor(Math.random()*available.length)]
    persist({...save,coins:save.coins-cost,owned:[...save.owned,prize.name+'|'+prize.rarity]})
    setMessage('Получен навык: '+prize.name+' ('+prize.rarity+')')
  }
  const toggleSkill = (skill:Skill) => {
    const key=skill.name+'|'+skill.rarity
    if(!save.owned.includes(key)) return
    const next=selected.includes(key)?selected.filter(x=>x!==key):selected.length<3?[...selected,key]:selected
    setSelected(next)
  }
  const saveSkills = () => {persist({...save,equipped:selected});setMessage('Три навыка сохранены.')}
  const nav = (id:Screen,label:string) => <button className={screen===id?'nav active':'nav'} onClick={()=>setScreen(id)}>{label}</button>
  return <div className="app">
    <header><div className="brand">🔥 PHOENIX ARENA</div><div className="wallet"><span>💎 {save.crystals}</span><span>🪙 {save.coins}</span><button onClick={()=>setScreen('shop')}>Магазин</button></div></header>
    <main>
      {screen==='home' && <section className="home">
        <div className="profileline">Уровень {save.level} · {evolution(save.level)}</div>
        <div className="phoenix">🦅</div><div className="power">🔥 СИЛА {save.power}</div>
        <div className="stats"><div><b>{stats.hp}</b><small>Здоровье</small></div><div><b>{stats.attack}</b><small>Атака</small></div><div><b>{stats.defense}</b><small>Защита</small></div></div>
        <div className="xp"><div style={{width:`${save.level>=100?100:save.xp/xpForNext(save.level)*100}%`}}/></div><small>Опыт: {save.level>=100?'МАКСИМУМ':`${save.xp} / ${xpForNext(save.level)}`}</small>
        <button className="primary" onClick={()=>{setScreen('arena');setBattle(false)}}>НАЙТИ СОПЕРНИКА</button>
        <div className="quick"><button onClick={()=>setScreen('skills')}>✨ Навыки</button><button onClick={()=>setMessage('Эволюция меняется автоматически на уровнях 20, 50 и 100.')}>🪽 Эволюция</button><button onClick={()=>setScreen('tasks')}>📜 Задания</button><button onClick={()=>setScreen('profile')}>🏆 Рейтинг</button></div>
      </section>}
      {screen==='arena' && <section><h2>Арена</h2>{!battle?<><p>Соперник подбирается по силе (разница до 100).</p><p>Выбери три навыка перед боем в разделе «Навыки».</p><button className="primary" onClick={()=>setBattle(true)}>НАЧАТЬ ТЕСТОВЫЙ БОЙ</button></>:<><h3>⚔️ Бой начался!</h3><p>Тестовый режим: выбери исход боя для проверки интерфейса.</p><div className="twocol"><button onClick={()=>fight(true)}>Победа</button><button onClick={()=>fight(false)}>Поражение</button></div></>}</section>}
      {screen==='skills' && <section><h2>Коллекция навыков</h2><p>Выбрано: {selected.length}/3. Выбери до трёх навыков.</p><div className="skillgrid">{skills.filter(s=>save.owned.includes(s.name+'|'+s.rarity)).map(s=><button key={s.name+s.rarity} className={'skill '+(selected.includes(s.name+'|'+s.rarity)?'chosen':'')} onClick={()=>toggleSkill(s)}><b style={{color:rarityColor[s.rarity]}}>{s.name}</b><small>{s.rarity} · {s.kind}</small></button>)}</div><button className="primary" onClick={saveSkills} disabled={selected.length!==3}>СОХРАНИТЬ ВЫБОР</button><h3>Все навыки</h3><p>Открывай новые навыки в сундуках. Повтор одной редкости не выдаётся.</p></section>}
      {screen==='shop' && <section><h2>Магазин</h2><p>Демонстрационный экран. Реальная оплата Telegram Stars ещё не подключена.</p><div className="twocol">{[20,50,100,200,500].map(n=><div className="tile" key={n}>🪙 {n} монет<br/><small>Платёж Stars подключается на сервере</small></div>)}</div><h3>Сундуки</h3>{[['Обычный',10],['Редкий',30],['Эпический',100]].map(([r,c])=><button className="wide" key={r} onClick={()=>buyChest(String(r),Number(c))}>🎁 {r} сундук — {c} монет</button>)}</section>}
      {screen==='tasks' && <section><h2>Задания</h2><p>Экран заданий будет подключён следующим этапом.</p><div className="tile">Ежедневные · Еженедельные · Достижения</div></section>}
      {screen==='community' && <section><h2>Сообщество</h2><div className="tile">Друзья и кланы — следующий этап разработки.</div></section>}
      {screen==='profile' && <section><h2>Профиль</h2><div className="tile">Уровень: {save.level}<br/>Сила: {save.power}<br/>Победы: {save.wins}<br/>Поражения: {save.losses}</div></section>}
      {message && <div className="notice" onClick={()=>setMessage('')}>{message} <span>×</span></div>}
    </main>
    <footer>{nav('home','Главная')}{nav('arena','Арена')}{nav('community','Сообщество')}{nav('profile','Профиль')}</footer>
    {chest && <div className="modal" onClick={()=>setChest('')}><div className="modalbox">{chest}<button onClick={()=>setChest('')}>Закрыть</button></div></div>}
  </div>
}
