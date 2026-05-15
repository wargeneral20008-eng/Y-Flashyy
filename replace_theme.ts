import fs from 'fs';
import path from 'path';

function walkDir(dir: string, callback: (filepath: string) => void) {
  fs.readdirSync(dir).forEach(f => {
    const dirPath = path.join(dir, f);
    const isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(dirPath);
  });
}

function replaceInFiles() {
  walkDir('./src', (filepath) => {
    if (!filepath.endsWith('.tsx')) return;
    
    let content = fs.readFileSync(filepath, 'utf8');
    
    // Backgrounds
    content = content.replace(/bg-theme-base/g, 'bg-surface-base');
    content = content.replace(/bg-theme-card/g, 'bg-surface-card');
    content = content.replace(/bg-theme-surface/g, 'bg-surface-muted');
    
    // Text
    content = content.replace(/text-theme-main/g, 'text-content-main');
    content = content.replace(/text-theme-muted/g, 'text-content-muted');
    content = content.replace(/text-theme-subtle/g, 'text-content-subtle');
    
    // Borders
    content = content.replace(/border-theme-subtle/g, 'border-outline-subtle');
    content = content.replace(/border-theme-strong/g, 'border-outline-strong');
    
    // Overlays
    content = content.replace(/bg-theme-overlay-strong/g, 'bg-overlay-strong');
    content = content.replace(/bg-theme-overlay-heavy/g, 'bg-overlay-heavy');
    content = content.replace(/bg-theme-overlay/g, 'bg-overlay-base');
    content = content.replace(/bg-theme-main/g, 'bg-content-main');
    
    fs.writeFileSync(filepath, content, 'utf8');
  });
}

replaceInFiles();
