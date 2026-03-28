const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Fullscreen functionality
const fullscreenBtn = document.getElementById('fullscreenBtn');
let isFullscreen = false;

function toggleFullscreen() {
    if (!isFullscreen) {
        if (canvas.requestFullscreen) {
            canvas.requestFullscreen();
        } else if (canvas.webkitRequestFullscreen) {
            canvas.webkitRequestFullscreen();
        } else if (canvas.msRequestFullscreen) {
            canvas.msRequestFullscreen();
        }
        isFullscreen = true;
        if (fullscreenBtn) fullscreenBtn.textContent = 'ESC: EXIT FULLSCREEN';
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        } else if (document.msExitFullscreen) {
            document.msExitFullscreen();
        }
        isFullscreen = false;
        if (fullscreenBtn) fullscreenBtn.textContent = 'F: FULLSCREEN';
    }
}

if (fullscreenBtn) {
    fullscreenBtn.addEventListener('click', toggleFullscreen);
}

document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
        isFullscreen = false;
        if (fullscreenBtn) fullscreenBtn.textContent = 'F: FULLSCREEN';
    }
});

// UI Elements
const speedText = document.getElementById('speed');
const gearIndicator = document.getElementById('gearIndicator');
const lapIndicator = document.getElementById('lapIndicator');
const timeIndicator = document.getElementById('timeIndicator');
const levelIndicator = document.getElementById('levelIndicator');

const messageBox = document.getElementById('messageBox');
const titleText = document.getElementById('title');
const skillSelectMenu = document.getElementById('skillSelect');
const winMenu = document.getElementById('winMenu');
const gameOverMenu = document.getElementById('gameOverMenu');
const welcomeMenu = document.getElementById('welcomeMenu');
const nameMenu = document.getElementById('nameMenu');
const teamSelectMenu = document.getElementById('teamSelectMenu');
const tutorialMenu = document.getElementById('tutorialMenu');

const playerNameDisplay = document.getElementById('playerNameDisplay');
const nameError = document.getElementById('nameError');
const tutorialNameDisp = document.getElementById('tutorialNameDisp');

const s1 = document.getElementById('skill1');
const s2 = document.getElementById('skill2');
const s3 = document.getElementById('skill3');

// Game Vars
let width = canvas.width;
let height = canvas.height;

// Player Setup
let maxSpeedLow = 200;
let maxSpeedHigh = 380;
let accel = 150;
let braking = 400;
let decel = 50;
let offRoadDecel = 200;
let offRoadLimit = 80;

let position = 0;
let playerX = 0;
let speed = 0;

let currentLap = 1;
let totalLaps = 2;
let lapTimeLimit = 60.0; // Slightly more time for bigger track
let timer = lapTimeLimit;
let currentLevel = 1;

let bgOffset = 0;
let cloudOffset = 0;

let selectedTeamIndex = 0;
let teamList = ['Mercedes F1', 'Redbull Oracle F1 racing', 'McLaren F1 racing', 'Aston Martin F1', 'Ferrari F1'];

let gameState = 'WELCOME_SCREEN'; // WELCOME_SCREEN, NAME_SCREEN, TEAM_SELECT, TUTORIAL_SCREEN, START_MENU, RACING, WIN_SCREEN, GAME_OVER
let skillLevel = 1;
let gear = 'low'; // 'low', 'high'
let playerName = "";
let displayError = false;
let tutorialDialogue = [
    { speaker: 'Player', text: "So, how are we looking today?" },
    { speaker: 'Manager', text: "We’re in a solid position. Pace looked competitive in qualifying, and the long-run data from practice was encouraging. Tyre degradation is slightly higher than expected, so management will be key." },
    { speaker: 'Player', text: "Yeah, I felt that yesterday. The fronts were starting to go off earlier than I wanted." },
    { speaker: 'Manager', text: "Exactly. So the plan is simple—don’t push too hard in the opening stint. Build gradually, keep the tyres alive, and we’ll capitalize later in the race." },
    { speaker: 'Player', text: "Got it. Play the long game." },
    { speaker: 'Manager', text: "Right. If we execute cleanly, we’re in the fight for a strong finish today." }
];
let tutorialIndex = 0;

// Controls
const keys = { w: false, a: false, s: false, d: false };

