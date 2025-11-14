//#region CONSTANTS ------------------------------------------------------------------
const FPS = 1000 / 60;
const STATES = { MENU: 1, PLAY: 2, GAMEOVER: 3, HIGHSCORES: 4 }
const rowScores = [30, 20, 10, 10]; // Top row = 30 pts, descending   
//#endregion

//#region Game variables -------------------------------------------------------------
const scene = document.getElementById("scene");
const brush = getBrush();

let score; 
let wave; //Both are set in function startPlay()

let highscore = 0; //Needs to persist longer than score & wave, beyond startPlay() !

let currentState = STATES.MENU; //was IDLE, which seems to make no sense ever

// ------

const MENU = {
  currentIndex: 0,
  buttons: [
    { text: "Play", action: startPlay },
    { text: "Highscores", action: showHighscores }
  ]
}

// ------

const ship = {
  x: (scene.width * 0.5) - 50,
  y: scene.height - 30,
  width: 50,
  height: 20,
  velocityX: 0,
  velocityY: 0,
  maxVelocity: 3
}

const Ufo = {
  width: 60,
  height: 30,
  x: 0,
  y: 50,
  speed: 2,
  active: false,
  pointValue: 1000
};

// ------

const projectileWidth = 3;
const projectileHeight = 5;
const projectileSpeed = 2;
const projectileCooldown = 40;
let cooldown = 0;
let projectiles = [];

// ------

const NPC = { //Might rename NPC to enemyFleet for clarity
  width: 50,
  height: 20,
  padding: 20, //Horizontal space between invaders in a row
  sx: 50,
  sy: 20,
  speed: 1,
  direction: 1,
  entities: []
}

const npcPerRow = Math.floor((scene.width - NPC.height) / (NPC.width + NPC.height));

// ------

// Movement back and forth of NPC´s are govered by counting up to a level
const maxMovementSteps = 50;
let movementSteps = maxMovementSteps;

// ------
// The following is a simple way of 
let controlKeys = {
  ArrowDown: false,
  ArrowUp: false,
  ArrowLeft: false,
  ArrowRight: false,
  " ": false, // space
}

window.addEventListener("keydown", function (e) { //Up & down only for menu nav currently
  controlKeys[e.key] = true;
});

window.addEventListener("keyup", function (e) {
  controlKeys[e.key] = false;
})


//#endregion


//#region Game engine ----------------------------------------------------------------

function init() {
  ship.x = (scene.width * 0.5) - ship.width * 0.5; //Resets player position after each wave completion
  ship.velocityX = 0;   

  NPC.speed += 1.3; //But speed resets on ne playthrough. Such a relative increase is more flexible for code adjustments. 
  NPC.entities = []; //To add new invaders after killing all, called a "wave"

  const colors = ["Yellow", "Green", "Blue", "Red"]; //Task 2
  const rowHeight = NPC.height + NPC.padding;  //No need to make rowHeight global

  for (let row = 0; row < 4; row++) {
        let x = NPC.sx;
        let y = NPC.sy + row * rowHeight;
        
        for (let i = 0; i < npcPerRow; i++) {
            NPC.entities.push({
                x,
                y,
                color: colors[row],
                active: true,  //means invader is alive & visible
                width: NPC.width,
                height: NPC.height,
                row: row,
                pointValue: rowScores[row]
            });
    
            x += NPC.width + NPC.padding;
        }
    }

  //currentState = STATES.MENU;  //Seems WRONG here!?
  update();
}

function update(time) {

  if (currentState === STATES.MENU) {
    updateMenu(time);
  } else if (currentState === STATES.PLAY) {
    updateGame(time);
  }

  draw();
  requestAnimationFrame(update)
}

function draw() {
  clearScreen();

  if (currentState === STATES.MENU) {
    drawMenu();
  } else if (currentState === STATES.GAMEOVER) {
    drawGameOver();       
  } else if (currentState === STATES.PLAY) {
    drawGameState();
  } else if (currentState === STATES.HIGHSCORES) {
    drawHighscores();
  }   

}

init(); // Starts the game

//#endregion


//#region Game functions

function updateMenu(dt) {

  if (controlKeys[" "]) {
   // controlKeys[" "] = false; //Prevents instant backwards to main menue; BREAKS whole main menue though!!
    MENU.buttons[MENU.currentIndex].action();
  }


  if (controlKeys.ArrowUp) {
    MENU.currentIndex--;
  } else if (controlKeys.ArrowDown) {
    MENU.currentIndex++;
  }

  MENU.currentIndex = clamp(MENU.currentIndex, 0, MENU.buttons.length - 1);


}

