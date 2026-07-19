// PaintApp - Application de Dessin et de Notes
// Version améliorée avec déplacement fluide des formes, thèmes clair/sombre
// et prise en charge du DPI élevé (plein écran, Retina, etc.)
// Gomme fonctionnant comme un pinceau d'effacement (destination-out)

let canvas, ctx;
let isDrawing = false;
let isMoving = false;
let lastX = 0;
let lastY = 0;
let mousePos = { x: 0, y: 0 };

// Stockage des formes dessinées
let shapes = [];
let selectedShape = null;

// Configuration actuelle
let currentTool = 'pencil';
let currentColor = '#000000';
let currentSize = 5;
let isDarkTheme = false;
let devicePixelRatio = window.devicePixelRatio || 1;

// Éléments du DOM (initialisés dans initCanvas)
let colorPicker, sizeSlider, sizeValue, clearBtn, saveBtn, themeToggleBtn;

// Initialisation
function initCanvas() {
    // Éléments du DOM
    colorPicker = document.getElementById('colorPicker');
    sizeSlider = document.getElementById('sizeSlider');
    sizeValue = document.getElementById('sizeValue');
    clearBtn = document.getElementById('clearBtn');
    saveBtn = document.getElementById('saveBtn');

    canvas = document.getElementById('paintCanvas');
    ctx = canvas.getContext('2d');

    // Bouton thème (créé dynamiquement)
    themeToggleBtn = document.createElement('button');
    themeToggleBtn.innerHTML = '🌙';
    themeToggleBtn.title = 'Basculer thème clair/sombre';
    themeToggleBtn.className = 'theme-toggle-btn';
    themeToggleBtn.addEventListener('click', toggleTheme);
    document.querySelector('.toolbar').prepend(themeToggleBtn);

    // Définir la taille du canvas selon le conteneur (avec DPI)
    resizeCanvas();

    // Configuration du contexte
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Écouteurs d'événements
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseleave', stopDrawing);

    // Support tactile
    canvas.addEventListener('touchstart', handleTouchStart);
    canvas.addEventListener('touchmove', handleTouchMove);
    canvas.addEventListener('touchend', handleTouchEnd);

    // Boutons
    colorPicker.addEventListener('change', (e) => {
        currentColor = e.target.value;
    });

    sizeSlider.addEventListener('input', (e) => {
        currentSize = parseInt(e.target.value);
        sizeValue.textContent = currentSize;
    });

    clearBtn.addEventListener('click', clearCanvas);
    saveBtn.addEventListener('click', saveCanvas);

    // Outils
    document.querySelectorAll('.tool-btn').forEach(button => {
        button.addEventListener('click', () => {
            const tool = button.dataset.tool;
            setTool(tool);
        });
    });

    // Initialiser l'affichage de la taille
    updateSizeDisplay();

    // Appliquer le thème initial
    updateBackground();
}

// Retourne la couleur de fond selon le thème
function getBackgroundColor() {
    return isDarkTheme ? '#1e1e1e' : '#ffffff';
}

