class EarthSimulation {
    constructor() {
        this.container = document.getElementById('simulation-container');
        this.wrapper = document.getElementById('canvas-wrapper');

        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.earthMap = null;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2(0, 0); // Always center of screen

        this.keys = {
            w: false, a: false, s: false, d: false,
            q: false, e: false, ' ': false
        };

        this.moveSpeed = 10;
        this.zoomSpeed = 10;
        
        // Scale constants
        // Map size: 2000x1000 units
        // 1/7 of Poland area ratio to Earth area: 0.0000875
        // Cell Area = 2,000,000 * 0.0000875 = 175
        // Heptagon Circumradius for Area 175 is ~8 units
        this.cellSize = 8; 
        this.fieldRadius = 5 * this.cellSize;

        this.init();
    }

    init() {
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x00050a);
        
        // Camera setup
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 5000);
        this.camera.position.set(0, 0, 1000); // Start zoomed out

        // Renderer setup
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.wrapper.appendChild(this.renderer.domElement);

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
        this.scene.add(ambientLight);

        // Flat Earth Map with Texture
        const textureLoader = new THREE.TextureLoader();
        const earthTexture = textureLoader.load('earth_texture.png', 
            () => console.log('Earth texture loaded successfully'),
            undefined,
            (err) => {
                console.error('Error loading earth texture. This is likely due to browser security restrictions when opening files locally (CORS). Try running with a local server (e.g., npx serve .)', err);
            }
        );
        
        // Improve texture compatibility and quality
        earthTexture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        earthTexture.minFilter = THREE.LinearFilter; // Better compatibility
        
        const mapWidth = 5000;
        const mapHeight = 2500; // 2:1 ratio for equirectangular map
        const geometry = new THREE.PlaneGeometry(mapWidth, mapHeight);
        
        // Use MeshBasicMaterial to ensure visibility without complex lighting
        const material = new THREE.MeshBasicMaterial({
            map: earthTexture,
            color: 0xffffff, // Pure white to show original texture colors
            transparent: false,
            side: THREE.DoubleSide
        });
        
        this.earthMap = new THREE.Mesh(geometry, material);
        this.earthMap.position.z = 2; // Raised above other layers
        this.scene.add(this.earthMap);

        // Digital Base Layer (The "Green Base")
        const baseGeom = new THREE.PlaneGeometry(mapWidth, mapHeight);
        const baseMat = new THREE.MeshBasicMaterial({
            color: 0x003322,
            side: THREE.DoubleSide
        });
        const digitalBase = new THREE.Mesh(baseGeom, baseMat);
        digitalBase.position.z = 1; // Below the map but above the background
        this.scene.add(digitalBase);

        // Map Border Glow
        const borderGeom = new THREE.PlaneGeometry(mapWidth + 40, mapHeight + 40);
        const borderMat = new THREE.MeshBasicMaterial({
            color: 0x00ffcc,
            transparent: true,
            opacity: 0.1,
            side: THREE.DoubleSide
        });
        const mapBorder = new THREE.Mesh(borderGeom, borderMat);
        mapBorder.position.z = -1;
        this.scene.add(mapBorder);

        // Rectangular Grid (matching 2:1 ratio) - Tech/Tactical Style
        const gridMaterial = new THREE.LineBasicMaterial({ 
            color: 0x00ffcc, 
            transparent: true, 
            opacity: 0.2 
        });
        const step = 100;
        const halfWidth = 2500;
        const halfHeight = 1250;
        const points = [];

        // Vertical lines
        for (let x = -halfWidth; x <= halfWidth; x += step) {
            points.push(new THREE.Vector3(x, -halfHeight, 0));
            points.push(new THREE.Vector3(x, halfHeight, 0));
        }

        // Horizontal lines
        for (let y = -halfHeight; y <= halfHeight; y += step) {
            points.push(new THREE.Vector3(-halfWidth, y, 0));
            points.push(new THREE.Vector3(halfWidth, y, 0));
        }

        const gridGeom = new THREE.BufferGeometry().setFromPoints(points);
        const grid = new THREE.LineSegments(gridGeom, gridMaterial);
        grid.position.z = 2.1; // Slightly above map (which is at z=2)
        this.scene.add(grid);

        // Stars Background (more depth and volume)
        this.addStars();

        // Events
        window.addEventListener('resize', () => this.onResize());
        window.addEventListener('keydown', (e) => this.handleKey(e, true));
        window.addEventListener('keyup', (e) => this.handleKey(e, false));

        this.animate();
    }

    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    handleKey(e, isDown) {
        const key = e.key.toLowerCase();
        if (this.keys.hasOwnProperty(key)) {
            this.keys[key] = isDown;
            
            // Interaction on Space press
            if (key === ' ' && isDown) {
                this.placeBeacon();
            }
        }
    }

    placeBeacon() {
        // Raycast from camera center to the map
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObject(this.earthMap);

        if (intersects.length > 0) {
            const point = intersects[0].point;
            
            // 1. Grey point marker
            const markerGeometry = new THREE.CircleGeometry(4, 32);
            const markerMaterial = new THREE.MeshBasicMaterial({ color: 0x888888 });
            const marker = new THREE.Mesh(markerGeometry, markerMaterial);
            marker.position.copy(point);
            marker.position.z += 1; // Slightly above map
            this.scene.add(marker);

            // 2. Green transparent zone
            const zoneGeometry = new THREE.CircleGeometry(this.fieldRadius, 64);
            const zoneMaterial = new THREE.MeshBasicMaterial({ 
                color: 0x00ff00, 
                transparent: true, 
                opacity: 0.2,
                side: THREE.DoubleSide
            });
            const zone = new THREE.Mesh(zoneGeometry, zoneMaterial);
            zone.position.copy(point);
            zone.position.z += 0.5; // Below marker, above map
            this.scene.add(zone);

            // Optional: Border for the zone
            const borderGeometry = new THREE.RingGeometry(this.fieldRadius - 1, this.fieldRadius, 64);
            const borderMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0.5 });
            const border = new THREE.Mesh(borderGeometry, borderMaterial);
            border.position.copy(point);
            border.position.z += 0.6;
            this.scene.add(border);
            
            console.log(`Beacon placed at: x=${point.x.toFixed(2)}, y=${point.y.toFixed(2)}`);
        }
    }

    addStars() {
        const starGeometry = new THREE.BufferGeometry();
        const starMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 2, transparent: true, opacity: 0.8 });

        const starVertices = [];
        for (let i = 0; i < 8000; i++) {
            const x = (Math.random() - 0.5) * 10000;
            const y = (Math.random() - 0.5) * 10000;
            const z = (Math.random() - 1.0) * 5000; 
            starVertices.push(x, y, z);
        }

        starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
        const stars = new THREE.Points(starGeometry, starMaterial);
        this.scene.add(stars);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // WASD Movement (Camera translation)
        const speedMultiplier = this.camera.position.z * 0.02; 
        
        if (this.keys.w) this.camera.position.y += speedMultiplier;
        if (this.keys.s) this.camera.position.y -= speedMultiplier;
        if (this.keys.a) this.camera.position.x -= speedMultiplier;
        if (this.keys.d) this.camera.position.x += speedMultiplier;

        // QE Zoom
        if (this.keys.q) this.camera.position.z -= speedMultiplier * 2;
        if (this.keys.e) this.camera.position.z += speedMultiplier * 2;

        // Clamp camera position to keep map in view
        this.camera.position.z = Math.max(100, Math.min(this.camera.position.z, 4000));
        this.camera.position.x = Math.max(-2500, Math.min(this.camera.position.x, 2500));
        this.camera.position.y = Math.max(-1250, Math.min(this.camera.position.y, 1250));

        this.renderer.render(this.scene, this.camera);
    }

    start() {
        this.container.classList.remove('hidden');
        // Reset camera
        this.camera.position.set(0, 0, 1000);
        this.camera.lookAt(0, 0, 0);
        
        // Focus for keyboard events
        setTimeout(() => {
            this.wrapper.focus();
        }, 100);
    }
}

// Initialize
window.earthSim = new EarthSimulation();