function drawMenu() {
  let sy = 100;  //Starting y axis, where text appears
  for (let i = 0; i < MENU.buttons.length; i++) {


    let text = MENU.buttons[i].text;
    if (i == MENU.currentIndex) {
      text = `* ${text} *`
    }

    brush.font = "50px serif";
    brush.fillText(text, 100, sy);
    sy += 50; //How much space in between text

  }
}

function drawGameOver() {
  highscore = Math.max(highscore, score);

  brush.fillStyle = "white";
  brush.font = "30px Arial";
  brush.fillText("GAME OVER", 100, 150);
  brush.fillText(`Score: ${score}`, 100, 200);
  brush.fillText(`Highscore: ${highscore}`, 100, 250);

  brush.fillText("Press UP or DOWN arrow key to return to main menu.", 100, 300);
    
  if (controlKeys.ArrowUp || controlKeys.ArrowDown) {
    currentState = STATES.MENU;
    }
}   

function drawHighscores() {
  clearScreen();
  brush.fillStyle = "white";
  brush.font = "30px Arial";
  brush.fillText("Highscore", 100, 150);
  brush.fillText(`${highscore}`, 100, 200);
  brush.font = "20px Arial";
  brush.fillText("Press left <- or right arrow key -> to return to main menu.", 100, 250);
    
  if (controlKeys.ArrowLeft || controlKeys.ArrowRight) {
    currentState = STATES.MENU;
    }
}

function drawUfo() {
  if (Ufo.active) {
    brush.fillStyle = "purple";
    brush.fillRect(Ufo.x, Ufo.y, Ufo.width, Ufo.height);
  }
}

function updateGame(dt) {
  updateShip();
  updateUfo();
  updateProjectiles();
  updateInvaders();

  if (isGameOver()) {
    currentState = STATES.GAMEOVER;
  }

  // if all current invaders are destroyed
  if (NPC.entities.every(invader => !invader.active)) {
    wave++;
    init(); //Will also spawn new wave
  }
}

/* function updateInvaders() {
  let ty = 0;

  if (NPC.direction == 1 && movementSteps >= maxMovementSteps * 2) {
    movementSteps = 0;
    NPC.direction *= -1
  } else if (NPC.direction == -1 && movementSteps >= maxMovementSteps * 2) {
    movementSteps = 0;
    NPC.direction *= -1;
    ty += NPC.height;
  }

  let tx = NPC.speed * NPC.direction;

  for (let i = 0; i < NPC.entities.length; i++) {   //was: for (let i = 0; i < npcPerRow; i++) {
    let invader = NPC.entities[i];

    if (invader.active) {
      invader.x += tx;
      invader.y += ty;

      if (isShot(invader)) {
        invader.active = false;
      }
    }
  }
  movementSteps++;
}  */


function updateInvaders() { //Rebuild entirely to be closer to original and fix movement problems
  const wallMargin = 10;
  let leftEdge = scene.width;
  let rightEdge = 0;
  let drop = false;
  
  movementSteps++;
  if (movementSteps >= maxMovementSteps) {
        movementSteps = 0; //Ensures NPC.speed difficulty increases stay meaningful!
    } else {  //Skips movement this frame for retro aesthetics & slower speed
     for (let i = 0; i < NPC.entities.length; i++) {  
        let invader = NPC.entities[i];
        if (invader.active && isShot(invader)) {
            invader.active = false;
            }
        }
        return;
    }
  movementSteps = 0;

  for (let i = 0; i < NPC.entities.length; i++) {  //Finds borders
    let invader = NPC.entities[i];
    if (invader.active) {
      leftEdge = Math.min(leftEdge, invader.x);
      rightEdge = Math.max(rightEdge, invader.x + NPC.width);
      }
    }


  if (rightEdge >= scene.width - wallMargin || leftEdge <= wallMargin) { //checks wall collision
    NPC.direction *= -1;
    drop = true;
  }

  for (let i = 0; i < NPC.entities.length; i++) { //Moves ALL invaders
    let invader = NPC.entities[i];
    if (invader.active) {
      invader.x += NPC.speed * NPC.direction;
      if (drop) {
        invader.y += NPC.height;
      }
      if (isShot(invader)) {
        invader.active = false;
      }
    }
  }
}   




