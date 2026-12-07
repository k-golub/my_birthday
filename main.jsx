import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import './style.css';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

// Лёгкая синтезированная инструментальная мелодия Happy Birthday — без вокала и аудиофайлов.
const melody = [
  ['G4',.32],['G4',.32],['A4',.64],['G4',.64],['C5',.64],['B4',1.0],
  ['G4',.32],['G4',.32],['A4',.64],['G4',.64],['D5',.64],['C5',1.0],
  ['G4',.32],['G4',.32],['G5',.64],['E5',.64],['C5',.64],['B4',.64],['A4',1.0],
  ['F5',.32],['F5',.32],['E5',.64],['C5',.64],['D5',.64],['C5',1.2]
];
const freq = n => ({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[n[0]] !== undefined
  ? 440 * Math.pow(2, (({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[n[0]] + (Number(n[1])-4)*12 - 9)/12)
  : 440);

function App() {
  const [opened, setOpened] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [name, setName] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const audioRef = useRef(null);
  const timerRef = useRef([]);
  const stopMusic = () => {
    timerRef.current.forEach(clearTimeout);
    timerRef.current = [];
    if (audioRef.current) { audioRef.current.oscillators.forEach(o => { try{o.stop()}catch{}}); audioRef.current.ctx.close(); audioRef.current=null; }
    setPlaying(false);
  };
  const playMusic = async () => {
    if (playing) { stopMusic(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx(); await ctx.resume();
    const master = ctx.createGain(); master.gain.value=.12; master.connect(ctx.destination);
    const oscillators=[]; let t=ctx.currentTime+.08;
    melody.forEach(([note,duration]) => {
      const osc=ctx.createOscillator(), gain=ctx.createGain();
      osc.type='sine'; osc.frequency.value=freq(note);
      gain.gain.setValueAtTime(0,t); gain.gain.linearRampToValueAtTime(.8,t+.025);
      gain.gain.exponentialRampToValueAtTime(.001,t+duration*.88);
      osc.connect(gain); gain.connect(master); osc.start(t); osc.stop(t+duration);
      oscillators.push(osc); t += duration*.72;
    });
    audioRef.current={ctx,oscillators}; setPlaying(true);
    timerRef.current.push(setTimeout(()=>{ if(audioRef.current?.ctx===ctx){ctx.close();audioRef.current=null;setPlaying(false);} }, (t-ctx.currentTime+1)*1000));
  };
  useEffect(()=>()=>{ timerRef.current.forEach(clearTimeout); if(audioRef.current) audioRef.current.ctx.close(); },[]);
  const submit = async e => {
    e.preventDefault(); if(!name.trim()) return;
    setBusy(true);
    try {
      if (!supabase) throw new Error('RSVP_NOT_CONFIGURED');
      const {error}=await supabase.from('rsvps').insert([{guest_name:name.trim()}]);
      if(error) throw error;
      setSent(true);
    } catch(err) {
      alert(err.message==='RSVP_NOT_CONFIGURED'
        ? 'Форма почти готова! Для приёма ответов нужно подключить Supabase — инструкция есть в README.'
        : 'Не получилось отправить ответ. Попробуй ещё раз немного позже.');
    } finally {setBusy(false);}
  };
  return <main>
    <div className="spark s1">✦</div><div className="spark s2">✧</div><div className="spark s3">✦</div>
    <section className="hero">
      <div className="topline">YOU ARE INVITED TO CELEBRATE</div>
      <div className="ornament">✺　✷　✺</div>
      <p className="eyebrow">самый праздничный вечер года</p>
      <h1>Катя<br/><em>приглашает!</em></h1>
      <div className="cake" aria-label="Торт">🎂</div>
      <p className="intro">Буду очень рада разделить этот день с тобой!</p>
      <div className="details">
        <div><span>КОГДА</span><strong>21 декабря 2026</strong><small>понедельник · 17:00</small></div>
        <div className="detail-divider"></div>
        <div><span>ГДЕ</span><strong>«Хачапури и Вино»</strong><small>жду тебя там!</small></div>
      </div>
      <button className="open-btn" onClick={()=>{setOpened(true); if(!playing) playMusic();}}>
        {opened ? 'Приглашение открыто ♥' : 'Открыть приглашение'}
      </button>
      <button className="music" onClick={playMusic} aria-label={playing?'Выключить музыку':'Включить музыку'}>
        <span>{playing?'Ⅱ':'♫'}</span> {playing?'Пауза':'Включить Happy Birthday'}
      </button>
      <div className="note">с любовью, Катя</div>
    </section>
    <section className="lower" id="rsvp">
      <div className="ornament">✧ ✦ ✧</div>
      <p className="eyebrow">A LITTLE PARTY, A LOT OF LOVE</p>
      <h2>Будь <em>наряднее!</em></h2>
      <p className="dress">Дресс-код: <strong>самое нарядное, что есть!</strong><br/>Блёстки, красивые образы и праздничное настроение приветствуются.</p>
      <div className="rsvp-card">
        <span className="rsvp-kicker">PLEASE RSVP</span>
        <h2>Ты придёшь?</h2>
        {sent ? <p className="success">Ура! Твой ответ получен. До встречи! 💗</p> : <form onSubmit={submit}>
          <label htmlFor="guest">Твоё имя</label>
          <input id="guest" value={name} onChange={e=>setName(e.target.value)} placeholder="Как тебя зовут?" required maxLength="80"/>
          <button className="open-btn" disabled={busy}>{busy?'Отправляем…':'Я приду! ♥'}</button>
        </form>}
      </div>
      <p className="footer">С нетерпением жду встречи · 21.12.2026</p>
    </section>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