// Met à jour l'arrière-plan du canvas
function updateBackground() {
    ctx.fillStyle = getBackgroundColor();
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// Bascule entre thème clair et sombre
function toggleTheme() {
    isDarkTheme = !isDarkTheme;
    themeToggleBtn.innerHTML = isDarkTheme ? '☀️' : '🌙';
    themeToggleBtn.title = isDarkTheme ? 'Passer au thème clair' : 'Passer au thème sombre';
    document.body.className = isDarkTheme ? 'dark-theme' : 'light-theme';
    updateBackground();
    redrawCanvas(); // Redessiner les éléments avec le nouveau fond
}

// Redimensionner le canvas (tient compte du DPI)
function resizeCanvas() {
    const container = document.querySelector('.container');
    const desiredWidth = Math.min(container.clientWidth - 40, 1200);
    const desiredHeight = Math.min(container.clientHeight - 200, 600);

    // Résolution réelle du canvas (en pixels physiques)
    canvas.width = Math.round(desiredWidth * devicePixelRatio);
    canvas.height = Math.round(desiredHeight * devicePixelRatio);

    // Taille affichée (en pixels CSS)
    canvas.style.width = desiredWidth + 'px';
    canvas.style.height = desiredHeight + 'px';

    // Appliquer l'échelle du contexte pour que les coordonnées de dessin restent en pixels CSS
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    // Alternative: ctx.scale(devicePixelRatio, devicePixelRatio);

    // Redessiner le contenu existant
    redrawCanvas();
}

// Définir l'outil actif
function setTool(tool) {
    currentTool = tool;

    // Mettre à jour l'interface
    document.querySelectorAll('.tool-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tool === tool);
    });

    // Changer le curseur selon l'outil
    if (tool === 'select') {
        canvas.style.cursor = 'move';
    } else if (tool === 'eraser') {
        canvas.style.cursor = 'url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%2724%27 height=%2724%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23000%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27>%20<line x1=%224%22 y1=%224%22 x2=%2220%22 y2=%2220%22></line><line x1=%2220%22 y1=%224%22 x2=%224%22 y2=%2220%22></line></svg>") 12 12, auto';
    } else {
        canvas.style.cursor = 'crosshair';
    }
}

// Démarrer le dessin
function startDrawing(e) {
    isDrawing = true;
    [lastX, lastY] = [e.offsetX, e.offsetY];
    mousePos = { x: e.offsetX, y: e.offsetY };

    // Vérifier si on veut déplacer une forme (seulement avec l'outil sélection)
    if (currentTool === 'select') {
        const shape = getShapeAtPosition(mousePos);
        if (shape) {
            selectedShape = shape;
            isMoving = true;
            return; // Ne pas commencer à dessiner
        }
    }

    // Commencer une nouvelle forme
    if (currentTool === 'pencil' || currentTool === 'brush') {
        shapes.push({
            type: currentTool,
            points: [{ x: lastX, y: lastY }],
            color: currentColor,
            size: currentSize
        });
    } else if (currentTool === 'text') {
        handleTextInput();
    } else if (['circle', 'rectangle', 'line'].includes(currentTool)) {
        shapes.push({
            type: currentTool,
            x: lastX,
            y: lastY,
            width: 0,
            height: 0,
            color: currentColor,
            size: currentSize
        });
    }
    // Pour l'effaceur, on ne crée pas de forme
}