function isGameOver() {
  for (let invader of NPC.entities) {
     if (invader.active && invader.y + invader.height >= ship.y) {
       return true;
      }
    }
  return false;
}

function isShot(target) {

  for (let i = 0; i < projectiles.length; i++) {
    let projectile = projectiles[i];
    if (overlaps(target.x, target.y, target.width, target.height, projectile.x, projectile.y, projectile.width, projectile.height)) {
      projectile.active = false;
      score += target.pointValue;   
      return true;
    }
  }

  return false;
}

function updateShip() {  //PLAYER movement!
  if (controlKeys.ArrowLeft) {
    ship.velocityX--;
  } else if (controlKeys.ArrowRight) {
    ship.velocityX++;
  }

  ship.velocityX = clamp(ship.velocityX, ship.maxVelocity * -1, ship.maxVelocity);

  let tmpX = ship.x + ship.velocityX;
  tmpX = clamp(tmpX, 0, scene.width - ship.width);

  ship.x = tmpX;

  cooldown--;

  if (controlKeys[" "] && cooldown <= 0) {
    projectiles.push({ x: ship.x + ship.width * 0.5, y: ship.y, dir: -1, active: true, width: projectileWidth, height: projectileHeight });
    cooldown = projectileCooldown;
  }
}

function updateUfo() {
  if (!Ufo.active) {
    spawnUfo();
    return;
  }

  Ufo.x += Ufo.speed;
  if (Ufo.x > scene.width) {
    Ufo.active = false;
  }

  if (isShot(Ufo)) {
    score += Ufo.pointValue;
    Ufo.active = false;
  }
}


function updateProjectiles() {
  let activeProjectiles = [];

  for (let i = 0; i < projectiles.length; i++) {
    let projectile = projectiles[i];
    projectile.y += projectileSpeed * projectile.dir;

    if (projectile.y + projectileHeight > 0 && projectile.active) {
      activeProjectiles.push(projectile);
    }
  }
  projectiles = activeProjectiles;
}

function drawGameState() {
  drawUfo();
  brush.fillStyle = "Black";
  brush.fillRect(ship.x, ship.y, ship.width, ship.height);
  brush.fillText(`Score: ${score}`, 10, 30);   

  for (let projectile of projectiles) {
    if (projectile.active) {
      brush.fillRect(projectile.x, projectile.y, projectileWidth, projectileHeight);
    }
  }

  for (let i = 0; i < NPC.entities.length; i++) {  //was:  for (let i = 0; i < npcPerRow; i++) {
    let invader = NPC.entities[i];
    if (invader.active) {
      brush.fillStyle = invader.color;
      brush.fillRect(invader.x, invader.y, NPC.width, NPC.height);
    }
  }
}

function startPlay() {
  //I intentionally reset game-wide variables here, 1x per playthrough. Not in init()
  score = 0;
  wave = 1;
  NPC.speed = 10;  // 1 has been way too slow with my NEW movement alghorithms
  movementSteps = maxMovementSteps;

  currentState = STATES.PLAY;
  init();  //This will spawn 1 wave every time it is being called
}

//#endregion

//#region Utility functions ----------------------------------------------------------

function showHighscores() {
  currentState = STATES.HIGHSCORES;
}


/* function freezeScreen(duration) {
  if (currentTimeout) {
     clearTimeout(currentTimeout); //Else severe malfunctions when calling timeout multiple times!
  }

  currentTimeout = setTimeout(() => {
     currentState = STATE.MENU; //Not re-usable for other game states like this though
  }, duration);
} */

function spawnUfo() {
  if (Ufo.active === false) {
    if (Math.random() < 0.002) {
      Ufo.active = true;
      Ufo.x = 0;
      Ufo.y = 50;
      Ufo.speed = 2;
    }
  }
}

function getBrush() {
  return scene.getContext("2d");
}

function clearScreen() {
  if (brush) {
    brush.clearRect(0, 0, scene.width, scene.height);
  }
}

function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max)
}

function overlaps(x1, y1, w1, h1, x2, y2, w2, h2) { //Can be used for mouse button overlaps as well as collision detection

  if (x1 + w1 < x2 || x2 + w2 < x1) { //w is width
    return false;
  }

  if (y1 + h1 < y2 || y2 + h2 < y1) { //h is height
    return false;
  }

  return true;
}
//#endregion