document.addEventListener('keydown', (e) => {
    let key = e.key.toLowerCase();

    // Fullscreen toggle
    if (key === 'f') {
        toggleFullscreen();
        return;
    }

    // Name input handling
    if (gameState === 'NAME_SCREEN') {
        e.preventDefault(); // Prevent scrolling
        if (key === 'backspace') {
            playerName = playerName.slice(0, -1);
            displayError = false;
        } else if (key === 'enter') {
            if (playerName.length > 0 && !displayError) {
                gameState = 'TEAM_SELECT';
                showMenu();
            }
        } else if (e.key === ' ') {
            displayError = true;
        } else if (e.key.length === 1 && /[a-zA-Z0-9_]/.test(e.key)) {
            if (playerName.length < 15) {
                playerName += e.key.toUpperCase();
                displayError = false;
            }
        }
        updateNameUI();
        return;
    }

    if (keys.hasOwnProperty(key)) keys[key] = true;

    if (gameState === 'WELCOME_SCREEN') {
        if (key === 'enter') {
            gameState = 'NAME_SCREEN';
            showMenu();
        }
    } else if (gameState === 'TEAM_SELECT') {
        if (key === 'w' || key === 'arrowup') {
            selectedTeamIndex = (selectedTeamIndex - 1 + teamList.length) % teamList.length;
            updateTeamUI();
        } else if (key === 's' || key === 'arrowdown') {
            selectedTeamIndex = (selectedTeamIndex + 1) % teamList.length;
            updateTeamUI();
        } else if (key === 'enter') {
            tutorialIndex = 0;
            gameState = 'TUTORIAL_SCREEN';
            showMenu();
        }
    } else if (gameState === 'TUTORIAL_SCREEN') {
        if (key === 'enter') {
            tutorialIndex++;
            if (tutorialIndex >= tutorialDialogue.length) {
                gameState = 'START_MENU';
                showMenu();
            } else {
                updateTutorialUI();
            }
        }
    } else if (gameState === 'START_MENU') {
        if (key === 'a' || key === 'arrowleft') {
            skillLevel = Math.max(1, skillLevel - 1);
            updateSkillUI();
        }
        if (key === 'd' || key === 'arrowright') {
            skillLevel = Math.min(3, skillLevel + 1);
            updateSkillUI();
        }
        if (key === 'enter') {
            startRace();
        }
    } else if (gameState === 'WIN_SCREEN') {
        if (key === 'enter') {
            currentLevel++;
            gameState = 'START_MENU';
            showMenu();
        }
    } else if (gameState === 'GAME_OVER') {
        if (key === 'enter') {
            gameState = 'START_MENU';
            showMenu();
        }
    } else if (gameState === 'RACING') {
        if (e.code === 'Space') {
            gear = gear === 'low' ? 'high' : 'low';
            gearIndicator.innerText = `GEAR: ${gear.toUpperCase()}`;
        }
    }
});

document.addEventListener('keyup', (e) => {
    let key = e.key.toLowerCase();
    if (keys.hasOwnProperty(key)) keys[key] = false;
});

function updateNameUI() {
    playerNameDisplay.innerText = playerName + (Math.floor(Date.now() / 500) % 2 === 0 ? '_' : '');
    nameError.innerText = displayError ? "NAME IS INVALID (NO SPACES!)" : "";
}

function updateTeamUI() {
    const t0 = document.getElementById('teamOption0');
    const t1 = document.getElementById('teamOption1');
    const t2 = document.getElementById('teamOption2');
    const t3 = document.getElementById('teamOption3');
    const t4 = document.getElementById('teamOption4');
    t0.innerHTML = selectedTeamIndex === 0 ? '> MERCEDES F1 <' : '  MERCEDES F1  ';
    t1.innerHTML = selectedTeamIndex === 1 ? '> REDBULL ORACLE F1 <' : '  REDBULL ORACLE F1  ';
    t2.innerHTML = selectedTeamIndex === 2 ? '> MCLAREN F1 <' : '  MCLAREN F1  ';
    t3.innerHTML = selectedTeamIndex === 3 ? '> ASTON MARTIN F1 <' : '  ASTON MARTIN F1  ';
    t4.innerHTML = selectedTeamIndex === 4 ? '> FERRARI F1 <' : '  FERRARI F1  ';
    t0.className = selectedTeamIndex === 0 ? 'skill-option selected' : 'skill-option';
    t1.className = selectedTeamIndex === 1 ? 'skill-option selected' : 'skill-option';
    t2.className = selectedTeamIndex === 2 ? 'skill-option selected' : 'skill-option';
    t3.className = selectedTeamIndex === 3 ? 'skill-option selected' : 'skill-option';
    t4.className = selectedTeamIndex === 4 ? 'skill-option selected' : 'skill-option';
}

