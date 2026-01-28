class Particle {
    constructor(x, y, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.size = Math.random() * 0.6 + 0.3;
        this.color = `hsl(${Math.random() * 60 + 200}, 100%, 50%)`;
        this.targetX = x;
        this.targetY = y;
        this.targetZ = z;
        this.vx = 0;
        this.vy = 0;
        this.vz = 0;
        this.friction = 0.96;
        this.attraction = 0.03;
        this.swarmForce = 0.01;
    }

    update(targetX, targetY, targetZ = 0, nearbyParticles = []) {
        this.targetX = targetX;
        this.targetY = targetY;
        this.targetZ = targetZ;

        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dz = this.targetZ - this.z;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (distance > 0.5) {
            this.vx += dx * this.attraction;
            this.vy += dy * this.attraction;
            this.vz += dz * this.attraction;
        }

        // Swarming behavior - minimal to reduce jitter
        for (let particle of nearbyParticles) {
            const pdx = this.x - particle.x;
            const pdy = this.y - particle.y;
            const pdist = Math.sqrt(pdx * pdx + pdy * pdy);
            if (pdist < 30 && pdist > 0.1) {
                this.vx += (pdx / pdist) * this.swarmForce;
                this.vy += (pdy / pdist) * this.swarmForce;
            }
        }

        this.vx *= this.friction;
        this.vy *= this.friction;
        this.vz *= this.friction;

        // Limit velocity to create smooth motion
        const maxVelocity = 5;
        const velocityMagnitude = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (velocityMagnitude > maxVelocity) {
            this.vx = (this.vx / velocityMagnitude) * maxVelocity;
            this.vy = (this.vy / velocityMagnitude) * maxVelocity;
        }

        this.x += this.vx;
        this.y += this.vy;
        this.z += this.vz;
    }

    draw(ctx) {
        // Draw particle with glow effect
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size * 3);
        gradient.addColorStop(0, `rgba(100, 150, 255, 0.8)`);
        gradient.addColorStop(1, `rgba(100, 150, 255, 0)`);
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

class ParticleAnimation {
    constructor(canvasId, inputId, confirmBtnId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.input = document.getElementById(inputId);
        this.confirmBtn = document.getElementById(confirmBtnId);
        this.statusText = document.getElementById('statusText');
        
        this.resizeCanvas();
        this.particles = [];
        this.currentText = "";
        this.targetText = "";
        this.isTransforming = false;
        this.rotation = 0;
        this.sphereRadius = 60;
        this.showSphere = true;
        
        window.addEventListener('resize', () => this.resizeCanvas());
        this.confirmBtn.addEventListener('click', () => this.confirmText());
        this.input.addEventListener('input', () => this.updateStatus());
        
        // Create initial sphere
        this.createSphere();
        this.animate();
    }

    updateStatus() {
        const text = this.input.value.trim();
        if (text.length > 0) {
            this.statusText.textContent = text;
        } else {
            this.statusText.textContent = '';
        }
    }

    resizeCanvas() {
        this.canvas.width = this.canvas.offsetWidth;
        this.canvas.height = this.canvas.offsetHeight;
    }

    createSphere() {
        this.particles = [];
        const particleCount = 3000;
        
        for (let i = 0; i < particleCount; i++) {
            const phi = Math.acos(-1 + (2 * i) / particleCount);
            const theta = Math.sqrt(particleCount * Math.PI) * phi;
            
            const x = this.canvas.width / 2 + this.sphereRadius * Math.sin(phi) * Math.cos(theta);
            const y = this.canvas.height / 2 + this.sphereRadius * Math.sin(phi) * Math.sin(theta);
            const z = this.sphereRadius * Math.cos(phi);
            
            const particle = new Particle(x, y, z);
            particle.sphereX = x;
            particle.sphereY = y;
            particle.sphereZ = z;
            this.particles.push(particle);
        }
    }

    rotateSphere() {
        this.rotation += 0.01;
        
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            const centerX = this.canvas.width / 2;
            const centerY = this.canvas.height / 2;
            
            // Rotate around Y axis
            const cosR = Math.cos(this.rotation);
            const sinR = Math.sin(this.rotation);
            
            const x = p.sphereX - centerX;
            const z = p.sphereZ;
            
            const newX = x * cosR - z * sinR;
            const newZ = x * sinR + z * cosR;
            
            p.targetX = centerX + newX;
            p.targetY = p.sphereY;
            p.targetZ = newZ;
        }
    }

    getTextParticlePositions(text) {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = this.canvas.width;
        tempCanvas.height = this.canvas.height;
        const tempCtx = tempCanvas.getContext('2d');

        // Use larger font and thicker weight for better coverage
        const fontSize = 180;
        tempCtx.font = `bold ${fontSize}px Arial Black`;
        tempCtx.textAlign = 'center';
        tempCtx.textBaseline = 'middle';
        tempCtx.fillStyle = '#ffffff';
        
        // Calculate if text needs wrapping
        const lineHeight = fontSize * 1.2;
        const maxWidth = tempCanvas.width - 40;
        const lines = [];
        let currentLine = '';
        
        for (let i = 0; i < text.length; i++) {
            const testLine = currentLine + text[i];
            const metrics = tempCtx.measureText(testLine);
            
            if (metrics.width > maxWidth && currentLine !== '') {
                lines.push(currentLine);
                currentLine = text[i];
            } else {
                currentLine = testLine;
            }
        }
        
        if (currentLine !== '') {
            lines.push(currentLine);
        }
        
        // Draw text with wrapping - ensure text stays within canvas bounds
        const totalHeight = lines.length * lineHeight;
        let startY = tempCanvas.height / 2 - totalHeight / 2;
        
        // Ensure text doesn't go above the top of canvas
        const minY = fontSize / 2 + 20;
        const maxY = tempCanvas.height - fontSize / 2 - 20;
        
        if (startY < minY) {
            startY = minY;
        } else if (startY + totalHeight > maxY + 20) {
            startY = Math.max(minY, tempCanvas.height - totalHeight - 20);
        }
        
        for (let i = 0; i < lines.length; i++) {
            const y = startY + i * lineHeight;
            tempCtx.fillText(lines[i], tempCanvas.width / 2, y);
        }

        const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
        const data = imageData.data;
        const positions = [];

        // Sample every 2 pixels for better density
        for (let i = 0; i < data.length; i += 8) {
            if (data[i + 3] > 100) {
                const pixelIndex = i / 4;
                const x = pixelIndex % tempCanvas.width;
                const y = Math.floor(pixelIndex / tempCanvas.width);
                positions.push({ x, y });
            }
        }

        return positions;
    }

    transformToText() {
        if (this.currentText.length === 0) return;
        
        const textPositions = this.getTextParticlePositions(this.currentText);
        
        // Assign text positions to particles - use every particle for denser text
        for (let i = 0; i < this.particles.length; i++) {
            const posIndex = Math.floor((i / this.particles.length) * textPositions.length);
            if (posIndex < textPositions.length) {
                const pos = textPositions[posIndex];
                this.particles[i].targetX = pos.x;
                this.particles[i].targetY = pos.y;
                this.particles[i].targetZ = 0;
                // Reset velocity for smooth start from sphere
                this.particles[i].vx = 0;
                this.particles[i].vy = 0;
                this.particles[i].vz = 0;
            }
        }
        
        this.statusText.textContent = '';
    }

    confirmText() {
        const text = this.input.value.trim();
        
        if (text.length === 0) {
            // Return to sphere if empty text
            this.currentText = "";
            this.showSphere = true;
            this.isTransforming = true;
            this.statusText.textContent = '';
            
            for (let i = 0; i < this.particles.length; i++) {
                this.particles[i].targetX = this.particles[i].sphereX;
                this.particles[i].targetY = this.particles[i].sphereY;
                this.particles[i].targetZ = this.particles[i].sphereZ;
            }
            
            setTimeout(() => {
                this.isTransforming = false;
            }, 2000);
            return;
        }
        
        this.currentText = text;
        this.showSphere = false;
        this.isTransforming = true;
        this.transformToText();
        
        // Reset transformation after animation completes
        setTimeout(() => {
            this.isTransforming = false;
        }, 2500);
    }

    animate() {
        // Clear canvas
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Update rotation if not transforming and showing sphere
        if (!this.isTransforming && this.showSphere) {
            this.rotateSphere();
        }

        // Get nearby particles for each particle - optimize by sampling
        const nearbyMap = new Map();
        const samplingRate = this.particles.length > 2000 ? 2 : 1; // Skip some particles for faster calculation
        
        for (let i = 0; i < this.particles.length; i += samplingRate) {
            const nearby = [];
            for (let j = 0; j < this.particles.length; j += samplingRate) {
                if (i !== j) {
                    const dx = this.particles[i].x - this.particles[j].x;
                    const dy = this.particles[i].y - this.particles[j].y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 40) {
                        nearby.push(this.particles[j]);
                    }
                }
            }
            nearbyMap.set(i, nearby);
        }

        // Update and draw particles
        for (let i = 0; i < this.particles.length; i++) {
            const nearby = nearbyMap.get(i) || [];
            this.particles[i].update(
                this.particles[i].targetX,
                this.particles[i].targetY,
                this.particles[i].targetZ,
                nearby
            );
            this.particles[i].draw(this.ctx);
        }

        // Draw connections between nearby particles only during transformation
        if (false && this.isTransforming && this.particles.length > 0) {
            this.ctx.strokeStyle = 'rgba(100, 150, 255, 0.08)';
            this.ctx.lineWidth = 0.3;
            
            const checkLimit = Math.min(this.particles.length, 150);
            for (let i = 0; i < checkLimit; i++) {
                for (let j = i + 1; j < checkLimit; j++) {
                    const dx = this.particles[i].x - this.particles[j].x;
                    const dy = this.particles[i].y - this.particles[j].y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    
                    if (distance < 60) {
                        this.ctx.beginPath();
                        this.ctx.moveTo(this.particles[i].x, this.particles[i].y);
                        this.ctx.lineTo(this.particles[j].x, this.particles[j].y);
                        this.ctx.stroke();
                    }
                }
            }
        }

        requestAnimationFrame(() => this.animate());
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new ParticleAnimation('canvas', 'textInput', 'confirmBtn');
});
