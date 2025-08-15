// ====== DOM ======
const board = document.getElementById('board');
const timerEl = document.getElementById('timer');
const shuffleBtn = document.getElementById('shuffleBtn');
const overlay = document.getElementById('coffee-overlay');

// Create tile layer container
const tilesLayer = document.createElement('div');
tilesLayer.className = 'tiles';
board.appendChild(tilesLayer);

// ====== GAME STATE ======
const SIZE = 3;                // 3x3 grid
const GOAL = [1,2,3,4,5,6,7,8,0];
let state = [...GOAL];         // linear 0..8 (0 = blank)
let blankIndex = 8;
let timer = null;
let seconds = 0;
let isAnimating = false;

// ====== TIMER ======
function formatTime(s){
  const m = Math.floor(s/60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2,'0')}`;
}
function startTimer() {
  stopTimer();
  seconds = 0;
  timerEl.textContent = `Time: ${formatTime(seconds)}`;
  timer = setInterval(() => {
    seconds++;
    timerEl.textContent = `Time: ${formatTime(seconds)}`;
  }, 1000);
}
function stopTimer() {
  if (timer) clearInterval(timer);
  timer = null;
}

// ====== UTIL ======
function indexToRC(i){ return [Math.floor(i/SIZE), i % SIZE]; }
function rcToIndex(r,c){ return r*SIZE + c; }

// Tile positions (for transform translate)
function setTileTransform(tile, row, col){
  const cellW = tilesLayer.clientWidth  / SIZE;
  const cellH = tilesLayer.clientHeight / SIZE;
  const tx = col * cellW;
  const ty = row * cellH;
  // expose vars for :active and pop anim
  tile.style.setProperty('--tx', `${tx}px`);
  tile.style.setProperty('--ty', `${ty}px`);
  tile.style.transform = `translate(${tx}px, ${ty}px)`;
}

// Adjacent check (Manhattan distance == 1)
function isAdjacent(i, j){
  const [r1,c1] = indexToRC(i);
  const [r2,c2] = indexToRC(j);
  return (Math.abs(r1 - r2) + Math.abs(c1 - c2)) === 1;
}

// ====== BUILD UI TILES ONCE ======
const tileElems = new Array(9).fill(null).map((_,i) => {
  const el = document.createElement('div');
  el.className = 'tile';
  el.setAttribute('role', 'gridcell');
  if (GOAL[i] !== 0) el.textContent = GOAL[i];
  tilesLayer.appendChild(el);
  return el;
});

function render(initial=false){
  for (let i=0;i<9;i++){
    const val = state[i];
    const el = tileElems[val === 0 ? 0 : val]; // map: value->element (0 gets index 0 elem)
  }
  // Re-map: we'll use a separate mapping array so each number keeps its own element
}

// Create a mapping from value -> element so each number keeps identity/animation
const valueToEl = {};
for (let v = 0; v <= 8; v++){
  // Create unique element per value
  let el = document.createElement('div');
  el.className = 'tile';
  if (v !== 0) el.textContent = v;
  tilesLayer.appendChild(el);
  valueToEl[v] = el;
}

// Place tiles according to current state
function drawPositions(){
  for (let i=0;i<9;i++){
    const v = state[i];
    const [r,c] = indexToRC(i);
    const el = valueToEl[v];
    if (v === 0){
      el.classList.add('blank');
      el.setAttribute('aria-label','blank');
      el.style.pointerEvents = 'none';
    } else {
      el.classList.remove('blank');
      el.setAttribute('aria-label', `tile ${v}`);
      el.style.pointerEvents = 'auto';
    }
    setTileTransform(el, r, c);
  }
}

// Handle click -> move if adjacent
function onTileClick(v){
  if (isAnimating) return;
  if (v === 0) return;
  const i = state.indexOf(v);
  const b = blankIndex;
  if (!isAdjacent(i, b)) return;

  // swap in state
  [state[i], state[b]] = [state[b], state[i]];
  const movedEl = valueToEl[v];

  blankIndex = i;

  isAnimating = true;
  movedEl.addEventListener('transitionend', onAfterMove, { once: true });

  // redraw transforms
  drawPositions();

  // add snap effect after movement visually lands
  function onAfterMove(){
    movedEl.classList.add('snap');
    // remove snap after it applies (allow reusing)
    setTimeout(() => movedEl.classList.remove('snap'), 220);
    isAnimating = false;
    checkWin();
  }
}

// Wire up clicks
for (let v=1; v<=8; v++){
  valueToEl[v].addEventListener('click', () => onTileClick(v));
}

// ====== SHUFFLE (guaranteed solvable): random legal moves from goal ======
function shuffleMoves(steps = 120){
  state = [...GOAL];
  blankIndex = 8;
  for (let s=0; s<steps; s++){
    const neighbors = [];
    const [br, bc] = indexToRC(blankIndex);
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (const [dr,dc] of dirs){
      const r = br + dr, c = bc + dc;
      if (r>=0 && r<SIZE && c>=0 && c<SIZE){
        neighbors.push(rcToIndex(r,c));
      }
    }
    const pick = neighbors[Math.floor(Math.random()*neighbors.length)];
    // swap blank with picked neighbor
    [state[blankIndex], state[pick]] = [state[pick], state[blankIndex]];
    blankIndex = pick;
  }
}

// ====== WIN CHECK ======
function isSolved(){
  for (let i=0;i<9;i++){
    if (state[i] !== GOAL[i]) return false;
  }
  return true;
}

function checkWin(){
  if (!isSolved()) return;
  stopTimer();
  triggerCoffeeOverlay();
}

// ====== OVERLAY ======
function triggerCoffeeOverlay(){
  overlay.classList.remove('show'); // reset
  
  const starsContainer = overlay.querySelector('.stars-container');
  starsContainer.innerHTML = ''; // clear previous stars

  // Create ~20 stars with random positions, sizes, and speeds
  for (let i = 0; i < 20; i++) {
    const star = document.createElement('div');
    star.classList.add('star');
    star.textContent = '★';
    star.style.left = Math.random() * 100 + 'vw';
    star.style.fontSize = (16 + Math.random() * 24) + 'px';
    star.style.animationDuration = (2 + Math.random() * 3) + 's';
    star.style.animationDelay = (Math.random() * 1) + 's';
    starsContainer.appendChild(star);
  }

  setTimeout(() => {
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden','false');
  }, 20);
}



// ====== LAYOUT ADJUST ======
function handleResize(){
  // Re-apply transforms to keep alignment if size changes
  drawPositions();
}
window.addEventListener('resize', handleResize);

// ====== INIT ======
function init(){
  // Ensure overlay hidden
  overlay.classList.remove('show');
  overlay.setAttribute('aria-hidden','true');

  // Start from solved positions visually
  state = [...GOAL];
  blankIndex = 8;
  drawPositions();
}

function newGame(){
  overlay.classList.remove('show');
  overlay.setAttribute('aria-hidden','true');
  shuffleMoves(180 + Math.floor(Math.random()*60));
  drawPositions();
  startTimer();
}

// Button
shuffleBtn.addEventListener('click', newGame);

// Kick off
init();
