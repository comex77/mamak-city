import { DISH_MAP, FLOOR_THEME_MAP, FURNITURE_MAP, INGREDIENTS } from './data';
import { getEntranceTile, isStove, isTable } from './pathfinding';
import { canPlaceFurnitureAt } from './simulation';
import type {
  BuildModeState,
  GameState,
  PlacedFurniture,
  SelectedEntity,
} from './types';

export const TILE_W = 78;
export const TILE_H = 39;

export interface CameraState {
  x: number; // screen offset from center
  y: number;
  zoom: number;
}

export function tileToIso(tx: number, ty: number): { sx: number; sy: number } {
  return {
    sx: (tx - ty) * (TILE_W / 2),
    sy: (tx + ty) * (TILE_H / 2),
  };
}

export function screenToTile(
  clientX: number,
  clientY: number,
  width: number,
  height: number,
  camera: CameraState,
  gridSize: number
): { tx: number; ty: number } {
  const originX = width / 2 + camera.x;
  const originY = height / 2 - (gridSize * TILE_H * camera.zoom) / 2 + 56 * camera.zoom + camera.y;
  const lx = (clientX - originX) / camera.zoom;
  const ly = (clientY - originY) / camera.zoom;
  const tx = Math.floor((lx / (TILE_W / 2) + ly / (TILE_H / 2)) / 2);
  const ty = Math.floor((ly / (TILE_H / 2) - lx / (TILE_W / 2)) / 2);
  return { tx, ty };
}

export function worldToScreen(
  tx: number,
  ty: number,
  width: number,
  height: number,
  camera: CameraState,
  gridSize: number
): { sx: number; sy: number } {
  const originX = width / 2 + camera.x;
  const originY = height / 2 - (gridSize * TILE_H * camera.zoom) / 2 + 56 * camera.zoom + camera.y;
  const iso = tileToIso(tx, ty);
  return {
    sx: originX + iso.sx * camera.zoom,
    sy: originY + iso.sy * camera.zoom,
  };
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  fill: string,
  stroke?: string
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + w / 2, cy + h / 2);
  ctx.lineTo(cx, cy + h);
  ctx.lineTo(cx - w / 2, cy + h / 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  depth: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  stroke = 'rgba(42,27,18,0.28)'
) {
  const topY = cy - depth;
  // Left face
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, topY + h / 2);
  ctx.lineTo(cx, topY + h);
  ctx.lineTo(cx, cy + h);
  ctx.lineTo(cx - w / 2, cy + h / 2);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Right face
  ctx.beginPath();
  ctx.moveTo(cx + w / 2, topY + h / 2);
  ctx.lineTo(cx, topY + h);
  ctx.lineTo(cx, cy + h);
  ctx.lineTo(cx + w / 2, cy + h / 2);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();
  ctx.stroke();

  // Top face
  drawDiamond(ctx, cx, topY, w, h, topColor, stroke);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBackWalls(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  wallTop: string,
  wallBottom: string,
  shopName: string,
  nowSec: number,
  feverActive: boolean
) {
  const wallH = 92;
  const topCorner = tileToIso(0, 0);
  const leftCorner = tileToIso(0, gridSize);
  const rightCorner = tileToIso(gridSize, 0);

  // Left back wall (along tx = 0)
  ctx.beginPath();
  ctx.moveTo(topCorner.sx, topCorner.sy);
  ctx.lineTo(leftCorner.sx, leftCorner.sy);
  ctx.lineTo(leftCorner.sx, leftCorner.sy - wallH);
  ctx.lineTo(topCorner.sx, topCorner.sy - wallH);
  ctx.closePath();
  ctx.fillStyle = wallTop;
  ctx.fill();
  ctx.strokeStyle = '#533A2A';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Left wall kopitiam lower tile band
  const bandH = 38;
  ctx.beginPath();
  ctx.moveTo(topCorner.sx, topCorner.sy);
  ctx.lineTo(leftCorner.sx, leftCorner.sy);
  ctx.lineTo(leftCorner.sx, leftCorner.sy - bandH);
  ctx.lineTo(topCorner.sx, topCorner.sy - bandH);
  ctx.closePath();
  ctx.fillStyle = wallBottom;
  ctx.fill();

  // Right back wall (along ty = 0)
  ctx.beginPath();
  ctx.moveTo(topCorner.sx, topCorner.sy);
  ctx.lineTo(rightCorner.sx, rightCorner.sy);
  ctx.lineTo(rightCorner.sx, rightCorner.sy - wallH);
  ctx.lineTo(topCorner.sx, topCorner.sy - wallH);
  ctx.closePath();
  ctx.fillStyle = '#F2E5C9';
  ctx.fill();
  ctx.strokeStyle = '#533A2A';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Right wall lower tile band
  ctx.beginPath();
  ctx.moveTo(topCorner.sx, topCorner.sy);
  ctx.lineTo(rightCorner.sx, rightCorner.sy);
  ctx.lineTo(rightCorner.sx, rightCorner.sy - bandH);
  ctx.lineTo(topCorner.sx, topCorner.sy - bandH);
  ctx.closePath();
  ctx.fillStyle = wallBottom;
  ctx.globalAlpha = 0.88;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Wainscoting wooden trim lines
  ctx.strokeStyle = '#6E4730';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(leftCorner.sx, leftCorner.sy - bandH);
  ctx.lineTo(topCorner.sx, topCorner.sy - bandH);
  ctx.lineTo(rightCorner.sx, rightCorner.sy - bandH);
  ctx.stroke();

  // Heritage wall tiles grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  for (let i = 1; i < gridSize; i++) {
    const pL = tileToIso(0, i);
    ctx.beginPath();
    ctx.moveTo(pL.sx, pL.sy);
    ctx.lineTo(pL.sx, pL.sy - bandH);
    ctx.stroke();

    const pR = tileToIso(i, 0);
    ctx.beginPath();
    ctx.moveTo(pR.sx, pR.sy);
    ctx.lineTo(pR.sx, pR.sy - bandH);
    ctx.stroke();
  }

  // Iconic Mamak Signboard on Right Back Wall (skewed isometric!)
  ctx.save();
  const signAnchor = tileToIso(gridSize * 0.48, 0);
  ctx.translate(signAnchor.sx, signAnchor.sy - 64);
  ctx.transform(1, 0.5, 0, 1, 0, 0);
  // Board frame
  const bw = Math.min(200, gridSize * 21);
  const bh = 36;
  ctx.fillStyle = feverActive ? '#B91C1C' : '#9B2226';
  drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, 6);
  ctx.fill();
  ctx.strokeStyle = '#F6C453';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#FFE89E';
  ctx.font = '700 13px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(shopName.toUpperCase(), 0, -4);
  ctx.fillStyle = '#FFFDF5';
  ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('★ KOPITIAM & MAMAK 24 JAM ★', 0, 10);
  ctx.restore();

  // Vintage Menu Board on Left Back Wall
  ctx.save();
  const menuAnchor = tileToIso(0, gridSize * 0.45);
  ctx.translate(menuAnchor.sx, menuAnchor.sy - 62);
  ctx.transform(1, -0.5, 0, 1, 0, 0);
  ctx.fillStyle = '#1E4638';
  drawRoundedRect(ctx, -56, -22, 112, 42, 5);
  ctx.fill();
  ctx.strokeStyle = '#A67244';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#F9E4A0';
  ctx.font = '700 9px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MENU HARI INI', 0, -9);
  ctx.fillStyle = '#E6F5EC';
  ctx.font = '600 7.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Roti Canai · Nasi Lemak', 0, 4);
  ctx.fillText('Teh Tarik Kaw · Cendol', 0, 14);
  ctx.restore();

  // Decorative hanging kopitiam red/gold tanglung lanterns flanking the signboard
  const lanternIndices = [0.6, gridSize - 0.8];
  for (const i of lanternIndices) {
    const p = tileToIso(i, 0);
    const sway = Math.sin(nowSec * 2 + i) * 2.5;
    ctx.strokeStyle = '#5B3A29';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(p.sx, p.sy - wallH + 4);
    ctx.lineTo(p.sx + sway, p.sy - wallH + 22);
    ctx.stroke();

    ctx.fillStyle = '#E63946';
    ctx.beginPath();
    ctx.ellipse(p.sx + sway, p.sy - wallH + 27, 7, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(p.sx + sway - 3, p.sy - wallH + 20, 6, 2.5);
    ctx.fillRect(p.sx + sway - 3, p.sy - wallH + 32, 6, 2.5);
  }
}