function updateTutorialUI() {
    let line = tutorialDialogue[tutorialIndex];
    let isPlayer = line.speaker === 'Player';
    let speakerName = isPlayer ? playerName : "MANAGER";
    let color = isPlayer ? "#0f0" : "#f00";

    document.getElementById('tutorialSpeaker').innerText = speakerName + ":";
    document.getElementById('tutorialSpeaker').style.color = color;
    document.getElementById('tutorialText').innerText = line.text;

    let avatarEl = document.getElementById('tutorialAvatar');
    if (isPlayer) {
        avatarEl.style.backgroundColor = color;
        console.log('DEBUG: selectedTeamIndex =', selectedTeamIndex);
        if (selectedTeamIndex === 0) {
            avatarEl.style.backgroundImage = `url('mercedes_face.png?t=${Date.now()}')`;
            avatarEl.style.backgroundSize = "cover";
            avatarEl.style.backgroundPosition = "center";
            avatarEl.style.backgroundColor = "#222"; // Fallback color
        } else if (selectedTeamIndex === 1) {
            console.log('DEBUG: Loading Red Bull face');
            console.log('DEBUG: Current redbull_face.png file size check');
            // Force no cache with random timestamp
            const timestamp = Math.random().toString(36).substring(2);
            avatarEl.style.backgroundImage = `url('redbull_face.png?v=${timestamp}')`;
            avatarEl.style.backgroundSize = "cover";
            avatarEl.style.backgroundPosition = "center";
            avatarEl.style.backgroundColor = "#222"; // Fallback color
            console.log('DEBUG: Avatar image set to:', avatarEl.style.backgroundImage);
            console.log('DEBUG: Avatar element:', avatarEl);
        } else if (selectedTeamIndex === 2) {
            avatarEl.style.backgroundImage = `url('mclaren_face.png?t=${Date.now()}')`;
            avatarEl.style.backgroundSize = "cover";
            avatarEl.style.backgroundPosition = "center";
            avatarEl.style.backgroundColor = "#222"; // Fallback color
        } else if (selectedTeamIndex === 3) {
            avatarEl.style.backgroundImage = `url('aston_martin_face.png?t=${Date.now()}')`;
            avatarEl.style.backgroundSize = "cover";
            avatarEl.style.backgroundPosition = "center";
            avatarEl.style.backgroundColor = "#222"; // Fallback color
        } else if (selectedTeamIndex === 4) {
            avatarEl.style.backgroundImage = `url('ferrari_face.png?t=${Date.now()}')`;
            avatarEl.style.backgroundSize = "cover";
            avatarEl.style.backgroundPosition = "center";
            avatarEl.style.backgroundColor = "#222"; // Fallback color
        } else {
            avatarEl.style.backgroundImage = 'none';
        }
        avatarEl.className = "avatar";
    } else {
        avatarEl.style.backgroundColor = 'transparent';
        avatarEl.style.backgroundImage = '';
        avatarEl.className = "avatar manager-face";
    }
}

setInterval(() => {
    if (gameState === 'NAME_SCREEN') updateNameUI(); // Blink cursor
}, 500);

function updateSkillUI() {
    s1.innerHTML = skillLevel === 1 ? '> 1 <' : '  1  ';
    s2.innerHTML = skillLevel === 2 ? '> 2 <' : '  2  ';
    s3.innerHTML = skillLevel === 3 ? '> 3 <' : '  3  ';
    s1.className = skillLevel === 1 ? 'skill-option selected' : 'skill-option';
    s2.className = skillLevel === 2 ? 'skill-option selected' : 'skill-option';
    s3.className = skillLevel === 3 ? 'skill-option selected' : 'skill-option';
}