// Dessiner
function draw(e) {
    if (!isDrawing) return;

    const currentX = e.offsetX;
    const currentY = e.offsetY;
    mousePos = { x: currentX, y: currentY };

    if (isMoving && selectedShape) {
        // Déplacer la forme sélectionnée
        const dx = currentX - lastX;
        const dy = currentY - lastY;

        switch(selectedShape.type) {
            case 'circle':
            case 'rectangle':
            case 'line':
                selectedShape.x += dx;
                selectedShape.y += dy;
                break;

            case 'text':
                selectedShape.x += dx;
                selectedShape.y += dy;
                break;

            case 'pencil':
            case 'brush':
                // Pour les lignes libres, décaler tous les points
                selectedShape.points.forEach(point => {
                    point.x += dx;
                    point.y += dy;
                });
                break;
        }

        lastX = currentX;
        lastY = currentY;
        redrawCanvas();
        return;
    }

    // Dessin normal (crayon, pinceau, gomme)
    ctx.lineWidth = currentSize * 2;

    if (currentTool === 'pencil' || currentTool === 'brush' || currentTool === 'eraser') {
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(currentX, currentY);

        if (currentTool === 'eraser') {
            ctx.globalCompositeOperation = 'destination-out';
            ctx.strokeStyle = 'rgba(0,0,0,1)'; // couleur quelconque, l'effet vient du composite
        } else {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = currentColor;
        }

        ctx.stroke();

        [lastX, lastY] = [currentX, currentY];

        // Ajouter un point pour les outils de tracé libre (sauf gomme)
        if ((currentTool === 'pencil' || currentTool === 'brush') &&
            shapes.length > 0 &&
            shapes[shapes.length - 1].type === currentTool) {
            shapes[shapes.length - 1].points.push({ x: currentX, y: currentY });
        }

        // Restaurer l'opération de composition pour les dessins suivants
        if (currentTool === 'eraser') {
            ctx.globalCompositeOperation = 'source-over';
        }
    } else if (['circle', 'rectangle', 'line'].includes(currentTool) && shapes.length > 0) {
        // Mettre à jour la forme en cours de création
        const lastShape = shapes[shapes.length - 1];
        if (lastShape && lastShape.type === currentTool) {
            if (currentTool === 'rectangle') {
                // Pour le rectangle: largeur = X actuel - X de départ, hauteur = Y actuel - Y de départ
                lastShape.width = currentX - lastShape.x;
                lastShape.height = currentY - lastShape.y;
            } else if (currentTool === 'circle') {
                // Pour le cercle: rayon = distance entre point de départ et position actuelle
                const dx = currentX - lastShape.x;
                const dy = currentY - lastShape.y;
                const radius = Math.sqrt(dx * dx + dy * dy);
                // Stockage du diamètre pour uniformité avec le format x,y,width,height
                lastShape.width = radius * 2;
                lastShape.height = radius * 2;
            } else if (currentTool === 'line') {
                // Pour la ligne: on stocke les deux points
                lastShape.x1 = lastShape.x;
                lastShape.y1 = lastShape.y;
                lastShape.x2 = currentX;
                lastShape.y2 = currentY;
            }
        }
        redrawCanvas();
    }
}

// Arrêter le dessin
function stopDrawing() {
    if (!isDrawing) return;
    isDrawing = false;

    // Réinitialiser la sélection si on n'était pas en déplacement
    if (!isMoving) {
        selectedShape = null;
    }

    isMoving = false;
}

// Gestion du toucher
function handleTouchStart(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousedown', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    canvas.dispatchEvent(mouseEvent);
}

function handleTouchMove(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    canvas.dispatchEvent(mouseEvent);
}

function handleTouchEnd(e) {
    e.preventDefault();
    const mouseEvent = new MouseEvent('mouseup', {
        clientX: e.changedTouches[0].clientX,
        clientY: e.changedTouches[0].clientY
    });
    canvas.dispatchEvent(mouseEvent);
}

// Obtenir la position de la souris relatives au canvas (en pixels CSS)
function getMousePos(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: evt.clientX - rect.left,
        y: evt.clientY - rect.top
    };
}

