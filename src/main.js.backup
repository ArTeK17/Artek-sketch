// PaintApp - Application de Dessin et de Notes
// Version améliorée avec déplacement fluide des formes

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

// Éléments du DOM
const colorPicker = document.getElementById('colorPicker');
const sizeSlider = document.getElementById('sizeSlider');
const sizeValue = document.getElementById('sizeValue');
const clearBtn = document.getElementById('clearBtn');
const saveBtn = document.getElementById('saveBtn');

// Initialisation
function initCanvas() {
    canvas = document.getElementById('paintCanvas');
    ctx = canvas.getContext('2d');

    // Définir la taille du canvas selon le conteneur
    resizeCanvas();

    // Couleur de fond blanche
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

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
}

// Redimensionner le canvas
function resizeCanvas() {
    const container = document.querySelector('.container');
    canvas.width = Math.min(container.clientWidth - 40, 1200);
    canvas.height = Math.min(container.clientHeight - 200, 600);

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
    }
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
                selectedShape.start.x += dx;
                selectedShape.start.y += dy;
                selectedShape.end.x += dx;
                selectedShape.end.y += dy;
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

    // Dessin normal
    ctx.lineWidth = currentSize * 2;
    ctx.strokeStyle = currentColor;

    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(currentX, currentY);
    ctx.stroke();

    [lastX, lastY] = [currentX, currentY];

    // Ajouter un point pour les outils de tracé libre
    if ((currentTool === 'pencil' || currentTool === 'brush') &&
        shapes.length > 0 &&
        shapes[shapes.length - 1].type === currentTool) {
        shapes[shapes.length - 1].points.push({ x: currentX, y: currentY });
    }
}

// Arrêter le dessin
function stopDrawing() {
    if (!isDrawing) return;
    isDrawing = false;

    // Finaliser les formes qui nécessitent un point final
    if (['circle', 'rectangle', 'line'].includes(currentTool) && shapes.length > 0) {
        const lastShape = shapes[shapes.length - 1];
        if (lastShape && lastShape.type === currentTool) {
            lastShape.end = { x: lastX, y: lastY };
        }
    }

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

// Obtenir la position de la souris relatives au canvas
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
                const radius = Math.sqrt(
                    Math.pow(shape.end.x - shape.start.x, 2) +
                    Math.pow(shape.end.y - shape.start.y, 2)
                );
                const distanceToCenter = Math.sqrt(
                    Math.pow(pos.x - shape.start.x, 2) +
                    Math.pow(pos.y - shape.start.y, 2)
                );
                hit = Math.abs(distanceToCenter - radius) < (shape.size * 2 + 5);
                break;

            case 'rectangle':
                const rectX = Math.min(shape.start.x, shape.end.x);
                const rectY = Math.min(shape.start.y, shape.end.y);
                const width = Math.abs(shape.end.x - shape.start.x);
                const height = Math.abs(shape.end.y - shape.start.y);

                hit = (pos.x >= rectX - 5 && pos.x <= rectX + width + 5 &&
                       pos.y >= rectY - 5 && pos.y <= rectY + height + 5);
                break;

            case 'line':
                // Distance point-segment
                const A = {x: shape.start.x, y: shape.start.y};
                const B = {x: shape.end.x, y: shape.end.y};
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
        ctx.fillStyle = '#ffffff';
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
    ctx.fillStyle = '#ffffff';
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
                const radius = Math.sqrt(
                    Math.pow(shape.end.x - shape.start.x, 2) +
                    Math.pow(shape.end.y - shape.start.y, 2)
                );
                ctx.beginPath();
                ctx.arc(shape.start.x, shape.start.y, radius, 0, Math.PI * 2);
                ctx.strokeStyle = shape.color;
                ctx.lineWidth = shape.size * 2;
                ctx.stroke();
                break;

            case 'rectangle':
                const width = shape.end.x - shape.start.x;
                const height = shape.end.y - shape.start.y;
                ctx.strokeStyle = shape.color;
                ctx.lineWidth = shape.size * 2;
                ctx.strokeRect(shape.start.x, shape.start.y, width, height);
                break;

            case 'line':
                ctx.beginPath();
                ctx.moveTo(shape.start.x, shape.start.y);
                ctx.lineTo(shape.end.x, shape.end.y);
                ctx.strokeStyle = shape.color;
                ctx.lineWidth = shape.size * 2;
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
                const radius = Math.sqrt(
                    Math.pow(selectedShape.end.x - selectedShape.start.x, 2) +
                    Math.pow(selectedShape.end.y - selectedShape.start.y, 2)
                );
                ctx.beginPath();
                ctx.arc(selectedShape.start.x, selectedShape.start.y, radius, 0, Math.PI * 2);
                ctx.stroke();
                break;

            case 'rectangle':
                const width = selectedShape.end.x - selectedShape.start.x;
                const height = selectedShape.end.y - selectedShape.start.y;
                ctx.strokeRect(
                    selectedShape.start.x,
                    selectedShape.start.y,
                    width,
                    height
                );
                break;

            case 'line':
                ctx.beginPath();
                ctx.moveTo(selectedShape.start.x, selectedShape.start.y);
                ctx.lineTo(selectedShape.end.x, selectedShape.end.y);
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
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    resizeCanvas();
    ctx.putImageData(imageData, 0, 0);
});

// Initialiser quand le DOM est chargé
document.addEventListener('DOMContentLoaded', () => {
    initCanvas();
    updateSizeDisplay();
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
              '💡 Astuce : Maintenez enfoncé sur une forme avec l\'outil "Sélectionner" pour la déplacer !');
    }, 500);
});

// Mettre à jour l'affichage de la taille
function updateSizeDisplay() {
    sizeValue.textContent = sizeSlider.value;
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