function showMenu() {
    messageBox.style.display = "block";
    welcomeMenu.style.display = "none";
    nameMenu.style.display = "none";
    teamSelectMenu.style.display = "none";
    tutorialMenu.style.display = "none";
    skillSelectMenu.style.display = "none";
    winMenu.style.display = "none";
    gameOverMenu.style.display = "none";
    titleText.style.display = "block";

    if (gameState === 'WELCOME_SCREEN') {
        titleText.style.display = "none"; // Specific title inside
        welcomeMenu.style.display = "block";
    } else if (gameState === 'NAME_SCREEN') {
        titleText.style.display = "none";
        nameMenu.style.display = "block";
        updateNameUI();
    } else if (gameState === 'TEAM_SELECT') {
        titleText.style.display = "none";
        teamSelectMenu.style.display = "block";
        updateTeamUI();
    } else if (gameState === 'TUTORIAL_SCREEN') {
        titleText.style.display = "none";
        tutorialMenu.style.display = "block";
        updateTutorialUI();
    } else if (gameState === 'START_MENU') {
        titleText.innerText = `LEVEL ${currentLevel}`;
        titleText.style.display = "block";
        skillSelectMenu.style.display = "block";
    } else if (gameState === 'WIN_SCREEN') {
        titleText.innerText = `LEVEL ${currentLevel} CLEAR!`;
        titleText.style.display = "block";
        winMenu.style.display = "block";
    } else if (gameState === 'GAME_OVER') {
        titleText.innerText = "TIME OUT!";
        titleText.style.display = "block";
        gameOverMenu.style.display = "block";
    }
}

// Track and Minimap
let segments = [];
let segmentLength = 200;
let trackLength = 0;
let fieldOfView = 100;
let cameraHeight = 1000;
let cameraDepth = 1 / Math.tan((fieldOfView / 2) * Math.PI / 180);
let drawDistance = 300;
let roadWidth = 2000;

let trackPath = []; // For minimap
let opponentCars = [];

function resetRoad() {
    segments = [];
    opponentCars = [];
    trackPath = [];

    // Increase segments based on level
    const numSegments = 800 + (currentLevel * 400) + Math.floor(Math.random() * 400);

    let currentCurve = 0;
    let trackX = 0, trackY = 0, trackAngle = 0;

    let minX = 0, maxX = 0, minY = 0, maxY = 0;

    // Procedural generation
    for (let i = 0; i < numSegments; i++) {
        if (i % 60 === 0) {
            currentCurve = (Math.random() - 0.5) * 8;
            if (i < 50 || i > numSegments - 50) currentCurve = 0;
        }

        const isLight = Math.floor(i / 3) % 2;
        let segment = {
            p1: { world: { y: 0, z: i * segmentLength }, camera: {}, screen: {} },
            p2: { world: { y: 0, z: (i + 1) * segmentLength }, camera: {}, screen: {} },
            color: isLight ? { road: '#666', grass: '#10aa10', rumble: '#fff' } : { road: '#555', grass: '#009a00', rumble: '#f00' },
            curve: currentCurve,
            sprites: [],
            cars: []
        };

        // Minimap tracking
        trackAngle += currentCurve * 0.05; // adjust for minimap scale curve
        trackX += Math.sin(trackAngle);
        trackY -= Math.cos(trackAngle);
        trackPath.push({ x: trackX, y: trackY });

        if (trackX < minX) minX = trackX; if (trackX > maxX) maxX = trackX;
        if (trackY < minY) minY = trackY; if (trackY > maxY) maxY = trackY;

        // Add Trees
        if (i > 50 && Math.random() > 0.8) {
            let treeX = (Math.random() > 0.5) ? -2.0 - Math.random() * 2 : 2.0 + Math.random() * 2;
            segment.sprites.push({ x: treeX, type: 'tree' });
        }
        if (i > 50 && Math.random() > 0.95) {
            let treeX = (Math.random() > 0.5) ? -3.0 - Math.random() * 2 : 3.0 + Math.random() * 2;
            segment.sprites.push({ x: treeX, type: 'tree' });
        }

        segments.push(segment);
    }

    // Normalize trackPath for minimap drawing
    let mapW = maxX - minX || 1;
    let mapH = maxY - minY || 1;
    let scale = Math.min(160 / mapW, 160 / mapH); // fit within 180x180 map box
    trackPath.forEach(p => {
        p.mapX = (p.x - minX) * scale + 20; // + padding
        p.mapY = (p.y - minY) * scale + 20;
    });

    // Add Start/Finish line
    for (let i = 0; i < 15; i++) {
        segments[i].color.road = i % 2 ? '#fff' : '#000';
        segments[segments.length - 1 - i].color.road = i % 2 ? '#fff' : '#000';
    }

    trackLength = segments.length * segmentLength;

    // Add Opponent Cars evenly spaced to pass them one by one
    let numOpponents = 10 + (skillLevel * 5) + (currentLevel * 2);
    let spacing = (trackLength - 2000) / numOpponents;
    for (let i = 0; i < numOpponents; i++) {
        // Slightly faster each level
        let opponentBaseSpeed = 80 + (skillLevel * 20) + (currentLevel * 5);
        opponentCars.push({
            position: 2000 + (i * spacing),
            z: 0,
            x: (i % 2 === 0 ? -0.4 : 0.4),
            speed: opponentBaseSpeed + Math.random() * 15
        });
    }
}