// Trouver une forme à une position donnée
function getShapeAtPosition(pos) {
    // Vérifier dans l'ordre inverse (du plus récent au plus ancien)
    for (let i = shapes.length - 1; i >= 0; i--) {
        const shape = shapes[i];
        let hit = false;

        switch(shape.type) {
            case 'circle':
                const radius = Math.abs(shape.width) / 2;
                const distanceToCenter = Math.sqrt(
                    Math.pow(pos.x - shape.x, 2) +
                    Math.pow(pos.y - shape.y, 2)
                );
                hit = Math.abs(distanceToCenter - radius) < (shape.size * 2 + 5);
                break;

            case 'rectangle':
                hit = (pos.x >= shape.x - 5 && pos.x <= shape.x + shape.width + 5 &&
                       pos.y >= shape.y - 5 && pos.y <= shape.y + shape.height + 5);
                break;

            case 'line':
                // Distance point-segment
                const x1 = shape.x1 !== undefined ? shape.x1 : shape.x;
                const y1 = shape.y1 !== undefined ? shape.y1 : shape.y;
                const x2 = shape.x2 !== undefined ? shape.x2 : (shape.x + shape.width);
                const y2 = shape.y2 !== undefined ? shape.y2 : (shape.y + shape.height);

                const A = {x: x1, y: y1};
                const B = {x: x2, y: y2};
                const P = {x: pos.x, y: pos.y};

                const AB = {x: B.x - A.x, y: B.y - A.y};
                const AP = {x: P.x - A.x, y: P.y - A.y};
                const AB2 = AB.x * AB.x + AB.y * AB.y;
                const ap_ab = AP.x * AB.x + AP.y * AB.y;

                let t = 0;
                if (AB2 > 0) {
                    t = ap_ab / AB2;
                    t = Math.max(0, Math.min(1, t));
                }

                const closest = {
                    x: A.x + AB.x * t,
                    y: A.y + AB.y * t
                };

                const distance = Math.sqrt(
                    Math.pow(P.x - closest.x, 2) +
                    Math.pow(P.y - closest.y, 2)
                );

                hit = distance < (shape.size * 2 + 5);
                break;

            case 'text':
                hit = (pos.x >= shape.x - 5 && pos.x <= shape.x + ctx.measureText(shape.text).width + 5 &&
                       pos.y >= shape.y - shape.size * 2 - 5 && pos.y <= shape.y + 5);
                break;

            case 'pencil':
            case 'brush':
                // Vérifier la proximité avec les points
                hit = shape.points.some(point =>
                    Math.sqrt(Math.pow(pos.x - point.x, 2) + Math.pow(pos.y - point.y, 2)) < (shape.size + 5)
                );
                break;
        }

        if (hit) return shape;
    }
    return null;
}

// Gestion du texte
function handleTextInput() {
    const text = prompt("Entrez votre texte :");
    if (text === null || text.trim() === '') return;

    const pos = getMousePos({clientX: mousePos.x + canvas.getBoundingClientRect().left,
                           clientY: mousePos.y + canvas.getBoundingClientRect().top});

    shapes.push({
        type: 'text',
        text: text,
        x: pos.x,
        y: pos.y,
        color: currentColor,
        size: currentSize
    });

    redrawCanvas();
}

// Effacer le canvas
function clearCanvas() {
    if (confirm("Êtes-vous sûr de vouloir effacer tout le dessin ?")) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = getBackgroundColor();
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        shapes = [];
        selectedShape = null;
    }
}

// Sauvegarder le canvas
function saveCanvas() {
    const link = document.createElement('a');
    link.download = 'peinture-' + Date.now() + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
}