function drawKakiLima(ctx: CanvasRenderingContext2D, gridSize: number) {
  // Five-foot way sidewalk outside front-left (ty = gridSize) and front-right (tx = gridSize)
  const sidewalkColorA = '#CFC3B0';
  const sidewalkColorB = '#C4B6A1';
  for (let tx = 0; tx < gridSize; tx++) {
    const p = tileToIso(tx, gridSize);
    drawDiamond(ctx, p.sx, p.sy, TILE_W, TILE_H, tx % 2 === 0 ? sidewalkColorA : sidewalkColorB, 'rgba(65,48,35,0.16)');
  }
  // Entrance welcome mat
  const ent = getEntranceTile(gridSize);
  const entP = tileToIso(ent.tx, ent.ty);
  drawDiamond(ctx, entP.sx, entP.sy + 4, TILE_W * 0.72, TILE_H * 0.72, '#B5382A', '#F6C453');
  ctx.fillStyle = '#FFF3D1';
  ctx.font = '700 8px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MASUK', entP.sx, entP.sy + TILE_H / 2 + 3);
}

function drawPlatedDish(ctx: CanvasRenderingContext2D, cx: number, cy: number, dishId: string) {
  const dish = DISH_MAP[dishId];
  if (!dish) return;
  // Plate
  ctx.fillStyle = dish.plateColor;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 11, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,25,15,0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Food mound
  ctx.fillStyle = dish.accentColor;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, 7.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Garnish dot
  ctx.fillStyle = '#FFF9E8';
  ctx.beginPath();
  ctx.arc(cx + 2, cy - 3.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawFurnitureItem(
  ctx: CanvasRenderingContext2D,
  item: PlacedFurniture,
  nowSec: number,
  isSelected: boolean,
  isBolaEvent: boolean,
  alpha = 1
) {
  const { sx, sy } = tileToIso(item.tx, item.ty);
  ctx.save();
  ctx.globalAlpha = alpha;

  if (isSelected) {
    drawDiamond(ctx, sx, sy, TILE_W, TILE_H, 'rgba(255, 214, 102, 0.35)', '#F4A261');
  }

  const cy = sy + TILE_H / 2;

  switch (item.defId) {
    case 'wok_stove': {
      drawIsoBox(ctx, sx, sy + 4, 58, 29, 26, '#D8DEE6', '#9FAAB7', '#7F8B99');
      // Black wok pan on top
      const cooking = Boolean(item.cookingOrderId);
      ctx.fillStyle = '#2B2D31';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 22, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#555A64';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Inner wok food / flame
      if (cooking) {
        const flicker = Math.sin(nowSec * 18) * 2;
        ctx.fillStyle = '#FF6B2B';
        ctx.beginPath();
        ctx.ellipse(sx, cy - 18, 12 + flicker * 0.5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFD166';
        ctx.beginPath();
        ctx.ellipse(sx, cy - 21, 8, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#3D4148';
        ctx.beginPath();
        ctx.ellipse(sx, cy - 22, 11, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (item.readyDishId) {
        drawPlatedDish(ctx, sx, cy - 26, item.readyDishId);
      }
      break;
    }

    case 'roti_griddle': {
      drawIsoBox(ctx, sx, sy + 4, 62, 31, 25, '#E4E7EB', '#B85D3B', '#8E3E22');
      // Flat tawa circular hotplate
      ctx.fillStyle = '#3B3D42';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 21, 19, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Golden roti canai on griddle
      const rotFlip = item.cookingOrderId ? Math.sin(nowSec * 12) * 3 : 0;
      ctx.fillStyle = '#E8B059';
      ctx.beginPath();
      ctx.ellipse(sx - 3, cy - 22 - Math.abs(rotFlip), 9, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D4923B';
      ctx.beginPath();
      ctx.ellipse(sx + 6, cy - 20, 6, 3.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      if (item.readyDishId) {
        drawPlatedDish(ctx, sx, cy - 27, item.readyDishId);
      }
      break;
    }

    case 'teh_station': {
      drawIsoBox(ctx, sx, sy + 4, 62, 31, 28, '#F6ECD9', '#2E7D6F', '#1F5C52');
      // Brass twin Teh Tarik urns
      for (const offset of [-10, 9]) {
        ctx.fillStyle = '#D49A3A';
        ctx.fillRect(sx + offset - 6, cy - 42, 12, 18);
        ctx.fillStyle = '#F5C96B';
        ctx.beginPath();
        ctx.ellipse(sx + offset, cy - 42, 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#B87D24';
        ctx.beginPath();
        ctx.ellipse(sx + offset, cy - 24, 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (item.readyDishId) {
        drawPlatedDish(ctx, sx, cy - 28, item.readyDishId);
      }
      break;
    }

    case 'plastic_table': {
      // Legs
      ctx.strokeStyle = '#255D96';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx - 18, cy + 4);
      ctx.lineTo(sx - 18, cy - 12);
      ctx.moveTo(sx + 18, cy + 4);
      ctx.lineTo(sx + 18, cy - 12);
      ctx.moveTo(sx, cy + 12);
      ctx.lineTo(sx, cy - 6);
      ctx.stroke();
      // Classic Mamak blue/sky plastic tabletop
      drawIsoBox(ctx, sx, sy - 6, 52, 26, 5, '#4A90D9', '#3474B8', '#285D96');
      // Little chili & tissue holder
      ctx.fillStyle = '#D93829';
      ctx.fillRect(sx - 11, cy - 22, 4, 7);
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(sx + 7, cy - 20, 6, 5);
      if (item.servedDishId) {
        drawPlatedDish(ctx, sx, cy - 19, item.servedDishId);
      } else if (item.dirty) {
        // Dirty stacked plates
        ctx.fillStyle = '#C9BDA8';
        ctx.beginPath();
        ctx.ellipse(sx, cy - 18, 9, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8B6F4E';
        ctx.beginPath();
        ctx.ellipse(sx + 2, cy - 20, 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'marble_table': {
      // Ornate dark kopitiam wood pedestal
      ctx.fillStyle = '#4B2E1E';
      ctx.beginPath();
      ctx.ellipse(sx, cy + 5, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(sx - 3.5, cy - 15, 7, 20);
      // Round cream marble top
      ctx.fillStyle = '#D6CEBF';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 13, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FAF6EE';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 16, 24, 12.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#C7BAA4';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (item.servedDishId) {
        drawPlatedDish(ctx, sx, cy - 18, item.servedDishId);
      } else if (item.dirty) {
        ctx.fillStyle = '#C5B89E';
        ctx.beginPath();
        ctx.ellipse(sx, cy - 18, 9, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7A5F40';
        ctx.beginPath();
        ctx.ellipse(sx - 2, cy - 20, 5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'plastic_chair': {
      // Classic red Malaysian plastic stool/chair
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx - 9, cy + 4);
      ctx.lineTo(sx - 8, cy - 7);
      ctx.moveTo(sx + 9, cy + 4);
      ctx.lineTo(sx + 8, cy - 7);
      ctx.stroke();
      drawIsoBox(ctx, sx, sy + 2, 24, 12, 4, '#E03E36', '#B92822', '#991B1B');
      // Backrest
      const backX = item.rot % 2 === 0 ? sx - 8 : sx + 8;
      ctx.fillStyle = '#D6322B';
      drawRoundedRect(ctx, backX - 4, cy - 23, 8, 15, 3);
      ctx.fill();
      break;
    }

    case 'kopitiam_chair': {
      ctx.strokeStyle = '#4A2C1A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx - 8, cy + 5);
      ctx.lineTo(sx - 7, cy - 8);
      ctx.moveTo(sx + 8, cy + 5);
      ctx.lineTo(sx + 7, cy - 8);
      ctx.stroke();
      // Round wooden seat
      ctx.fillStyle = '#8B5A3C';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 8, 12, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bentwood curved backrest
      ctx.strokeStyle = '#5C3720';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, cy - 16, 10, Math.PI, 0);
      ctx.stroke();
      break;
    }

    case 'toilet': {
      drawIsoBox(ctx, sx, sy + 4, 58, 29, 52, '#E8F3EE', '#7FB3A5', '#5B9385');
      // Door on right face
      ctx.fillStyle = '#F7EFE2';
      ctx.beginPath();
      ctx.moveTo(sx + 5, cy - 3);
      ctx.lineTo(sx + 22, cy - 11);
      ctx.lineTo(sx + 22, cy - 42);
      ctx.lineTo(sx + 5, cy - 34);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#533A2A';
      ctx.lineWidth = 1;
      ctx.stroke();
      // TANDAS badge
      ctx.fillStyle = '#1E4638';
      drawRoundedRect(ctx, sx - 20, cy - 58, 40, 13, 4);
      ctx.fill();
      ctx.fillStyle = '#FFF4D6';
      ctx.font = '700 7.5px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🚻 TANDAS', sx, cy - 49);
      // Stink waves if dirty
      if ((item.dirtLevel ?? 0) >= 25) {
        const wave = Math.sin(nowSec * 5) * 3;
        ctx.strokeStyle = '#82B366';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - 8, cy - 62);
        ctx.quadraticCurveTo(sx - 12 + wave, cy - 70, sx - 6, cy - 76);
        ctx.moveTo(sx + 6, cy - 62);
        ctx.quadraticCurveTo(sx + 10 - wave, cy - 70, sx + 4, cy - 76);
        ctx.stroke();
      }
      break;
    }

    case 'staff_bench': {
      drawIsoBox(ctx, sx, sy + 4, 48, 24, 12, '#C88D55', '#8C5830', '#6E4221');
      // Cozy pandan cushion on top
      drawDiamond(ctx, sx, sy - 7, 42, 20, '#5A9E7D', 'rgba(30,50,35,0.25)');
      break;
    }

    case 'stand_fan': {
      // Base
      ctx.fillStyle = '#2B7A78';
      ctx.beginPath();
      ctx.ellipse(sx, cy + 4, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pole
      ctx.strokeStyle = '#DEF2F1';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(sx, cy + 2);
      ctx.lineTo(sx, cy - 30);
      ctx.stroke();
      // Cage
      ctx.fillStyle = 'rgba(222,242,241,0.5)';
      ctx.strokeStyle = '#2B7A78';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, cy - 32, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Spinning blades
      ctx.save();
      ctx.translate(sx, cy - 32);
      ctx.rotate(nowSec * 11);
      ctx.fillStyle = '#3AAFA9';
      for (let b = 0; b < 3; b++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.ellipse(6, 0, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'bougainvillea': {
      // Terracotta pot
      ctx.fillStyle = '#B85A3A';
      ctx.beginPath();
      ctx.moveTo(sx - 11, cy - 8);
      ctx.lineTo(sx + 11, cy - 8);
      ctx.lineTo(sx + 8, cy + 6);
      ctx.lineTo(sx - 8, cy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#D4724E';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 8, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Green foliage
      ctx.fillStyle = '#2D7A4D';
      ctx.beginPath();
      ctx.arc(sx - 6, cy - 22, 11, 0, Math.PI * 2);
      ctx.arc(sx + 7, cy - 24, 10, 0, Math.PI * 2);
      ctx.arc(sx, cy - 30, 12, 0, Math.PI * 2);
      ctx.fill();
      // Bright magenta Malaysian bougainvillea flowers
      ctx.fillStyle = '#E83F87';
      const blooms = [
        [-8, -28],
        [6, -32],
        [0, -21],
        [10, -22],
        [-3, -36],
      ];
      for (const [bx, by] of blooms) {
        ctx.beginPath();
        ctx.arc(sx + bx, cy + by, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'bola_tv': {
      // Stand cabinet
      drawIsoBox(ctx, sx, sy + 4, 50, 25, 16, '#4A4E57', '#2F3238', '#222429');
      // Giant TV screen frame
      ctx.fillStyle = '#1B1E24';
      drawRoundedRect(ctx, sx - 25, cy - 52, 50, 32, 4);
      ctx.fill();
      ctx.strokeStyle = isBolaEvent ? '#FFE066' : '#525866';
      ctx.lineWidth = isBolaEvent ? 2.5 : 1.5;
      ctx.stroke();
      // Live green football pitch!
      ctx.fillStyle = '#2CA048';
      ctx.fillRect(sx - 21, cy - 48, 42, 24);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, cy - 48);
      ctx.lineTo(sx, cy - 24);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, cy - 36, 5, 0, Math.PI * 2);
      ctx.stroke();
      // Tiny animated football & players
      const ballX = sx + Math.sin(nowSec * 3.5) * 14;
      const ballY = cy - 36 + Math.cos(nowSec * 4.2) * 7;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ballX, ballY, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E63946';
      ctx.beginPath();
      ctx.arc(ballX - 6, ballY + 2, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(ballX + 5, ballY - 2, 2.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'neon_sign': {
      // Standing signboard pole + glowing retro Mamak 24 JAM sign
      ctx.fillStyle = '#3B3D42';
      ctx.fillRect(sx - 2.5, cy - 32, 5, 34);
      const glow = 0.85 + Math.sin(nowSec * 4) * 0.15;
      ctx.save();
      ctx.shadowColor = '#FF9F1C';
      ctx.shadowBlur = 12 * glow;
      ctx.fillStyle = '#B91C1C';
      drawRoundedRect(ctx, sx - 22, cy - 52, 44, 24, 6);
      ctx.fill();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFF4C2';
      ctx.font = '700 10px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('24 JAM', sx, cy - 37);
      ctx.restore();
      break;
    }

    case 'cashier_cat': {
      drawIsoBox(ctx, sx, sy + 4, 58, 29, 24, '#C88D55', '#7C4B27', '#5E361A');
      // Register box
      drawIsoBox(ctx, sx - 8, sy - 19, 20, 10, 9, '#495057', '#343A40', '#212529');
      // Golden Lucky Cat (Kucing Ong) waving!
      const catX = sx + 10;
      const catY = cy - 26;
      ctx.fillStyle = '#F7C948';
      ctx.beginPath();
      ctx.arc(catX, catY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(catX, catY - 7, 5.5, 0, Math.PI * 2);
      ctx.fill();
      // Waving paw
      const waveY = Math.sin(nowSec * 6) * 3;
      ctx.strokeStyle = '#E09F1F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(catX + 4, catY - 2);
      ctx.lineTo(catX + 8, catY - 9 + waveY);
      ctx.stroke();
      // Red collar
      ctx.strokeStyle = '#D92D20';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(catX - 5, catY - 2);
      ctx.lineTo(catX + 5, catY - 2);
      ctx.stroke();
      break;
    }
  }

  // Cooking progress bar + interactive "TAP WOK!" badge
  if (isStove(item.defId) && item.cookingOrderId) {
    const pct = Math.max(0, Math.min(1, item.cookProgress ?? 0));
    const bx = sx - 20;
    const by = cy - 52;
    ctx.fillStyle = 'rgba(30,20,14,0.8)';
    drawRoundedRect(ctx, bx, by, 40, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#FF9F43';
    drawRoundedRect(ctx, bx + 1, by + 1, 38 * pct, 5, 2.5);
    ctx.fill();

    // Subtle pulsing flame prompt
    const pulse = 1 + Math.sin(nowSec * 7) * 0.08;
    ctx.save();
    ctx.translate(sx, by - 9);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(217, 72, 15, 0.92)';
    drawRoundedRect(ctx, -20, -8, 40, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#FFF8E7';
    ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🔥 TAP!', 0, 2);
    ctx.restore();
  }

  // Dirty interactive clean prompt
  if ((isTable(item.defId) && item.dirty) || (item.defId === 'toilet' && (item.dirtLevel ?? 0) >= 25 && !item.occupiedBy)) {
    const bob = Math.sin(nowSec * 6) * 2.5;
    const py = item.defId === 'toilet' ? cy - 72 + bob : cy - 38 + bob;
    ctx.fillStyle = 'rgba(28, 126, 108, 0.94)';
    drawRoundedRect(ctx, sx - 24, py - 8, 48, 15, 7);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✨ CLEAN', sx, py + 2.5);
  }

  ctx.restore();
}

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: {
    skin: string;
    hair: string;
    shirt: string;
    animPhase: number;
    isMoving: boolean;
    isStaff: boolean;
    role?: 'chef' | 'waiter' | 'cleaner';
    isVip?: boolean;
    carryingDishId?: string | null;
    stamina?: number;
    patience?: number;
    turbo?: boolean;
    bubbleText?: string | null;
    bubbleEmoji?: string | null;
    selected?: boolean;
    seated?: boolean;
  }
) {
  const { sx, sy } = tileToIso(x, y);
  const baseY = sy + TILE_H / 2 + (opts.seated ? -6 : 2);
  const bob = opts.isMoving ? Math.abs(Math.sin(opts.animPhase)) * 4 : 0;

  ctx.save();

  // Selection ring
  if (opts.selected) {
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 2, 16, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft shadow
  ctx.fillStyle = 'rgba(38,24,14,0.22)';
  ctx.beginPath();
  ctx.ellipse(sx, baseY + 2, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Turbo aura
  if (opts.turbo) {
    ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
    ctx.beginPath();
    ctx.ellipse(sx, baseY, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs
  if (!opts.seated) {
    const stride = opts.isMoving ? Math.sin(opts.animPhase) * 3 : 0;
    ctx.strokeStyle = '#2B2D42';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 3.5, baseY - 8 - bob);
    ctx.lineTo(sx - 4.5, baseY - stride);
    ctx.moveTo(sx + 3.5, baseY - 8 - bob);
    ctx.lineTo(sx + 4.5, baseY + stride);
    ctx.stroke();
  }

  // Torso
  ctx.fillStyle = opts.shirt;
  drawRoundedRect(ctx, sx - 9, baseY - 23 - bob, 18, 16, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,20,14,0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Staff apron / badge
  if (opts.isStaff) {
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(sx - 5.5, baseY - 19 - bob, 11, 11);
  }

  // Head
  ctx.fillStyle = opts.skin;
  ctx.beginPath();
  ctx.arc(sx, baseY - 30 - bob, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,20,14,0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Hair cap
  ctx.fillStyle = opts.hair;
  ctx.beginPath();
  ctx.arc(sx, baseY - 32 - bob, 8.2, Math.PI, 0);
  ctx.fill();

  // Cute cartoon eyes
  ctx.fillStyle = '#1E1A18';
  ctx.beginPath();
  ctx.arc(sx - 3, baseY - 29.5 - bob, 1.3, 0, Math.PI * 2);
  ctx.arc(sx + 3, baseY - 29.5 - bob, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Role headgear / props
  if (opts.role === 'chef') {
    // Tall puffy white chef toque
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(sx - 4, baseY - 41 - bob, 4.8, 0, Math.PI * 2);
    ctx.arc(sx + 4, baseY - 41 - bob, 4.8, 0, Math.PI * 2);
    ctx.arc(sx, baseY - 43 - bob, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(sx - 7, baseY - 40 - bob, 14, 5);
    ctx.strokeStyle = 'rgba(40,30,20,0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - 7, baseY - 40 - bob, 14, 5);
  } else if (opts.role === 'cleaner') {
    // Broom held at side
    ctx.strokeStyle = '#9C6644';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx + 10, baseY - 28 - bob);
    ctx.lineTo(sx + 14, baseY - 4 - bob);
    ctx.stroke();
    ctx.fillStyle = '#E3B23C';
    ctx.beginPath();
    ctx.moveTo(sx + 11, baseY - 6 - bob);
    ctx.lineTo(sx + 18, baseY - 4 - bob);
    ctx.lineTo(sx + 16, baseY + 1 - bob);
    ctx.lineTo(sx + 10, baseY - 1 - bob);
    ctx.closePath();
    ctx.fill();
  }

  // Carrying food tray (Waiter)
  if (opts.carryingDishId) {
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.ellipse(sx + 10, baseY - 22 - bob, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawPlatedDish(ctx, sx + 10, baseY - 24 - bob, opts.carryingDishId);
  }

  // VIP crown/star
  if (opts.isVip) {
    ctx.fillStyle = '#FFD166';
    ctx.font = '700 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👑', sx, baseY - 42 - bob);
  }

  // Stamina bar for staff when < 50%
  if (opts.isStaff && opts.stamina !== undefined && opts.stamina < 55) {
    const bw = 28;
    const bx = sx - bw / 2;
    const by = baseY - 52 - bob;
    ctx.fillStyle = 'rgba(20,14,10,0.75)';
    drawRoundedRect(ctx, bx, by, bw, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = opts.stamina < 25 ? '#EF4444' : '#F59E0B';
    drawRoundedRect(ctx, bx + 1, by + 1, ((bw - 2) * opts.stamina) / 100, 3, 1.5);
    ctx.fill();
  }

  // Patience bar for waiting customers
  if (!opts.isStaff && opts.patience !== undefined && opts.patience < 88) {
    const bw = 26;
    const bx = sx - bw / 2;
    const by = baseY - 46 - bob;
    ctx.fillStyle = 'rgba(20,14,10,0.72)';
    drawRoundedRect(ctx, bx, by, bw, 4.5, 2);
    ctx.fill();
    ctx.fillStyle = opts.patience > 45 ? '#22C55E' : opts.patience > 22 ? '#F59E0B' : '#EF4444';
    drawRoundedRect(ctx, bx + 1, by + 1, ((bw - 2) * opts.patience) / 100, 2.5, 1.2);
    ctx.fill();
  }

  // Speech bubble
  if (opts.bubbleText) {
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    const label = opts.bubbleEmoji ? `${opts.bubbleEmoji} ${opts.bubbleText}` : opts.bubbleText;
    const tw = Math.min(148, ctx.measureText(label).width + 14);
    const bx = sx - tw / 2;
    const by = baseY - 68 - bob;
    ctx.fillStyle = 'rgba(255, 252, 244, 0.96)';
    ctx.strokeStyle = 'rgba(72, 46, 28, 0.35)';
    ctx.lineWidth = 1.2;
    drawRoundedRect(ctx, bx, by, tw, 18, 8);
    ctx.fill();
    ctx.stroke();
    // Little pointer triangle
    ctx.beginPath();
    ctx.moveTo(sx - 4, by + 18);
    ctx.lineTo(sx + 4, by + 18);
    ctx.lineTo(sx, by + 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#2F1F15';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, sx, by + 9.5, tw - 8);
  }

  ctx.restore();
}

export function renderGameCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: GameState,
  camera: CameraState,
  buildMode: BuildModeState,
  selected: SelectedEntity,
  nowMs: number
) {
  const nowSec = nowMs / 1000;
  const theme = FLOOR_THEME_MAP[state.floorTheme] ?? FLOOR_THEME_MAP.kopitiam_jade;

  // 1. Warm Malaysian Street Backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (state.activeEvent?.type === 'hujan_lebat') {
    bgGrad.addColorStop(0, '#223442');
    bgGrad.addColorStop(1, '#1A2630');
  } else if (state.activeEvent?.type === 'bola_match') {
    bgGrad.addColorStop(0, '#1D332B');
    bgGrad.addColorStop(1, '#14231F');
  } else if (state.feverTimer > 0) {
    bgGrad.addColorStop(0, '#4A2511');
    bgGrad.addColorStop(1, '#2D160B');
  } else {
    bgGrad.addColorStop(0, '#3C2A21');
    bgGrad.addColorStop(1, '#261A14');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Warm ambient glow behind restaurant
  const glowGrad = ctx.createRadialGradient(
    width / 2 + camera.x,
    height / 2 + camera.y,
    30,
    width / 2 + camera.x,
    height / 2 + camera.y,
    Math.max(width, height) * 0.6
  );
  glowGrad.addColorStop(
    0,
    state.feverTimer > 0 ? 'rgba(255, 196, 77, 0.28)' : 'rgba(244, 185, 118, 0.16)'
  );
  glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, width, height);

  // Transform into isometric camera space
  ctx.save();
  const originX = width / 2 + camera.x;
  const originY = height / 2 - (state.gridSize * TILE_H * camera.zoom) / 2 + 56 * camera.zoom + camera.y;
  ctx.translate(originX, originY);
  ctx.scale(camera.zoom, camera.zoom);

  // 2. Floor foundation slab thickness
  const bottomPt = tileToIso(state.gridSize, state.gridSize);
  const leftPt = tileToIso(0, state.gridSize);
  const rightPt = tileToIso(state.gridSize, 0);

  ctx.fillStyle = '#6E4C36';
  ctx.beginPath();
  ctx.moveTo(leftPt.sx, leftPt.sy);
  ctx.lineTo(bottomPt.sx, bottomPt.sy);
  ctx.lineTo(bottomPt.sx, bottomPt.sy + 18);
  ctx.lineTo(leftPt.sx, leftPt.sy + 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#533827';
  ctx.beginPath();
  ctx.moveTo(rightPt.sx, rightPt.sy);
  ctx.lineTo(bottomPt.sx, bottomPt.sy);
  ctx.lineTo(bottomPt.sx, bottomPt.sy + 18);
  ctx.lineTo(rightPt.sx, rightPt.sy + 18);
  ctx.closePath();
  ctx.fill();

  // 3. Back Walls + Malaysian Signage
  drawBackWalls(
    ctx,
    state.gridSize,
    theme.wallTop,
    theme.wallBottom,
    state.shopName,
    nowSec,
    state.feverTimer > 0
  );

  // 4. Checkered Kopitiam Floor Tiles
  for (let ty = 0; ty < state.gridSize; ty++) {
    for (let tx = 0; tx < state.gridSize; tx++) {
      const p = tileToIso(tx, ty);
      const isEven = (tx + ty) % 2 === 0;
      const stroke = buildMode.active ? 'rgba(65, 45, 30, 0.24)' : 'rgba(65, 45, 30, 0.09)';
      drawDiamond(ctx, p.sx, p.sy, TILE_W, TILE_H, isEven ? theme.tileA : theme.tileB, stroke);
    }
  }

  // 5. Kaki Lima Sidewalk & Entrance Welcome Mat
  drawKakiLima(ctx, state.gridSize);

  // 6. Build Mode Ghost Tile Preview
  if (buildMode.active && buildMode.hoverTile && buildMode.selectedDefId) {
    const { tx, ty } = buildMode.hoverTile;
    if (tx >= 0 && ty >= 0 && tx < state.gridSize && ty < state.gridSize) {
      const check = canPlaceFurnitureAt(state, buildMode.selectedDefId, tx, ty, buildMode.movingUid);
      const p = tileToIso(tx, ty);
      drawDiamond(
        ctx,
        p.sx,
        p.sy,
        TILE_W,
        TILE_H,
        check.ok ? 'rgba(46, 204, 113, 0.42)' : 'rgba(231, 76, 60, 0.45)',
        check.ok ? '#2ECC71' : '#E74C3C'
      );
      const ghost: PlacedFurniture = {
        uid: 'ghost',
        defId: buildMode.selectedDefId,
        tx,
        ty,
        rot: buildMode.rotation,
      };
      drawFurnitureItem(ctx, ghost, nowSec, false, false, 0.7);
    }
  }

  // 7. Depth-sorted render queue (Furniture + Staff + Customers + Crates)
  type Drawable = { depth: number; draw: () => void };
  const drawables: Drawable[] = [];
  const isBolaEvent = state.activeEvent?.type === 'bola_match';

  for (const f of state.furniture) {
    if (buildMode.movingUid === f.uid) continue;
    const isSel = selected?.kind === 'furniture' && selected.uid === f.uid;
    drawables.push({
      depth: f.tx + f.ty + 0.1,
      draw: () => drawFurnitureItem(ctx, f, nowSec, isSel, isBolaEvent),
    });
  }

  for (const s of state.staff) {
    const isSel = selected?.kind === 'staff' && selected.uid === s.uid;
    drawables.push({
      depth: s.x + s.y + 0.35,
      draw: () =>
        drawCharacter(ctx, s.x, s.y, {
          skin: s.skinColor,
          hair: s.hairColor,
          shirt: s.shirtColor,
          animPhase: s.animPhase,
          isMoving: s.path.length > 0 || s.state === 'cooking' || s.state === 'cleaning',
          isStaff: true,
          role: s.role,
          carryingDishId: s.carryingDishId,
          stamina: s.stamina,
          turbo: s.boostTimer > 0 || state.feverTimer > 0,
          bubbleText: s.bubbleText,
          selected: isSel,
          seated: s.state === 'resting',
        }),
    });
  }

  for (const c of state.customers) {
    if (c.state === 'using_toilet') continue;
    const isSel = selected?.kind === 'customer' && selected.uid === c.uid;
    const seated = c.state === 'seated_ordering' || c.state === 'waiting_food' || c.state === 'eating';
    drawables.push({
      depth: c.x + c.y + (seated ? 0.25 : 0.4),
      draw: () =>
        drawCharacter(ctx, c.x, c.y, {
          skin: c.skinColor,
          hair: c.hairColor,
          shirt: c.shirtColor,
          animPhase: c.animPhase,
          isMoving: c.path.length > 0,
          isStaff: false,
          isVip: c.isVip,
          patience:
            c.state === 'seated_ordering' || c.state === 'waiting_food' ? c.patience : undefined,
          bubbleText: c.bubbleText,
          bubbleEmoji: c.bubbleEmoji,
          selected: isSel,
          seated,
        }),
    });
  }

  // Dropped collectible Ingredient Crates
  for (const cr of state.crates) {
    const ing = INGREDIENTS[cr.ingredientId];
    drawables.push({
      depth: cr.x + cr.y + 0.45,
      draw: () => {
        const p = tileToIso(cr.x, cr.y);
        const bob = Math.sin(cr.bobPhase) * 4;
        const cx = p.sx;
        const cy = p.sy + TILE_H / 2 - 12 + bob;
        // Glow halo
        ctx.fillStyle = 'rgba(255, 224, 102, 0.38)';
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fill();
        // Little wooden crate box
        drawIsoBox(ctx, cx, cy + 5, 22, 11, 11, '#E8B059', '#C07D2D', '#995D1C');
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ing?.emoji ?? '📦', cx, cy - 8);
      },
    });
  }

  drawables.sort((a, b) => a.depth - b.depth);
  for (const d of drawables) d.draw();

  // 8. Particles
  for (const pt of state.particles) {
    const iso = tileToIso(pt.x, pt.y);
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(iso.sx, iso.sy + TILE_H / 2 - pt.z, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 9. Floating Feedback Texts (+RM, WOK HEI!, Level Up)
  for (const ft of state.floatingTexts) {
    const iso = tileToIso(ft.x, ft.y);
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    const sz = Math.round(13 * (ft.scale ?? 1));
    ctx.font = `700 ${sz}px "Fredoka", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(35, 20, 12, 0.85)';
    ctx.strokeText(ft.text, iso.sx, iso.sy + TILE_H / 2 - ft.z);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, iso.sx, iso.sy + TILE_H / 2 - ft.z);
    ctx.restore();
  }

  ctx.restore();

  // 10. Screen-space Weather Effect: Hujan Lebat Rain Streaks!
  if (state.activeEvent?.type === 'hujan_lebat') {
    ctx.save();
    ctx.strokeStyle = 'rgba(174, 224, 248, 0.35)';
    ctx.lineWidth = 1.4;
    const rainCount = 65;
    for (let i = 0; i < rainCount; i++) {
      const rx = ((i * 97.3 + nowSec * 220) % (width + 120)) - 60;
      const ry = ((i * 61.7 + nowSec * 520) % (height + 80)) - 40;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 22);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function hitTestCanvas(
  clientX: number,
  clientY: number,
  width: number,
  height: number,
  state: GameState,
  camera: CameraState
):
  | { kind: 'crate'; id: string }
  | { kind: 'staff'; uid: string }
  | { kind: 'customer'; uid: string }
  | { kind: 'furniture'; uid: string }
  | null {
  // 1. Crates first (most rewarding tap target!)
  for (const cr of state.crates) {
    const p = worldToScreen(cr.x, cr.y, width, height, camera, state.gridSize);
    if (Math.hypot(clientX - p.sx, clientY - (p.sy + 4 * camera.zoom)) < 28 * camera.zoom) {
      return { kind: 'crate', id: cr.id };
    }
  }

  // 2. Staff
  for (const s of state.staff) {
    const p = worldToScreen(s.x, s.y, width, height, camera, state.gridSize);
    if (Math.hypot(clientX - p.sx, clientY - (p.sy - 8 * camera.zoom)) < 24 * camera.zoom) {
      return { kind: 'staff', uid: s.uid };
    }
  }

  // 3. Customers
  for (const c of state.customers) {
    if (c.state === 'using_toilet') continue;
    const p = worldToScreen(c.x, c.y, width, height, camera, state.gridSize);
    if (Math.hypot(clientX - p.sx, clientY - (p.sy - 8 * camera.zoom)) < 22 * camera.zoom) {
      return { kind: 'customer', uid: c.uid };
    }
  }

  // 4. Furniture via exact isometric tile
  const tile = screenToTile(clientX, clientY, width, height, camera, state.gridSize);
  const furn = state.furniture.find((f) => f.tx === tile.tx && f.ty === tile.ty);
  if (furn) {
    return { kind: 'furniture', uid: furn.uid };
  }

  // Also check slightly above tile (for tall stoves/toilets)
  const tileAbove = screenToTile(
    clientX,
    clientY + 18 * camera.zoom,
    width,
    height,
    camera,
    state.gridSize
  );
  const furnAbove = state.furniture.find(
    (f) => f.tx === tileAbove.tx && f.ty === tileAbove.ty
  );
  if (furnAbove && FURNITURE_MAP[furnAbove.defId]) {
    return { kind: 'furniture', uid: furnAbove.uid };
  }

  return null;
}