function project(p, cameraX, cameraY, cameraZ, cameraDepth, width, height, roadWidth) {
    p.camera.x = (p.world.x || 0) - cameraX;
    p.camera.y = (p.world.y || 0) - cameraY;
    p.camera.z = (p.world.z || 0) - cameraZ;

    p.screen.scale = cameraDepth / p.camera.z;
    p.screen.x = Math.round((width / 2) + (p.screen.scale * p.camera.x * width / 2));
    p.screen.y = Math.round((height / 2) - (p.screen.scale * p.camera.y * height / 2));
    p.screen.w = Math.round((p.screen.scale * roadWidth * width / 2));
}

function update(dt) {
    if (gameState !== 'RACING') {
        return;
    }

    timer -= dt;
    if (timer <= 0) {
        timer = 0;
        gameState = 'GAME_OVER';
        showMenu();
    }

    let formatTime = Math.max(0, timer).toFixed(2);
    if (formatTime.length < 5) formatTime = "0" + formatTime;
    timeIndicator.innerText = `TIME: ${formatTime}`;

    let maxS = gear === 'low' ? maxSpeedLow : maxSpeedHigh;

    if (keys.w) {
        speed += accel * dt;
    } else if (keys.s) {
        speed -= braking * dt;
    } else {
        speed -= decel * dt;
    }

    let isOffRoad = Math.abs(playerX) > 1.0;
    if (isOffRoad) {
        if (speed > offRoadLimit) {
            speed -= offRoadDecel * dt;
        }
    }

    if (speed > maxS && !isOffRoad) speed -= offRoadDecel * dt;
    if (speed < 0) speed = 0;

    let currentSegmentIndex = Math.floor(position / segmentLength) % segments.length;
    let currentSegment = segments[currentSegmentIndex];

    if (speed > 0) {
        let driftMultiplier = 0.5 + (skillLevel * 0.4);
        let centrifugalForce = (speed / maxSpeedHigh) * dt * currentSegment.curve * driftMultiplier;
        playerX -= centrifugalForce;
    }

    if (speed > 0) {
        let speedPercent = speed / maxSpeedHigh;
        let dx = dt * 2.5;
        let steerFactor = dx * (1 + (1 - speedPercent));

        if (keys.a) playerX -= steerFactor;
        if (keys.d) playerX += steerFactor;

        bgOffset += currentSegment.curve * (speed / maxSpeedHigh) * dt * 50;
    }

    cloudOffset += dt * 30;

    playerX = Math.max(-1.0, Math.min(1.0, playerX));

    segments.forEach(seg => seg.cars = []);
    for (let i = 0; i < opponentCars.length; i++) {
        let car = opponentCars[i];
        car.position += (car.speed * 1000 / 3600) * dt * 200;
        if (car.position >= trackLength) car.position -= trackLength;

        let carSegIndex = Math.floor(car.position / segmentLength) % segments.length;
        let carSeg = segments[carSegIndex];

        let carCentrifugal = (car.speed / maxSpeedHigh) * dt * carSeg.curve * 1.5;
        car.x -= carCentrifugal;

        if (car.x < -0.8) car.x += dt * 1.0;
        if (car.x > 0.8) car.x -= dt * 1.0;

        carSeg.cars.push(car);

        let zDist = car.position - position;
        if (zDist > 0 && zDist < 300) {
            let xDist = Math.abs(car.x - playerX);
            if (xDist < 0.6) {
                speed = car.speed - 20;
                if (speed < 0) speed = 0;
            }
        }
    }

    speedText.innerText = Math.floor(speed).toString().padStart(3, '0');

    position += (speed * 1000 / 3600) * dt * 200;

    if (position >= trackLength) {
        position -= trackLength;
        currentLap++;
        if (currentLap > totalLaps) {
            gameState = 'WIN_SCREEN';
            showMenu();
        } else {
            lapIndicator.innerText = `LAP: ${currentLap}/${totalLaps}`;
            timer = lapTimeLimit;
        }
    }
}

function drawPolygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.closePath();
    ctx.fill();
}

function drawSprite(item) {
    let spriteX = item.screen.x + (item.screen.w * item.x);
    let spriteY = item.screen.y;
    let spriteScale = item.screen.w / 2000;

    let maxScale = 5.0;
    if (spriteScale > maxScale) spriteScale = maxScale;

    if (item.type === 'tree') {
        let w = 600 * spriteScale;
        let h = 1000 * spriteScale;

        if (spriteX + w < 0 || spriteX - w > width) return;

        // Pixelated retro tree trunk
        ctx.fillStyle = '#654321';
        ctx.fillRect(spriteX - w*0.1, spriteY - h, w*0.2, h);
        ctx.fillStyle = '#4a2f1d';
        ctx.fillRect(spriteX, spriteY - h, w*0.1, h);

        // Pixelated 32-bit retro tree leaves (Blocky)
        ctx.fillStyle = '#228B22';
        ctx.fillRect(spriteX - w*0.5, spriteY - h*0.8, w, h*0.4);
        ctx.fillRect(spriteX - w*0.3, spriteY - h*1.0, w*0.6, h*0.2);
        ctx.fillRect(spriteX - w*0.6, spriteY - h*0.6, w*1.2, h*0.3);

        // 32-bit highlights/shadows
        ctx.fillStyle = '#1e751e';
        ctx.fillRect(spriteX - w*0.5, spriteY - h*0.4, w, h*0.1);
        ctx.fillStyle = '#2ecc71';
        ctx.fillRect(spriteX - w*0.4, spriteY - h*0.9, w*0.3, h*0.1);

    } else if (item.type === 'car') {
        let w = 800 * spriteScale;
        let h = 300 * spriteScale;

        if (spriteX + w < 0 || spriteX - w > width) return;

        let bw = w * 0.8;

        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(spriteX - bw / 2, spriteY - h * 0.1, bw, h * 0.2);

        ctx.fillStyle = '#111';
        ctx.fillRect(spriteX - bw * 0.55, spriteY - h * 0.8, bw * 0.2, h * 0.8);
        ctx.fillRect(spriteX + bw * 0.35, spriteY - h * 0.8, bw * 0.2, h * 0.8);
        ctx.fillRect(spriteX - bw * 0.5, spriteY - h * 0.3, bw * 0.15, h * 0.3);
        ctx.fillRect(spriteX + bw * 0.35, spriteY - h * 0.3, bw * 0.15, h * 0.3);

        // Change car color based on level
        ctx.fillStyle = currentLevel % 2 === 0 ? '#cc0066' : '#0066cc';

        ctx.fillRect(spriteX - bw * 0.5, spriteY - h, bw, h * 0.2);

        ctx.beginPath();
        ctx.moveTo(spriteX - bw * 0.3, spriteY - h * 0.8);
        ctx.lineTo(spriteX + bw * 0.3, spriteY - h * 0.8);
        ctx.lineTo(spriteX + bw * 0.15, spriteY);
        ctx.lineTo(spriteX - bw * 0.15, spriteY);
        ctx.fill();

        ctx.fillRect(spriteX - bw * 0.4, spriteY - h * 0.1, bw * 0.8, h * 0.1);

        ctx.fillStyle = '#222';
        ctx.fillRect(spriteX - bw * 0.15, spriteY - h * 0.6, bw * 0.3, h * 0.2);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(spriteX, spriteY - h * 0.65, bw * 0.12, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawMinimap() {
    // Mini map at top right
    let mapSize = 200;
    let mpx = width - mapSize - 20;
    let mpy = 50; // below title

    // Background for map
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(mpx, mpy, mapSize, mapSize);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(mpx, mpy, mapSize, mapSize);

    if (trackPath.length === 0) return;

    // Draw track
    ctx.beginPath();
    ctx.moveTo(mpx + trackPath[0].mapX, mpy + trackPath[0].mapY);
    for (let i = 1; i < trackPath.length; i += 10) { // optimization, draw every 10th pt
        ctx.lineTo(mpx + trackPath[i].mapX, mpy + trackPath[i].mapY);
    }
    // Close lap
    ctx.lineTo(mpx + trackPath[trackPath.length - 1].mapX, mpy + trackPath[trackPath.length - 1].mapY);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Player position dot
    let playerIdx = Math.floor(position / segmentLength) % trackPath.length;
    let p = trackPath[playerIdx];
    if (p) {
        ctx.fillStyle = '#f00'; // red dot for player
        ctx.beginPath();
        ctx.arc(mpx + p.mapX, mpy + p.mapY, 6, 0, Math.PI * 2);
        ctx.fill();
    }
}

function draw() {
    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, width, height / 2);

    // Draw moving clouds (Retro 32-bit blocky pseudo-sprites)
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
        let clX = ((i * 300) + cloudOffset) % (width + 400);
        if (clX < 0) clX += (width + 400);
        clX -= 200; // allow starting offscreen
        let clY = 30 + (i % 3) * 50;

        ctx.fillRect(clX, clY, 120, 40);
        ctx.fillRect(clX + 20, clY - 20, 80, 20);
        ctx.fillRect(clX + 20, clY + 40, 80, 20);
        ctx.fillRect(clX + 40, clY - 40, 40, 20);

        // simple shading for 32-bit feel
        ctx.fillStyle = '#dcdcdc';
        ctx.fillRect(clX + 20, clY + 40 + 5, 80, 15);
        ctx.fillStyle = '#ffffff';
    }

    // Draw retro 32-bit mountains (flat-shaded polygons with layers)
    for (let i = 0; i < 4; i++) {
        let currentBgOffset = (bgOffset * 2) % (width + 800);
        if (currentBgOffset < 0) currentBgOffset += (width + 800);

        let mX = ((i * 600) - currentBgOffset) % (width + 800);
        if (mX < 0) mX += (width + 800);
        mX -= 400; // Start offscreen

        let mY = height / 2;

        // Back layer mountain
        drawPolygon(ctx, mX, mY, mX + 250, mY - 250, mX + 250, mY - 250, mX + 500, mY, '#4a5b60');
        drawPolygon(ctx, mX, mY, mX + 250, mY - 250, mX + 250, mY - 250, mX + 250, mY, '#5b6e73');

        // Front layer mountain
        drawPolygon(ctx, mX + 200, mY, mX + 350, mY - 150, mX + 350, mY - 150, mX + 500, mY, '#36454f');
        drawPolygon(ctx, mX + 200, mY, mX + 350, mY - 150, mX + 350, mY - 150, mX + 350, mY, '#4a5b60');
    }

    ctx.fillStyle = '#00a000';
    ctx.fillRect(0, height / 2, width, height / 2);

    // Draw only if RACING or START_MENU with track gen
    if (segments.length > 0) {
        let baseSegment = segments[Math.floor(position / segmentLength) % segments.length];
        let basePercent = (position % segmentLength) / segmentLength;

        let playerY = cameraHeight;
        let dx = - (baseSegment.curve * basePercent);
        let x = 0;

        let maxy = height;
        let renderItems = [];

        for (let n = 0; n < drawDistance; n++) {
            let segmentIndex = (Math.floor(position / segmentLength) + n);
            let segment = segments[segmentIndex % segments.length];
            let looped = segmentIndex >= segments.length;

            project(segment.p1, (playerX * roadWidth) - x, playerY, position - (looped ? trackLength : 0), cameraDepth, width, height, roadWidth);
            project(segment.p2, (playerX * roadWidth) - x - dx, playerY, position - (looped ? trackLength : 0), cameraDepth, width, height, roadWidth);

            x = x + dx;
            dx = dx + segment.curve;

            if (segment.p1.camera.z <= cameraDepth || segment.p2.screen.y >= maxy || segment.p2.screen.y >= segment.p1.screen.y) {
                continue;
            }

            ctx.fillStyle = segment.color.grass;
            ctx.fillRect(0, segment.p2.screen.y, width, segment.p1.screen.y - segment.p2.screen.y);

            drawPolygon(ctx,
                segment.p1.screen.x - segment.p1.screen.w * 1.1, segment.p1.screen.y,
                segment.p1.screen.x + segment.p1.screen.w * 1.1, segment.p1.screen.y,
                segment.p2.screen.x + segment.p2.screen.w * 1.1, segment.p2.screen.y,
                segment.p2.screen.x - segment.p2.screen.w * 1.1, segment.p2.screen.y,
                segment.color.rumble
            );

            drawPolygon(ctx,
                segment.p1.screen.x - segment.p1.screen.w, segment.p1.screen.y,
                segment.p1.screen.x + segment.p1.screen.w, segment.p1.screen.y,
                segment.p2.screen.x + segment.p2.screen.w, segment.p2.screen.y,
                segment.p2.screen.x - segment.p2.screen.w, segment.p2.screen.y,
                segment.color.road
            );

            maxy = segment.p1.screen.y;

            if (segment.sprites.length > 0) {
                for (let s of segment.sprites) {
                    renderItems.push({ type: s.type, x: s.x, screen: { ...segment.p1.screen } });
                }
            }
            if (segment.cars.length > 0) {
                for (let c of segment.cars) {
                    renderItems.push({ type: 'car', x: c.x, screen: { ...segment.p1.screen } });
                }
            }
        }

        renderItems.reverse();
        for (let item of renderItems) {
            drawSprite(item);
        }

        drawCar();
        drawMinimap();
    }
}

function drawCar() {
    // Increase car width/height slightly for bigger canvas
    let carW = 200;
    let carH = 80;
    let carX = (width / 2) - (carW / 2);
    let carY = height - carH - 45;

    let carColor = '#e20000'; // Default
    if (selectedTeamIndex === 0) carColor = '#000000'; // Mercedes
    if (selectedTeamIndex === 1) carColor = '#0600ef'; // Redbull
    if (selectedTeamIndex === 2) carColor = '#ff8000'; // Mclaren
    if (selectedTeamIndex === 3) carColor = '#006f62'; // Aston Martin
    if (selectedTeamIndex === 4) carColor = '#e20000'; // Ferrari

    if (speed > 0) {
        carY += (Math.random() - 0.5) * (speed / maxSpeedHigh) * 6;
        carX += (Math.random() - 0.5) * (speed / maxSpeedHigh) * 3;
    }

    let steerTilt = 0;
    if (keys.a) steerTilt = 6;
    if (keys.d) steerTilt = -6;

    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(carX, carY + carH - 5, carW, 15);

    ctx.fillStyle = '#111';
    ctx.fillRect(carX - 15, carY + 40 + steerTilt, 40, 60);
    ctx.fillRect(carX + carW - 25, carY + 40 - steerTilt, 40, 60);

    ctx.fillStyle = carColor;
    ctx.fillRect(carX - 10, carY, carW + 20, 20);

    ctx.fillStyle = '#000';
    ctx.fillRect(carX + 30, carY + 20, 10, 25 + steerTilt);
    ctx.fillRect(carX + carW - 40, carY + 20, 10, 25 - steerTilt);

    ctx.fillStyle = carColor;
    ctx.beginPath();
    ctx.moveTo(carX + 50, carY + 35);
    ctx.lineTo(carX + carW - 50, carY + 35);
    ctx.lineTo(carX + carW - 75, carY + carH);
    ctx.lineTo(carX + 75, carY + carH);
    ctx.fill();

    ctx.fillRect(carX + 40, carY + carH, carW - 80, 15);

    ctx.fillStyle = '#000';
    ctx.fillRect(carX + carW / 2 - 20, carY + 50, 40, 20);

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(carX + carW / 2, carY + 55, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.fillRect(carX + carW / 2 - 10, carY + 50, 20, 8);

    let steerOffset = 0;
    if (keys.a) steerOffset = -10;
    if (keys.d) steerOffset = 10;
    ctx.fillStyle = '#111';
    ctx.fillRect(carX + 50 + steerOffset, carY + carH - 25 + steerTilt, 28, 45);
    ctx.fillRect(carX + carW - 78 + steerOffset, carY + carH - 25 - steerTilt, 28, 45);
}

let lastTime = performance.now();
function gameLoop(now) {
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    if (dt > 0.1) dt = 0.1;

    update(dt);
    draw();

    requestAnimationFrame(gameLoop);
}

function init() {
    updateSkillUI();
    showMenu();
    resetRoad(); // Just so background shows something
    requestAnimationFrame(gameLoop);
}

function startRace() {
    gameState = 'RACING';
    messageBox.style.display = "none";
    levelIndicator.innerText = `LEVEL: ${currentLevel}`;

    timer = lapTimeLimit;
    currentLap = 1;
    speed = 0;
    position = 0;
    playerX = 0;
    gear = 'low';
    gearIndicator.innerText = `GEAR: LOW`;
    resetRoad(); // Generate road and cars based on skillLevel & currentLevel

    lapIndicator.innerText = `LAP: ${currentLap}/${totalLaps}`;
}

init();