// Redessiner tout le canvas
function redrawCanvas() {
    // Effacer et redessiner le fond
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = getBackgroundColor();
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Redessiner toutes les formes
    shapes.forEach(shape => {
        switch(shape.type) {
            case 'pencil':
            case 'brush':
                if (shape.points.length < 2) return;

                ctx.beginPath();
                ctx.moveTo(shape.points[0].x, shape.points[0].y);
                for (let i = 1; i < shape.points.length; i++) {
                    ctx.lineTo(shape.points[i].x, shape.points[i].y);
                }
                ctx.strokeStyle = shape.color;
                ctx.lineWidth = shape.size * 2;
                ctx.stroke();
                break;

            case 'circle':
                const radius = Math.abs(shape.width) / 2;
                ctx.beginPath();
                ctx.arc(shape.x, shape.y, radius, 0, Math.PI * 2);
                ctx.strokeStyle = shape.color;
                ctx.lineWidth = shape.size * 2;
                ctx.stroke();
                break;

            case 'rectangle':
                ctx.strokeStyle = shape.color;
                ctx.lineWidth = shape.size * 2;
                ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);
                break;

            case 'line':
                const x1 = shape.x1 !== undefined ? shape.x1 : shape.x;
                const y1 = shape.y1 !== undefined ? shape.y1 : shape.y;
                const x2 = shape.x2 !== undefined ? shape.x2 : (shape.x + shape.width);
                const y2 = shape.y2 !== undefined ? shape.y2 : (shape.y + shape.height);

                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.strokeStyle = shape.color;
                ctx.lineWidth = Math.max(shape.size * 2, 1); // Minimum 1px pour les lignes
                ctx.stroke();
                break;

            case 'text':
                ctx.save();
                ctx.font = `${shape.size * 2}px Arial`;
                ctx.fillStyle = shape.color;
                ctx.fillText(shape.text, shape.x, shape.y);
                ctx.restore();
                break;
        }
    });

    // Mettre en surbrillance la forme sélectionnée
    if (selectedShape && isMoving) {
        ctx.save();
        ctx.strokeStyle = '#ff6b6b';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);

        switch(selectedShape.type) {
            case 'circle':
                const radius = Math.abs(selectedShape.width) / 2;
                ctx.beginPath();
                ctx.arc(selectedShape.x, selectedShape.y, radius, 0, Math.PI * 2);
                ctx.stroke();
                break;

            case 'rectangle':
                ctx.strokeRect(
                    selectedShape.x,
                    selectedShape.y,
                    selectedShape.width,
                    selectedShape.height
                );
                break;

            case 'line':
                const x1 = selectedShape.x1 !== undefined ? selectedShape.x1 : selectedShape.x;
                const y1 = selectedShape.y1 !== undefined ? selectedShape.y1 : selectedShape.y;
                const x2 = selectedShape.x2 !== undefined ? selectedShape.x2 : (selectedShape.x + selectedShape.width);
                const y2 = selectedShape.y2 !== undefined ? selectedShape.y2 : (selectedShape.y + selectedShape.height);

                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
                break;

            case 'text':
                ctx.font = `${selectedShape.size * 2}px Arial`;
                const textWidth = ctx.measureText(selectedShape.text).width;
                ctx.strokeRect(
                    selectedShape.x,
                    selectedShape.y - selectedShape.size * 2,
                    textWidth,
                    selectedShape.size * 2
                );
                break;

            case 'pencil':
            case 'brush':
                if (selectedShape.points.length < 2) return;
                ctx.beginPath();
                ctx.moveTo(selectedShape.points[0].x, selectedShape.points[0].y);
                for (let i = 1; i < selectedShape.points.length; i++) {
                    ctx.lineTo(selectedShape.points[i].x, selectedShape.points[i].y);
                }
                ctx.strokeStyle = '#ff6b6b';
                ctx.lineWidth = 3;
                ctx.stroke();
                break;
        }

        ctx.restore();
    }
}

// Gestion du redimensionnement de la fenêtre
window.addEventListener('resize', () => {
    if (!ctx) return; // Safety check

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    resizeCanvas();
    ctx.putImageData(imageData, 0, 0);
});

// Initialiser quand le DOM est chargé
document.addEventListener('DOMContentLoaded', () => {
    initCanvas();
    setTool('pencil'); // Outil par défaut

    // Afficher un message de bienvenue après un court délai
    setTimeout(() => {
        alert('Bienvenue dans PaintApp !\n\n' +
              '🎨 Outils disponibles :\n' +
              '• Crayon / Pinceau : Dessin libre\n' +
              '• Gomme : Effacer\n' +
              '• Texte : Ajouter du texte\n' +
              '• Sélectionner : Déplacer les formes existantes\n' +
              '• Cercle / Rectangle / Ligne : Formes géométriques\n\n' +
              '💡 Astuce : Maintenez enfoncé sur une forme avec l\'outil "Sélectionner" pour la déplacer !\n\n' +
              '🌙☀️ Utilisez le bouton lune/soleil en haut à gauche pour changer de thème.');
    }, 500);
});

// Mettre à jour l'affichage de la taille
function updateSizeDisplay() {
    if (sizeSlider) {
        sizeValue.textContent = sizeSlider.value;
    }
}

// Gestionnaire de mise à jour du curseur basé sur l'outil
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        // Annuler l'opération en cours avec Échap
        isDrawing = false;
        isMoving = false;
        selectedShape = null;
        redrawCanvas();
    }
});