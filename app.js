'use strict';
const heroes = [
  { id:'kolovrat', name:'Евпатий Коловрат', strength:3, rarity:'Легендарная', art:'kolovrat.jpg', skill:'Сила братства', effect:'получает +1 к силе за каждого другого союзника на поле. Максимум +2.' },
  { id:'rerih', name:'Рерих', strength:3, rarity:'Легендарная', skill:'Искусство войны', effect:'при вскрытии может поменяться местами с одним союзником. Если в результате перемещения оказывается в центре, получает +2 к силе.' },
  { id:'kazub', name:'Юля Казуб', strength:4, rarity:'Необычная', art:'kazub.jpg', skill:'Перестановка', effect:'при вскрытии может поменять местами любые две союзные (включая себя) или вражеские карты.' },
  { id:'lobach', name:'Максим Лобачев', strength:4, rarity:'Редкая', skill:'Священный оберег', effect:'при вскрытии выбирает одного союзника. До конца раунда тот не может терять силу и не может быть перемещён способностями противника.' }
];
const $ = selector => document.querySelector(selector);
const byId = id => heroes.find(hero => hero.id === id);
const legendary = hero => hero.rarity === 'Легендарная';
const key = 'rasprya.deck.v1';
const deck = [];
let filter = 'Все';
function reason(hero) {
  if (deck.includes(hero.id)) return 'В колоде';
  if (deck.length >= 9) return 'Колода заполнена';
  if (legendary(hero) && deck.some(id => legendary(byId(id)))) return 'Лимит легендарных';
  return '';
}
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(saved)) for (const id of saved) {
    const hero = byId(id);
    if (hero && !reason(hero)) deck.push(id);
  }
} catch { /* Storage may be unavailable when the page is opened locally. */ }
function pick(hero) {
  const label = reason(hero);
  return `<button class="pick" data-add="${hero.id}" ${label ? 'disabled' : ''} aria-label="${hero.name} — ${label || 'добавить в колоду'}">${label || 'В колоду'}</button>`;
}
function render() {
  $('#cards').innerHTML = heroes.filter(hero => filter === 'Все' || hero.rarity === filter).map(hero => `<article class="card">
    <img class="portrait" loading="lazy" src="./assets/${hero.art || 'back.jpg'}" alt="${hero.art ? hero.name : 'Эскиз рубашки карты'}">
    <div class="info"><span class="meta">${hero.rarity} · Сила ${hero.strength}</span><h3>${hero.name}</h3>
    <p><strong>${hero.skill}:</strong> ${hero.effect}</p>${pick(hero)}</div></article>`).join('');
  $('#choices').innerHTML = heroes.map(hero => `<div class="choice"><span>${hero.name}</span>${pick(hero)}</div>`).join('');
  $('#roster').innerHTML = deck.map(id => `<li><div class="member">${byId(id).name}<button data-remove="${id}" aria-label="Убрать: ${byId(id).name}">Убрать</button></div></li>`).join('');
  $('#navCount').textContent = $('#count').textContent = deck.length + '/9';
  const capacity = heroes.filter(hero => !legendary(hero)).length + Math.min(1, heroes.filter(legendary).length);
  $('#deckNote').textContent = capacity < 9 ? `Черновик колоды. Сейчас доступны ${heroes.length} героя. С учётом лимита легендарных можно выбрать до ${capacity}.` : deck.length === 9 ? 'Колода собрана.' : 'До полной колоды осталось карт: ' + (9 - deck.length);
}
for (const rarity of ['Все', ...new Set(heroes.map(hero => hero.rarity))]) {
  const button = document.createElement('button');
  button.textContent = rarity;
  button.setAttribute('aria-pressed', String(rarity === filter));
  button.onclick = () => {
    filter = rarity;
    for (const item of $('.filters').children) item.setAttribute('aria-pressed', String(item === button));
    render();
  };
  $('.filters').append(button);
}
document.addEventListener('click', event => {
  const button = event.target.closest('[data-add],[data-remove]');
  if (!button) return;
  const id = button.dataset.add || button.dataset.remove;
  const hero = byId(id);
  if (!hero) return;
  const section = button.closest('section');
  if (button.dataset.add && !reason(hero)) deck.push(id);
  else if (button.dataset.remove && deck.includes(id)) deck.splice(deck.indexOf(id),1);
  else return;
  let message = hero.name + (button.dataset.add ? ' — добавлено в колоду.' : ' — карта убрана.');
  try { localStorage.setItem(key,JSON.stringify(deck)); } catch { message += ' Сохранение в этом браузере недоступно.'; }
  render();
  $('#notice').textContent = message;
  const target = section.querySelector('button.pick:not(:disabled),button[data-remove]') || $('#roster button');
  target?.focus({preventScroll:true});
});
const gallery = [['kolovrat.jpg','Евпатий Коловрат'],['kazub.jpg','Юля Казуб'],['art-1.png','Иллюстрация — у фонаря'],['art-2.png','Иллюстрация — под знаменем'],['igor.png','Иллюстрация — в таверне'],['axe.png','Иллюстрация — с руническим топором'],['back.jpg','Эскиз рубашки']];
for (const [file, caption] of gallery) {
  const button = document.createElement('button');
  button.innerHTML = `<img loading="lazy" src="./assets/${file}" alt="${caption}">`;
  button.onclick = () => {
    $('#full').src = './assets/' + file;
    $('#full').alt = $('#caption').textContent = caption;
    $('#viewer').showModal();
  };
  $('#gallery').append(button);
}
$('#close').onclick = () => $('#viewer').close();
render();
const lessonSteps = [
  ['Закрыта','Закрыта','Вскрой свою карту слева.','Вскрыть Рериха'],
  ['Рерих · 3','Закрыта','Сила Рериха — 3. При вскрытии он может обменяться местами с союзником. Попробуй поставить его в центр.','Поменяться с центром'],
  ['Закрыта','Рерих · 5','Рерих переместился в центр и получил +2 к силе. Союзник слева остался закрытым. Теперь свою карту вскрывает соперник.','Повторить ход']
];
let lessonStep = 0;
$('#lesson-next').addEventListener('click', () => {
  lessonStep = (lessonStep + 1) % lessonSteps.length;
  const [left, center, note, action] = lessonSteps[lessonStep];
  $('#lesson-left').textContent = left;
  $('#lesson-center').textContent = center;
  $('#lesson-left').classList.toggle('revealed', lessonStep === 1);
  $('#lesson-center').classList.toggle('revealed', lessonStep === 2);
  $('#lesson-note').textContent = note;
  $('#lesson-next').textContent = action;
});
