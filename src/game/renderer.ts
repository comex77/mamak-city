import { DISH_MAP, FLOOR_THEME_MAP, FURNITURE_MAP, INGREDIENTS } from './data';
import { getEntranceTile, isStove, isTable } from './pathfinding';
import { canPlaceFurnitureAt, getDayPhaseInfo } from './simulation';
import type {
  BuildModeState,
  BuskerState,
  FestivalId,
  GameState,
  HygieneGrade,
  InspectorState,
  OyenCatState,
  PlacedFurniture,
  SelectedEntity,
  StaffOutfitId,
  StreetVehicle,
  TapauOrder,
} from './types';

export const TILE_W = 78;
export const TILE_H = 39;

export interface CameraState {
  x: number;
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
  const originY = height / 2 - (gridSize * TILE_H * camera.zoom) / 2 + 44 * camera.zoom + camera.y;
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
  const originY = height / 2 - (gridSize * TILE_H * camera.zoom) / 2 + 44 * camera.zoom + camera.y;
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

  ctx.beginPath();
  ctx.moveTo(cx + w / 2, topY + h / 2);
  ctx.lineTo(cx, topY + h);
  ctx.lineTo(cx, cy + h);
  ctx.lineTo(cx + w / 2, cy + h / 2);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();
  ctx.stroke();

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

function drawSpeechBubble(ctx: CanvasRenderingContext2D, sx: number, topY: number, label: string) {
  ctx.save();
  ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
  const tw = Math.min(160, ctx.measureText(label).width + 14);
  const bx = sx - tw / 2;
  const by = topY;
  ctx.fillStyle = 'rgba(255, 252, 244, 0.96)';
  ctx.strokeStyle = 'rgba(72, 46, 28, 0.35)';
  ctx.lineWidth = 1.2;
  drawRoundedRect(ctx, bx, by, tw, 18, 8);
  ctx.fill();
  ctx.stroke();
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
  ctx.restore();
}

function drawBackWalls(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  wallTop: string,
  wallBottom: string,
  shopName: string,
  hygieneGrade: HygieneGrade,
  nowSec: number,
  feverActive: boolean,
  isNight: boolean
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

  // Wainscoting trim
  ctx.strokeStyle = '#6E4730';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(leftCorner.sx, leftCorner.sy - bandH);
  ctx.lineTo(topCorner.sx, topCorner.sy - bandH);
  ctx.lineTo(rightCorner.sx, rightCorner.sy - bandH);
  ctx.stroke();

  // Heritage wall tiles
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

  // Authentic Malaysian Mamak Lightbox Signboard on Right Back Wall
  ctx.save();
  const signAnchor = tileToIso(gridSize * 0.48, 0);
  ctx.translate(signAnchor.sx, signAnchor.sy - 64);
  ctx.transform(1, 0.5, 0, 1, 0, 0);
  const bw = Math.min(212, gridSize * 22);
  const bh = 40;
  if (isNight || feverActive) {
    ctx.shadowColor = feverActive ? '#FFE066' : '#86EFAC';
    ctx.shadowBlur = isNight ? 20 : 12;
  }
  // Metallic housing + emerald Mamak lightbox upper face
  ctx.fillStyle = feverActive ? '#B91C1C' : '#0B6637';
  drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, 5);
  ctx.fill();
  // Bottom crimson specialty strip
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(-bw / 2 + 2, bh / 2 - 12, bw - 4, 10);
  // Yellow divider & aluminum outer frame
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-bw / 2 + 2, bh / 2 - 13.5, bw - 4, 1.8);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2.2;
  drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, 5);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // "24 JAM" corner stamp
  ctx.fillStyle = '#DC2626';
  drawRoundedRect(ctx, bw / 2 - 34, -bh / 2 + 3, 30, 10, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.fillStyle = '#FEF08A';
  ctx.font = '800 6px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('24 JAM', bw / 2 - 19, -bh / 2 + 8.5);

  // Main Shop Name
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 12.5px "Fredoka", sans-serif';
  ctx.fillText(shopName.toUpperCase(), -8, -4);
  // Bottom specialty text
  ctx.fillStyle = '#FEF08A';
  ctx.font = '800 7px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('NASI KANDAR · ROTI CANAI · TEH TARIK', 0, bh / 2 - 7);
  ctx.restore();

  // Vintage Menu Board on Left Back Wall
  ctx.save();
  const menuAnchor = tileToIso(0, gridSize * 0.42);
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

  // Mounted DBKL / KKM Hygiene Plaque on Left Back Wall!
  if (hygieneGrade !== 'none') {
    ctx.save();
    const plaqueAnchor = tileToIso(0, gridSize * 0.8);
    ctx.translate(plaqueAnchor.sx, plaqueAnchor.sy - 60);
    ctx.transform(1, -0.5, 0, 1, 0, 0);
    const bg =
      hygieneGrade === 'A' ? '#166534' : hygieneGrade === 'B' ? '#B45309' : '#991B1B';
    const border = hygieneGrade === 'A' ? '#FACC15' : '#FDE68A';
    ctx.fillStyle = bg;
    drawRoundedRect(ctx, -22, -18, 44, 34, 5);
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFFBEB';
    ctx.font = '800 6.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DBKL KKM', 0, -8);
    ctx.fillStyle = border;
    ctx.font = '700 13px "Fredoka", sans-serif';
    ctx.fillText(`GRED ${hygieneGrade}`, 0, 8);
    ctx.restore();
  }

  // Hanging kopitiam red/gold tanglung lanterns flanking the signboard
  const lanternIndices = [0.6, gridSize - 0.8];
  for (const i of lanternIndices) {
    const p = tileToIso(i, 0);
    const sway = Math.sin(nowSec * 2 + i) * 2.5;
    if (isNight) {
      const glow = ctx.createRadialGradient(p.sx + sway, p.sy - wallH + 27, 2, p.sx + sway, p.sy - wallH + 27, 26);
      glow.addColorStop(0, 'rgba(255, 196, 87, 0.45)');
      glow.addColorStop(1, 'rgba(255, 196, 87, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.sx + sway, p.sy - wallH + 27, 26, 0, Math.PI * 2);
      ctx.fill();
    }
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

function drawMalaysianNeighbours(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  isNight: boolean,
  nowSec: number
) {
  ctx.save();

  // 1. LEFT NEIGHBOUR SHOPLOT: "KEDAI RUNCIT" (Classic Malaysian Corner Grocer)
  const lBackTop = tileToIso(-2.1, 0);
  const lFront = tileToIso(-2.1, gridSize);
  const lJoinTop = tileToIso(0, 0);
  const lJoinFront = tileToIso(0, gridSize);
  const roofH = 92;

  // Grocer sidewalk apron
  ctx.beginPath();
  ctx.moveTo(tileToIso(-2.1, gridSize).sx, tileToIso(-2.1, gridSize).sy);
  ctx.lineTo(tileToIso(0, gridSize).sx, tileToIso(0, gridSize).sy);
  ctx.lineTo(tileToIso(0, gridSize + 1).sx, tileToIso(0, gridSize + 1).sy);
  ctx.lineTo(tileToIso(-2.1, gridSize + 1).sx, tileToIso(-2.1, gridSize + 1).sy);
  ctx.closePath();
  ctx.fillStyle = isNight ? '#9C8F7E' : '#D5C7B2';
  ctx.fill();

  // Grocer roof slab
  ctx.beginPath();
  ctx.moveTo(lBackTop.sx, lBackTop.sy - roofH);
  ctx.lineTo(lJoinTop.sx, lJoinTop.sy - roofH);
  ctx.lineTo(lJoinFront.sx, lJoinFront.sy - roofH);
  ctx.lineTo(lFront.sx, lFront.sy - roofH);
  ctx.closePath();
  ctx.fillStyle = isNight ? '#5C2B20' : '#B84A32';
  ctx.fill();
  ctx.strokeStyle = '#4A251B';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Grocer front facade facing road
  ctx.beginPath();
  ctx.moveTo(lFront.sx, lFront.sy);
  ctx.lineTo(lJoinFront.sx, lJoinFront.sy);
  ctx.lineTo(lJoinFront.sx, lJoinFront.sy - roofH);
  ctx.lineTo(lFront.sx, lFront.sy - roofH);
  ctx.closePath();
  ctx.fillStyle = isNight ? '#B8A88A' : '#F4E4C1';
  ctx.fill();
  ctx.stroke();

  // Grocer signboard ("KEDAI RUNCIT")
  const signCx = (lFront.sx + lJoinFront.sx) / 2;
  const signCy = (lFront.sy + lJoinFront.sy) / 2 - roofH + 22;
  ctx.save();
  ctx.translate(signCx, signCy);
  ctx.rotate(0.46);
  ctx.fillStyle = '#1D4ED8';
  drawRoundedRect(ctx, -40, -11, 80, 22, 4);
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#FEF08A';
  ctx.font = '700 9px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KEDAI RUNCIT', 0, 3);
  ctx.restore();

  // Warm glowing grocer window
  const winX = (lFront.sx + lJoinFront.sx) / 2;
  const winY = (lFront.sy + lJoinFront.sy) / 2 - 34;
  ctx.save();
  ctx.translate(winX, winY);
  ctx.rotate(0.46);
  ctx.fillStyle = isNight ? '#FDE68A' : '#93C5FD';
  ctx.fillRect(-26, -16, 52, 26);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-26, -16, 52, 26);
  ctx.restore();

  // Iconic Malaysian Tong Gas (PETRONAS cyan/yellow gas cylinders!) outside Kedai Runcit
  const gasP = tileToIso(-0.85, gridSize + 0.35);
  for (let i = 0; i < 3; i++) {
    const gx = gasP.sx + (i - 1) * 9;
    const gy = gasP.sy + TILE_H / 2;
    ctx.fillStyle = i % 2 === 0 ? '#0D9488' : '#EAB308';
    drawRoundedRect(ctx, gx - 3.5, gy - 14, 7, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(gx - 1.5, gy - 16, 3, 2.5);
  }

  // 2. RIGHT NEIGHBOUR SHOPLOT: "GUNTING RAMBUT" (Classic Malaysian Barbershop)
  const rJoinTop = tileToIso(gridSize, 0);
  const rBackRight = tileToIso(gridSize + 2.0, 0);
  const rFrontRight = tileToIso(gridSize + 2.0, gridSize);
  const rJoinFront = tileToIso(gridSize, gridSize);

  // Barbershop sidewalk apron
  ctx.beginPath();
  ctx.moveTo(tileToIso(gridSize, gridSize).sx, tileToIso(gridSize, gridSize).sy);
  ctx.lineTo(tileToIso(gridSize + 2.0, gridSize).sx, tileToIso(gridSize + 2.0, gridSize).sy);
  ctx.lineTo(tileToIso(gridSize + 2.0, gridSize + 1).sx, tileToIso(gridSize + 2.0, gridSize + 1).sy);
  ctx.lineTo(tileToIso(gridSize, gridSize + 1).sx, tileToIso(gridSize, gridSize + 1).sy);
  ctx.closePath();
  ctx.fillStyle = isNight ? '#9C8F7E' : '#D5C7B2';
  ctx.fill();

  // Barbershop roof slab
  ctx.beginPath();
  ctx.moveTo(rJoinTop.sx, rJoinTop.sy - roofH);
  ctx.lineTo(rBackRight.sx, rBackRight.sy - roofH);
  ctx.lineTo(rFrontRight.sx, rFrontRight.sy - roofH);
  ctx.lineTo(rJoinFront.sx, rJoinFront.sy - roofH);
  ctx.closePath();
  ctx.fillStyle = isNight ? '#1E3A5F' : '#2563EB';
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Barbershop front facade facing road
  ctx.beginPath();
  ctx.moveTo(rJoinFront.sx, rJoinFront.sy);
  ctx.lineTo(rFrontRight.sx, rFrontRight.sy);
  ctx.lineTo(rFrontRight.sx, rFrontRight.sy - roofH);
  ctx.lineTo(rJoinFront.sx, rJoinFront.sy - roofH);
  ctx.closePath();
  ctx.fillStyle = isNight ? '#9AB2A7' : '#D1FAE5';
  ctx.fill();
  ctx.stroke();

  // Barbershop signboard ("GUNTING RAMBUT")
  const bSignX = (rJoinFront.sx + rFrontRight.sx) / 2;
  const bSignY = (rJoinFront.sy + rFrontRight.sy) / 2 - roofH + 22;
  ctx.save();
  ctx.translate(bSignX, bSignY);
  ctx.rotate(-0.46);
  ctx.fillStyle = '#B91C1C';
  drawRoundedRect(ctx, -44, -11, 88, 22, 4);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 8.5px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GUNTING RAMBUT', 0, 3);
  ctx.restore();

  // Animated spinning Malaysian Barber Pole!
  const bp = tileToIso(gridSize + 0.45, gridSize + 0.25);
  const bx = bp.sx;
  const by = bp.sy + TILE_H / 2;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, bx - 4, by - 36, 8, 28, 4);
  ctx.fill();
  const stripeShift = (nowSec * 14) % 8;
  ctx.save();
  ctx.beginPath();
  drawRoundedRect(ctx, bx - 4, by - 36, 8, 28, 4);
  ctx.clip();
  for (let y = -44; y < 0; y += 8) {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(bx - 4, by + y + stripeShift, 8, 3);
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(bx - 4, by + y + stripeShift + 4, 8, 2.5);
  }
  ctx.restore();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, bx - 4, by - 36, 8, 28, 4);
  ctx.stroke();

  // Iconic Red Pos Malaysia Mailbox at the right corner!
  const posP = tileToIso(gridSize + 1.35, gridSize + 0.55);
  ctx.fillStyle = '#DC2626';
  drawRoundedRect(ctx, posP.sx - 6, posP.sy - 12, 12, 20, 4);
  ctx.fill();
  ctx.fillStyle = '#18181B';
  ctx.fillRect(posP.sx - 4, posP.sy - 6, 8, 2.2);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 5.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POS', posP.sx, posP.sy + 3);

  ctx.restore();
}

function drawRoadAndKakiLima(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  kakiLimaUnlocked: boolean,
  buildActive: boolean,
  isNight: boolean,
  shopClosed = false
) {
  // Asphalt Malaysian street outside Kaki Lima (ty = gridSize + 1 .. gridSize + 3.2)
  const rTL = tileToIso(-2.4, gridSize + 1);
  const rTR = tileToIso(gridSize + 2.4, gridSize + 1);
  const rBR = tileToIso(gridSize + 2.4, gridSize + 3.2);
  const rBL = tileToIso(-2.4, gridSize + 3.2);

  ctx.beginPath();
  ctx.moveTo(rTL.sx, rTL.sy);
  ctx.lineTo(rTR.sx, rTR.sy);
  ctx.lineTo(rBR.sx, rBR.sy);
  ctx.lineTo(rBL.sx, rBL.sy);
  ctx.closePath();
  ctx.fillStyle = isNight ? '#20242E' : '#353840';
  ctx.fill();

  // Iconic Malaysian Black-and-White striped road curb (Bebendul Jalan)!
  const curbSegs = Math.max(14, gridSize * 2 + 4);
  for (let i = 0; i < curbSegs; i++) {
    const t0 = i / curbSegs;
    const t1 = (i + 1) / curbSegs;
    ctx.strokeStyle = i % 2 === 0 ? (isNight ? '#CBD5E1' : '#F8FAFC') : '#18181B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(rTL.sx + (rTR.sx - rTL.sx) * t0, rTL.sy + (rTR.sy - rTL.sy) * t0);
    ctx.lineTo(rTL.sx + (rTR.sx - rTL.sx) * t1, rTL.sy + (rTR.sy - rTL.sy) * t1);
    ctx.stroke();
  }

  // Malaysian Bonggol (Yellow & Black Speed Bump) across the road!
  const bTop = tileToIso(gridSize * 0.25, gridSize + 1.15);
  const bBot = tileToIso(gridSize * 0.25, gridSize + 3.05);
  for (let i = 0; i < 6; i++) {
    const t0 = i / 6;
    const t1 = (i + 1) / 6;
    ctx.strokeStyle = i % 2 === 0 ? '#FACC15' : '#18181B';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(bTop.sx + (bBot.sx - bTop.sx) * t0, bTop.sy + (bBot.sy - bTop.sy) * t0);
    ctx.lineTo(bTop.sx + (bBot.sx - bTop.sx) * t1, bTop.sy + (bBot.sy - bTop.sy) * t1);
    ctx.stroke();
  }

  // Dashed white road centerline
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 12]);
  const midL = tileToIso(-2.0, gridSize + 2.1);
  const midR = tileToIso(gridSize + 2.0, gridSize + 2.1);
  ctx.beginPath();
  ctx.moveTo(midL.sx, midL.sy);
  ctx.lineTo(midR.sx, midR.sy);
  ctx.stroke();
  ctx.restore();

  // Green & White Malaysian JKR Street Signpost ("JALAN MAKAN")
  const sp = tileToIso(-0.35, gridSize + 0.92);
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(sp.sx, sp.sy + 4);
  ctx.lineTo(sp.sx, sp.sy - 34);
  ctx.stroke();
  ctx.fillStyle = '#15803D';
  drawRoundedRect(ctx, sp.sx - 26, sp.sy - 46, 52, 14, 3);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 6.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('JLN MAKAN', sp.sx, sp.sy - 36.5);

  // TNB Streetlamp casting golden glow onto the Malaysian street at night!
  const lp = tileToIso(gridSize + 0.1, gridSize + 0.92);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lp.sx, lp.sy + 4);
  ctx.lineTo(lp.sx, lp.sy - 62);
  ctx.lineTo(lp.sx - 12, lp.sy - 66);
  ctx.stroke();
  ctx.fillStyle = isNight ? '#FEF08A' : '#CBD5E1';
  ctx.beginPath();
  ctx.arc(lp.sx - 13, lp.sy - 65, 3.8, 0, Math.PI * 2);
  ctx.fill();
  if (isNight) {
    const glow = ctx.createRadialGradient(lp.sx - 13, lp.sy - 55, 4, lp.sx - 13, lp.sy - 20, 62);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
    glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lp.sx - 13, lp.sy - 20, 62, 0, Math.PI * 2);
    ctx.fill();
  }

  // Opposite sidewalk greenery / tropical palms along road edge
  for (let tx = 0; tx < gridSize; tx += 3) {
    const tp = tileToIso(tx + 0.8, gridSize + 3.45);
    ctx.fillStyle = isNight ? '#14532D' : '#16A34A';
    ctx.beginPath();
    ctx.arc(tp.sx, tp.sy - 8, 13, 0, Math.PI * 2);
    ctx.arc(tp.sx - 9, tp.sy - 2, 9, 0, Math.PI * 2);
    ctx.arc(tp.sx + 9, tp.sy - 2, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Kaki Lima five-foot way sidewalk row (ty = gridSize)
  const sidewalkA = kakiLimaUnlocked ? '#E5D5BA' : '#CFC3B0';
  const sidewalkB = kakiLimaUnlocked ? '#D9C5A5' : '#C4B6A1';
  const stroke =
    buildActive && kakiLimaUnlocked ? 'rgba(31, 111, 95, 0.42)' : 'rgba(65,48,35,0.18)';

  for (let tx = 0; tx < gridSize; tx++) {
    const p = tileToIso(tx, gridSize);
    drawDiamond(ctx, p.sx, p.sy, TILE_W, TILE_H, tx % 2 === 0 ? sidewalkA : sidewalkB, stroke);
  }

  // Entrance welcome mat (flips to TUTUP when closed/renovating!)
  const ent = getEntranceTile(gridSize);
  const entP = tileToIso(ent.tx, ent.ty);
  drawDiamond(
    ctx,
    entP.sx,
    entP.sy + 4,
    TILE_W * 0.72,
    TILE_H * 0.72,
    shopClosed ? '#334155' : '#B5382A',
    shopClosed ? '#EF4444' : '#F6C453'
  );
  ctx.fillStyle = shopClosed ? '#FCA5A5' : '#FFF3D1';
  ctx.font = '700 8px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(shopClosed ? 'TUTUP' : 'MASUK', entP.sx, entP.sy + TILE_H / 2 + 3);
}

function drawStreetVehicles(
  ctx: CanvasRenderingContext2D,
  vehicles: StreetVehicle[],
  gridSize: number,
  isNight: boolean
) {
  const sorted = [...vehicles].sort((a, b) => a.lane - b.lane);
  for (const v of sorted) {
    const ty = gridSize + (v.lane === 0 ? 1.55 : 2.5);
    const p = tileToIso(v.pos, ty);
    const cx = p.sx;
    const cy = p.sy + TILE_H / 2;

    ctx.save();
    // Soft ground shadow
    const isLarge = v.kind === 'myvi' || v.kind === 'teksi' || v.kind === 'lori_milo';
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, isLarge ? 25 : 13, isLarge ? 11 : 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing headlight cone at Malam / Supper 2AM!
    if (isNight) {
      const beamDirX = v.dir * 38;
      const beamDirY = v.dir * 19;
      const grad = ctx.createLinearGradient(cx, cy, cx + beamDirX, cy + beamDirY);
      grad.addColorStop(0, 'rgba(255, 240, 175, 0.52)');
      grad.addColorStop(1, 'rgba(255, 240, 175, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx + v.dir * 10, cy + v.dir * 4);
      ctx.lineTo(cx + beamDirX + 8, cy + beamDirY - 12);
      ctx.lineTo(cx + beamDirX - 8, cy + beamDirY + 12);
      ctx.closePath();
      ctx.fill();
    }

    if (v.kind === 'lori_milo') {
      // Iconic Malaysian Green Lori Milo Van!!
      drawIsoBox(ctx, cx, cy - 12, 46, 22, 18, '#15803D', '#166534', '#14532D', '#FEF08A');
      ctx.fillStyle = '#FACC15';
      ctx.font = '700 8px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MILO', cx, cy - 18);
    } else if (v.kind === 'teksi') {
      // Iconic Red & White Malaysian Teksi!
      drawIsoBox(ctx, cx, cy - 10, 40, 19, 10, '#DC2626', '#B91C1C', '#7F1D1D');
      drawIsoBox(ctx, cx - v.dir * 2, cy - 20, 22, 11, 8, '#FFFFFF', '#E2E8F0', '#94A3B8');
      // Yellow TEKSI roof topper
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(cx - 5, cy - 30, 10, 4);
    } else if (v.kind === 'myvi') {
      // Cute isometric Myvi hatchback body
      drawIsoBox(ctx, cx, cy - 10, 38, 19, 10, v.color, v.color, '#1E293B', 'rgba(15,15,20,0.45)');
      // Cabin roof
      drawIsoBox(ctx, cx - v.dir * 2, cy - 20, 22, 11, 8, '#F8FAFC', '#334155', '#1E293B');
      // Taillight glow
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(cx - v.dir * 15, cy - 5 - v.dir * 6, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Malaysian Kapcai motorbike + helmeted rider!
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(cx - 7, cy + 1, 4.5, 0, Math.PI * 2);
      ctx.arc(cx + 7, cy - 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = v.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy - 2);
      ctx.lineTo(cx + 7, cy - 7);
      ctx.stroke();
      // Rider torso & helmet
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 4, cy - 16, 8, 10);
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(cx, cy - 20, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(cx + (v.dir > 0 ? 1 : -4), cy - 22, 3.5, 3);
    }

    ctx.restore();
  }
}

function drawKakiLimaOverhead(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  kakiLimaUnlocked: boolean,
  canopyUnlocked: boolean,
  isNight: boolean,
  nowSec: number
) {
  if (!kakiLimaUnlocked) return;

  // Warm hanging string lights across the Kaki Lima storefront!
  const pStart = tileToIso(0, gridSize);
  const pEnd = tileToIso(gridSize, gridSize);
  ctx.save();
  ctx.strokeStyle = 'rgba(55, 36, 22, 0.7)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pStart.sx, pStart.sy - 36);
  ctx.lineTo(pEnd.sx, pEnd.sy - 36);
  ctx.stroke();

  const bulbCount = gridSize + 1;
  for (let i = 0; i <= bulbCount; i++) {
    const t = i / bulbCount;
    const bx = pStart.sx + (pEnd.sx - pStart.sx) * t;
    const by = pStart.sy + (pEnd.sy - pStart.sy) * t - 36 + Math.sin(t * Math.PI) * 5;
    const pulse = 0.85 + Math.sin(nowSec * 3.5 + i) * 0.15;

    if (isNight) {
      const g = ctx.createRadialGradient(bx, by, 1, bx, by, 16 * pulse);
      g.addColorStop(0, 'rgba(255, 226, 130, 0.6)');
      g.addColorStop(1, 'rgba(255, 226, 130, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, 16 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isNight ? '#FFF3B0' : '#F6C453';
    ctx.beginPath();
    ctx.arc(bx, by, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Striped Malaysian Khemah Kanopi rain awning (softly translucent so outdoor tables remain clear!)
  if (canopyUnlocked) {
    const cH = 56;
    const tl = tileToIso(0, gridSize);
    const tr = tileToIso(gridSize, gridSize);
    const bl = tileToIso(0, gridSize + 1);
    const br = tileToIso(gridSize, gridSize + 1);

    // Corner support poles
    ctx.strokeStyle = '#6B7280';
    ctx.lineWidth = 2.5;
    for (const pt of [bl, br]) {
      ctx.beginPath();
      ctx.moveTo(pt.sx, pt.sy);
      ctx.lineTo(pt.sx, pt.sy - cH + 10);
      ctx.stroke();
    }

    // Striped red & cream translucent awning panels
    for (let tx = 0; tx < gridSize; tx++) {
      const a = tileToIso(tx, gridSize);
      const b = tileToIso(tx + 1, gridSize);
      const c = tileToIso(tx + 1, gridSize + 1);
      const d = tileToIso(tx, gridSize + 1);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy - cH);
      ctx.lineTo(b.sx, b.sy - cH);
      ctx.lineTo(c.sx, c.sy - cH + 10);
      ctx.lineTo(d.sx, d.sy - cH + 10);
      ctx.closePath();
      ctx.fillStyle = tx % 2 === 0 ? 'rgba(185, 42, 34, 0.42)' : 'rgba(255, 246, 224, 0.44)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(120, 35, 25, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    void tl;
    void tr;
  }

  ctx.restore();
}

function drawOyenCat(
  ctx: CanvasRenderingContext2D,
  oyen: OyenCatState,
  selected: boolean,
  nowSec: number
) {
  const { sx, sy } = tileToIso(oyen.x, oyen.y);
  const baseY = sy + TILE_H / 2 + 2;
  const bob = oyen.path.length > 0 ? Math.abs(Math.sin(oyen.animPhase)) * 3 : 0;

  ctx.save();
  if (selected) {
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 1, 15, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Shadow
  ctx.fillStyle = 'rgba(35, 20, 10, 0.24)';
  ctx.beginPath();
  ctx.ellipse(sx, baseY + 2, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wagging curled ginger tail
  const wag = Math.sin(nowSec * 6.5) * 3.5;
  ctx.strokeStyle = '#E67E22';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx - 8, baseY - 6 - bob);
  ctx.quadraticCurveTo(sx - 15, baseY - 14 - bob + wag, sx - 10, baseY - 19 - bob);
  ctx.stroke();

  // Chubby ginger Oyen body
  ctx.fillStyle = '#F39C12';
  ctx.beginPath();
  ctx.ellipse(sx, baseY - 7 - bob, 10, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#B95B10';
  ctx.lineWidth = 1;
  ctx.stroke();

  // White paws
  ctx.fillStyle = '#FFF9EE';
  ctx.beginPath();
  ctx.arc(sx - 4, baseY - 1 - bob, 2.3, 0, Math.PI * 2);
  ctx.arc(sx + 4, baseY - 1 - bob, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#F5A623';
  ctx.beginPath();
  ctx.arc(sx + 6, baseY - 14 - bob, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pointy cat ears
  ctx.fillStyle = '#E67E22';
  ctx.beginPath();
  ctx.moveTo(sx + 1, baseY - 18 - bob);
  ctx.lineTo(sx + 3, baseY - 24 - bob);
  ctx.lineTo(sx + 6, baseY - 19 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx + 7, baseY - 19 - bob);
  ctx.lineTo(sx + 10, baseY - 24 - bob);
  ctx.lineTo(sx + 12, baseY - 18 - bob);
  ctx.closePath();
  ctx.fill();

  // Cute eyes & nose
  ctx.fillStyle = '#1E1A18';
  ctx.beginPath();
  ctx.arc(sx + 4.5, baseY - 14 - bob, 1.1, 0, Math.PI * 2);
  ctx.arc(sx + 8.5, baseY - 14 - bob, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FF7B89';
  ctx.beginPath();
  ctx.arc(sx + 6.5, baseY - 12 - bob, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Interactive badge if not yet fed
  if (!oyen.fed) {
    const pulse = Math.sin(nowSec * 6) * 2;
    ctx.fillStyle = 'rgba(217, 119, 6, 0.94)';
    drawRoundedRect(ctx, sx - 22, baseY - 40 + pulse, 44, 14, 7);
    ctx.fill();
    ctx.fillStyle = '#FFFDF5';
    ctx.font = '700 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🐈 OYEN!', sx, baseY - 30.5 + pulse);
  }

  if (oyen.bubbleText) {
    drawSpeechBubble(ctx, sx, baseY - 62 - bob, oyen.bubbleText);
  }
  ctx.restore();
}

function drawInspector(ctx: CanvasRenderingContext2D, insp: InspectorState) {
  if (insp.phase === 'warning') return;
  const { sx, sy } = tileToIso(insp.x, insp.y);
  const baseY = sy + TILE_H / 2 + 2;
  const bob = insp.path.length > 0 ? Math.abs(Math.sin(insp.animPhase)) * 3.5 : 0;

  ctx.save();
  // Shadow
  ctx.fillStyle = 'rgba(20,20,35,0.25)';
  ctx.beginPath();
  ctx.ellipse(sx, baseY + 2, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx - 3.5, baseY - 8 - bob);
  ctx.lineTo(sx - 4, baseY);
  ctx.moveTo(sx + 3.5, baseY - 8 - bob);
  ctx.lineTo(sx + 4, baseY);
  ctx.stroke();

  // Crisp DBKL navy uniform torso
  ctx.fillStyle = '#1E3A8A';
  drawRoundedRect(ctx, sx - 9, baseY - 24 - bob, 18, 17, 5);
  ctx.fill();
  // Gold badge
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(sx + 4, baseY - 18 - bob, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Clipboard held in hand
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.5;
  ctx.fillRect(sx - 15, baseY - 22 - bob, 8, 10);
  ctx.strokeRect(sx - 15, baseY - 22 - bob, 8, 10);

  // Head + Officer Cap
  ctx.fillStyle = '#D49A6A';
  ctx.beginPath();
  ctx.arc(sx, baseY - 31 - bob, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#172554';
  ctx.fillRect(sx - 9, baseY - 40 - bob, 18, 6);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(sx - 8, baseY - 35 - bob, 16, 2);

  // Eyes
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(sx - 3, baseY - 30 - bob, 1.3, 0, Math.PI * 2);
  ctx.arc(sx + 3, baseY - 30 - bob, 1.3, 0, Math.PI * 2);
  ctx.fill();

  if (insp.bubbleText) {
    drawSpeechBubble(ctx, sx, baseY - 64 - bob, insp.bubbleText);
  }
  ctx.restore();
}

function drawPlatedDish(ctx: CanvasRenderingContext2D, cx: number, cy: number, dishId: string) {
  const dish = DISH_MAP[dishId];
  if (!dish) return;
  ctx.fillStyle = dish.plateColor;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 11, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,25,15,0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = dish.accentColor;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, 7.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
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
  isNight: boolean,
  alpha = 1,
  hideStatusBadges = false,
  buffetStock = 8
) {
  const { sx, sy } = tileToIso(item.tx, item.ty);
  ctx.save();
  ctx.globalAlpha = alpha;

  if (isSelected) {
    drawDiamond(ctx, sx, sy, TILE_W, TILE_H, 'rgba(255, 214, 102, 0.35)', '#F4A261');
  }

  const cy = sy + TILE_H / 2;

  // Soft 2.5D ambient ground contact shadow
  ctx.fillStyle = 'rgba(28, 16, 8, 0.15)';
  ctx.beginPath();
  ctx.ellipse(sx, cy + 5, 26, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden facing direction arrow when selected or previewing placement
  if (isSelected || alpha < 0.99) {
    const dirs: Array<[number, number]> = [
      [17, 9],   // 0: SE
      [-17, 9],  // 1: SW
      [-17, -9], // 2: NW
      [17, -9],  // 3: NE
    ];
    const [dx, dy] = dirs[(item.rot ?? 0) % 4];
    const ax = sx + dx;
    const ay = cy + dy;
    const angle = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -4.5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const flipped = (item.rot ?? 0) % 2 === 1;
  ctx.save();
  if (flipped) {
    ctx.translate(sx, 0);
    ctx.scale(-1, 1);
    ctx.translate(-sx, 0);
  }

  switch (item.defId) {
    case 'wok_stove': {
      drawIsoBox(ctx, sx, sy + 4, 58, 29, 26, '#D8DEE6', '#9FAAB7', '#7F8B99');
      const cooking = Boolean(item.cookingOrderId);
      ctx.fillStyle = '#2B2D31';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 22, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#555A64';
      ctx.lineWidth = 1.5;
      ctx.stroke();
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
      ctx.fillStyle = '#3B3D42';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 21, 19, 10, 0, 0, Math.PI * 2);
      ctx.fill();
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
      drawIsoBox(ctx, sx, sy - 6, 52, 26, 5, '#4A90D9', '#3474B8', '#285D96');
      ctx.fillStyle = '#D93829';
      ctx.fillRect(sx - 11, cy - 22, 4, 7);
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(sx + 7, cy - 20, 6, 5);
      if (item.servedDishId) {
        drawPlatedDish(ctx, sx, cy - 19, item.servedDishId);
      } else if (item.dirty) {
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
      ctx.fillStyle = '#4B2E1E';
      ctx.beginPath();
      ctx.ellipse(sx, cy + 5, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(sx - 3.5, cy - 15, 7, 20);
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
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx - 9, cy + 4);
      ctx.lineTo(sx - 8, cy - 7);
      ctx.moveTo(sx + 9, cy + 4);
      ctx.lineTo(sx + 8, cy - 7);
      ctx.stroke();
      drawIsoBox(ctx, sx, sy + 2, 24, 12, 4, '#E03E36', '#B92822', '#991B1B');
      const backX = sx - 8;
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
      ctx.fillStyle = '#8B5A3C';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 8, 12, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5C3720';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, cy - 16, 10, Math.PI, 0);
      ctx.stroke();
      break;
    }

    case 'toilet': {
      drawIsoBox(ctx, sx, sy + 4, 58, 29, 52, '#E8F3EE', '#7FB3A5', '#5B9385');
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
      ctx.fillStyle = '#1E4638';
      drawRoundedRect(ctx, sx - 20, cy - 58, 40, 13, 4);
      ctx.fill();
      ctx.save();
      if (flipped) {
        ctx.translate(sx, 0);
        ctx.scale(-1, 1);
        ctx.translate(-sx, 0);
      }
      ctx.fillStyle = '#FFF4D6';
      ctx.font = '700 7.5px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🚻 TANDAS', sx, cy - 49);
      ctx.restore();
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
      drawDiamond(ctx, sx, sy - 7, 42, 20, '#5A9E7D', 'rgba(30,50,35,0.25)');
      break;
    }

    case 'stand_fan': {
      ctx.fillStyle = '#2B7A78';
      ctx.beginPath();
      ctx.ellipse(sx, cy + 4, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#DEF2F1';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(sx, cy + 2);
      ctx.lineTo(sx, cy - 30);
      ctx.stroke();
      ctx.fillStyle = 'rgba(222,242,241,0.5)';
      ctx.strokeStyle = '#2B7A78';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, cy - 32, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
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
      ctx.fillStyle = '#2D7A4D';
      ctx.beginPath();
      ctx.arc(sx - 6, cy - 22, 11, 0, Math.PI * 2);
      ctx.arc(sx + 7, cy - 24, 10, 0, Math.PI * 2);
      ctx.arc(sx, cy - 30, 12, 0, Math.PI * 2);
      ctx.fill();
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
      drawIsoBox(ctx, sx, sy + 4, 50, 25, 16, '#4A4E57', '#2F3238', '#222429');
      if (isNight || isBolaEvent) {
        ctx.save();
        ctx.shadowColor = '#4ADE80';
        ctx.shadowBlur = isNight ? 18 : 10;
        ctx.fillStyle = '#1B1E24';
        drawRoundedRect(ctx, sx - 25, cy - 52, 50, 32, 4);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = '#1B1E24';
        drawRoundedRect(ctx, sx - 25, cy - 52, 50, 32, 4);
        ctx.fill();
      }
      ctx.strokeStyle = isBolaEvent ? '#FFE066' : '#525866';
      ctx.lineWidth = isBolaEvent ? 2.5 : 1.5;
      ctx.stroke();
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
      ctx.fillStyle = '#3B3D42';
      ctx.fillRect(sx - 2.5, cy - 32, 5, 34);
      const glow = 0.85 + Math.sin(nowSec * 4) * 0.15;
      ctx.save();
      ctx.shadowColor = '#FF9F1C';
      ctx.shadowBlur = (isNight ? 24 : 12) * glow;
      ctx.fillStyle = '#B91C1C';
      drawRoundedRect(ctx, sx - 22, cy - 52, 44, 24, 6);
      ctx.fill();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (flipped) {
        ctx.translate(sx, 0);
        ctx.scale(-1, 1);
        ctx.translate(-sx, 0);
      }
      ctx.fillStyle = '#FFF4C2';
      ctx.font = '700 10px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('24 JAM', sx, cy - 37);
      ctx.restore();
      break;
    }

    case 'cashier_cat': {
      drawIsoBox(ctx, sx, sy + 4, 58, 29, 24, '#C88D55', '#7C4B27', '#5E361A');
      drawIsoBox(ctx, sx - 8, sy - 19, 20, 10, 9, '#495057', '#343A40', '#212529');
      const catX = sx + 10;
      const catY = cy - 26;
      ctx.fillStyle = '#F7C948';
      ctx.beginPath();
      ctx.arc(catX, catY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(catX, catY - 7, 5.5, 0, Math.PI * 2);
      ctx.fill();
      const waveY = Math.sin(nowSec * 6) * 3;
      ctx.strokeStyle = '#E09F1F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(catX + 4, catY - 2);
      ctx.lineTo(catX + 8, catY - 9 + waveY);
      ctx.stroke();
      ctx.strokeStyle = '#D92D20';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(catX - 5, catY - 2);
      ctx.lineTo(catX + 5, catY - 2);
      ctx.stroke();
      break;
    }

    case 'satay_grill': {
      drawIsoBox(ctx, sx, sy + 5, 62, 26, 22, '#52525B', '#3F3F46', '#27272A');
      // Glowing charcoal ember bed
      const glow = 0.8 + Math.sin(nowSec * 14) * 0.2;
      ctx.fillStyle = item.cookingOrderId ? `rgba(255, 92, 26, ${glow})` : '#9A3412';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 18, 20, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Satay skewers lined up
      for (let i = -12; i <= 12; i += 6) {
        ctx.strokeStyle = '#EAB308';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx + i - 3, cy - 14);
        ctx.lineTo(sx + i + 4, cy - 23);
        ctx.stroke();
        ctx.fillStyle = '#B45309';
        ctx.beginPath();
        ctx.arc(sx + i + 1, cy - 19, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (item.readyDishId) {
        drawPlatedDish(ctx, sx, cy - 27, item.readyDishId);
      }
      break;
    }

    case 'tandoori_oven': {
      drawIsoBox(ctx, sx, sy + 4, 56, 28, 28, '#D97706', '#B45309', '#92400E');
      // Terracotta dome mouth
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 24, 14, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const firePulse = item.cookingOrderId ? 1 + Math.sin(nowSec * 16) * 0.15 : 0.7;
      ctx.fillStyle = item.cookingOrderId ? '#FB923C' : '#EA580C';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 24, 9 * firePulse, 4.8 * firePulse, 0, 0, Math.PI * 2);
      ctx.fill();
      // Copper trim ring
      ctx.strokeStyle = '#FCD34D';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(sx, cy - 24, 15, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (item.readyDishId) {
        drawPlatedDish(ctx, sx, cy - 30, item.readyDishId);
      }
      break;
    }

    case 'vip_table': {
      // Teakwood legs
      ctx.strokeStyle = '#3E2212';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(sx - 15, cy - 8);
      ctx.lineTo(sx - 15, cy + 7);
      ctx.moveTo(sx + 15, cy - 8);
      ctx.lineTo(sx + 15, cy + 7);
      ctx.moveTo(sx, cy - 1);
      ctx.lineTo(sx, cy + 13);
      ctx.stroke();
      // Rich teakwood tabletop with gold rim
      drawIsoBox(ctx, sx, sy - 6, 56, 28, 7, '#6D3D22', '#4E2A16', '#3B1F10', '#D9A441');
      // Batik center runner
      drawDiamond(ctx, sx, sy - 11, 24, 12, '#881337', '#FBBF24');
      if (item.servedDishId) {
        drawPlatedDish(ctx, sx, cy - 14, item.servedDishId);
      } else if (item.dirty) {
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.ellipse(sx - 4, cy - 12, 8, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#92400E';
        ctx.beginPath();
        ctx.arc(sx + 4, cy - 11, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'rattan_chair': {
      // Woven rattan chair
      ctx.strokeStyle = '#7C4D25';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sx - 9, cy - 2);
      ctx.lineTo(sx - 9, cy + 8);
      ctx.moveTo(sx + 9, cy - 2);
      ctx.lineTo(sx + 9, cy + 8);
      ctx.stroke();
      drawIsoBox(ctx, sx, sy - 2, 28, 14, 5, '#E2B679', '#B98245', '#966430');
      // Cushion
      ctx.fillStyle = '#C83E37';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 7, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Rounded rattan backrest
      ctx.strokeStyle = '#C68E4E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, cy - 13, 10, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      break;
    }

    case 'milo_dispenser': {
      drawIsoBox(ctx, sx, sy + 4, 48, 24, 20, '#E2E8F0', '#0E7C42', '#09582E');
      // Transparent Milo tank
      drawIsoBox(ctx, sx, sy - 16, 30, 15, 22, '#6B3E26', '#4A2817', '#381D10', '#A7F3D0');
      // Milo green lid + glowing LED
      drawDiamond(ctx, sx, sy - 39, 32, 16, '#15803D', '#FEF08A');
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.arc(sx + 10, cy - 14, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      if (flipped) {
        ctx.translate(sx, 0);
        ctx.scale(-1, 1);
        ctx.translate(-sx, 0);
      }
      ctx.fillStyle = '#FEF08A';
      ctx.font = '700 7px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MILO', sx, cy - 23);
      ctx.restore();
      break;
    }

    case 'robot_mop': {
      const hover = Math.sin(nowSec * 4.5) * 1.8;
      // Shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.ellipse(sx, cy + 5, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Sleek disc body
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.ellipse(sx, cy + 1 + hover, 15, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 3 + hover, 15, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#06B6D4';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Pulsing turquoise LED ring
      const pulse = 0.65 + Math.sin(nowSec * 7) * 0.35;
      ctx.fillStyle = `rgba(6, 182, 212, ${pulse})`;
      ctx.beginPath();
      ctx.ellipse(sx, cy - 3 + hover, 6, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'milo_tower': {
      // Wooden display pedestal
      drawIsoBox(ctx, sx, sy + 4, 42, 21, 12, '#B67B44', '#855329', '#673E1C');
      // Pyramid of vintage green Milo tins (3 bottom, 2 mid, 1 top)
      const tins = [
        { dx: -10, dy: -16 },
        { dx: 0, dy: -13 },
        { dx: 10, dy: -16 },
        { dx: -5, dy: -26 },
        { dx: 5, dy: -26 },
        { dx: 0, dy: -36 },
      ];
      for (const t of tins) {
        ctx.fillStyle = '#15803D';
        ctx.fillRect(sx + t.dx - 4.5, cy + t.dy - 9, 9, 10);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(sx + t.dx - 4.5, cy + t.dy - 5, 9, 2.5);
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.ellipse(sx + t.dx, cy + t.dy - 9, 4.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'congkak_corner': {
      // Low kopi wooden table
      drawIsoBox(ctx, sx, sy + 4, 52, 26, 14, '#C58B52', '#8D5B2F', '#6B4220');
      // Boat-shaped Congkak board
      ctx.fillStyle = '#5C2C16';
      ctx.beginPath();
      ctx.ellipse(sx, cy - 12, 19, 6.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Colorful marble pits
      const pitColors = ['#38BDF8', '#F43F5E', '#A3E635', '#FBBF24'];
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = pitColors[Math.abs(i) % pitColors.length];
        ctx.beginPath();
        ctx.arc(sx + i * 5.2, cy - 12 - i * 1.8, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'air_balang': {
      // Bazar Ramadan folding stall table with red skirt
      drawIsoBox(ctx, sx, sy + 4, 60, 30, 22, '#FEF3C7', '#DC2626', '#991B1B');
      // 3 colorful transparent drink jars (Bandung pink, Sirap red, Milo brown)
      const jars = [
        { dx: -13, color: '#F472B6', lid: '#EC4899' },
        { dx: 0, color: '#F59E0B', lid: '#D97706' },
        { dx: 13, color: '#38BDF8', lid: '#0284C7' },
      ];
      for (const j of jars) {
        ctx.fillStyle = j.color;
        ctx.fillRect(sx + j.dx - 5.5, cy - 38, 11, 17);
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx + j.dx - 5.5, cy - 38, 11, 17);
        ctx.fillStyle = j.lid;
        ctx.beginPath();
        ctx.ellipse(sx + j.dx, cy - 38, 6, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'teh_tarik_statue': {
      drawIsoBox(ctx, sx, sy + 4, 46, 23, 14, '#B45309', '#78350F', '#451A03', '#FDE047');
      const glow = 0.75 + Math.sin(nowSec * 5) * 0.25;
      ctx.fillStyle = `rgba(250, 204, 21, ${glow * 0.35})`;
      ctx.beginPath();
      ctx.arc(sx, cy - 30, 18, 0, Math.PI * 2);
      ctx.fill();
      // Golden Teh Tarik mugs pouring arc
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(sx - 9, cy - 30, 10, 14);
      ctx.fillRect(sx + 2, cy - 44, 9, 11);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx + 2, cy - 38);
      ctx.quadraticCurveTo(sx - 5, cy - 38, sx - 4, cy - 26);
      ctx.stroke();
      break;
    }

    case 'golden_trophy': {
      drawIsoBox(ctx, sx, sy + 4, 44, 22, 12, '#78350F', '#451A03', '#292524', '#FACC15');
      // Radiant golden cup
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(sx, cy - 30, 11, 0, Math.PI);
      ctx.fill();
      ctx.fillRect(sx - 11, cy - 40, 22, 10);
      ctx.fillRect(sx - 3, cy - 20, 6, 9);
      ctx.fillRect(sx - 9, cy - 13, 18, 4);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx - 11, cy - 34, 4.5, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx + 11, cy - 34, 4.5, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      break;
    }

    case 'piala_juara': {
      drawIsoBox(ctx, sx, sy + 4, 42, 21, 12, '#065F46', '#047857', '#064E3B', '#FACC15');
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(sx, cy - 31, 10, 0, Math.PI);
      ctx.fill();
      ctx.fillRect(sx - 10, cy - 41, 20, 10);
      ctx.fillRect(sx - 2.5, cy - 21, 5, 9);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(sx - 7, cy - 36, 14, 3);
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(sx - 7, cy - 39, 7, 3);
      break;
    }

    case 'sultan_booth': {
      // Royal velvet & gold Empayar Mamak booth
      drawIsoBox(ctx, sx, sy + 4, 62, 31, 12, '#991B1B', '#7F1D1D', '#450A0A', '#FACC15');
      drawIsoBox(ctx, sx, sy - 8, 56, 26, 18, '#B91C1C', '#7F1D1D', '#581C87', '#FDE047');
      // Gold crown emblem on backrest
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(sx - 8, cy - 28);
      ctx.lineTo(sx - 6, cy - 36);
      ctx.lineTo(sx, cy - 31);
      ctx.lineTo(sx + 6, cy - 36);
      ctx.lineTo(sx + 8, cy - 28);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'buffet_counter': {
      // Stainless steel Nasi Kandar Lauk Campur self-serve counter
      drawIsoBox(ctx, sx, sy + 4, 60, 30, 18, '#E2E8F0', '#94A3B8', '#64748B', '#475569');
      // 4 colorful hot lauk trays (Ayam Goreng, Sotong Sambal, Telur Masin, Kubis)
      const trayColors =
        buffetStock > 0
          ? ['#D97706', '#DC2626', '#EAB308', '#16A34A']
          : ['#94A3B8', '#94A3B8', '#94A3B8', '#94A3B8'];
      const trayOffsets: Array<[number, number]> = [
        [-11, -21],
        [3, -24],
        [-3, -15],
        [11, -18],
      ];
      trayOffsets.forEach(([ox, oy], idx) => {
        ctx.fillStyle = '#475569';
        drawRoundedRect(ctx, sx + ox - 6, cy + oy - 4, 12, 8, 2);
        ctx.fill();
        ctx.fillStyle = trayColors[idx];
        drawRoundedRect(ctx, sx + ox - 4.5, cy + oy - 2.5, 9, 5, 1.5);
        ctx.fill();
      });
      // Glass sneeze-guard canopy
      ctx.fillStyle = 'rgba(224, 242, 254, 0.38)';
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.lineWidth = 1.2;
      drawRoundedRect(ctx, sx - 20, cy - 38, 40, 13, 3);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'radio_mamak': {
      // Vintage wooden tabletop Mamak radio
      drawIsoBox(ctx, sx, sy + 4, 42, 21, 10, '#A16207', '#854D0E', '#713F12');
      drawIsoBox(ctx, sx, sy - 6, 32, 16, 14, '#B45309', '#92400E', '#78350F', '#FDE68A');
      // Glowing amber tuning dial
      ctx.fillStyle = '#FEF08A';
      drawRoundedRect(ctx, sx - 9, cy - 23, 18, 5, 2);
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(sx - 2 + Math.sin(nowSec * 1.5) * 4, cy - 23, 1.8, 5);
      // Chrome antenna
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx + 8, cy - 27);
      ctx.lineTo(sx + 16, cy - 42);
      ctx.stroke();
      // Gently floating musical note
      const noteY = cy - 36 - ((nowSec * 14) % 14);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♪', sx - 2 + Math.sin(nowSec * 3) * 4, noteY);
      break;
    }
  }
  ctx.restore();

  // Kaunter Lauk Campur live stock / refill badge
  if (!hideStatusBadges && item.defId === 'buffet_counter') {
    const empty = buffetStock <= 0;
    const pulse = empty ? 1 + Math.sin(nowSec * 6.5) * 0.08 : 1;
    ctx.save();
    ctx.translate(sx, cy - 50);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = empty ? 'rgba(220, 38, 38, 0.94)' : 'rgba(22, 101, 52, 0.9)';
    drawRoundedRect(ctx, -28, -9, 56, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#FEFCE8';
    ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(empty ? '🔄 REFILL' : `🍛 ${buffetStock}/8`, 0, 2);
    ctx.restore();
  }

  // Cooking progress bar + interactive "TAP!" badge
  if (!hideStatusBadges && isStove(item.defId) && item.cookingOrderId) {
    const pct = Math.max(0, Math.min(1, item.cookProgress ?? 0));
    const bx = sx - 20;
    const by = cy - 52;
    ctx.fillStyle = 'rgba(30,20,14,0.8)';
    drawRoundedRect(ctx, bx, by, 40, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#FF9F43';
    drawRoundedRect(ctx, bx + 1, by + 1, 38 * pct, 5, 2.5);
    ctx.fill();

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
  if (
    !hideStatusBadges &&
    ((isTable(item.defId) && item.dirty) ||
      (item.defId === 'toilet' && (item.dirtLevel ?? 0) >= 25 && !item.occupiedBy))
  ) {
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

  // "Boss, Kira!" quick-tap bill badge
  if (!hideStatusBadges && isTable(item.defId) && item.billReady) {
    const bob = Math.sin(nowSec * 8) * 2.5;
    const py = item.dirty ? cy - 56 + bob : cy - 40 + bob;
    ctx.fillStyle = '#D97706';
    drawRoundedRect(ctx, sx - 28, py - 8, 56, 15, 7);
    ctx.fill();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🧮 KIRA +${item.billAmount ?? 5}`, sx, py + 2.5);
  }

  // Rising animated steam wisps over cooking stoves & Teh Tarik stations
  if (
    item.defId === 'teh_station' ||
    ((item.defId === 'wok_stove' ||
      item.defId === 'roti_griddle' ||
      item.defId === 'satay_grill' ||
      item.defId === 'tandoori_oven') &&
      Boolean(item.cookingOrderId))
  ) {
    for (let s = 0; s < 3; s++) {
      const phase = (nowSec * 0.75 + s * 0.33 + (item.tx + item.ty) * 0.17) % 1;
      const puffX = sx + Math.sin(nowSec * 2.4 + s * 2.1) * 5;
      const puffY = cy - 28 - phase * 22;
      const puffR = 3 + phase * 4.5;
      ctx.fillStyle = `rgba(255, 250, 240, ${(1 - phase) * 0.36})`;
      ctx.beginPath();
      ctx.arc(puffX, puffY, puffR, 0, Math.PI * 2);
      ctx.fill();
    }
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
    outfit?: StaffOutfitId;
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

  if (opts.selected) {
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 2, 16, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(38,24,14,0.22)';
  ctx.beginPath();
  ctx.ellipse(sx, baseY + 2, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts.turbo) {
    ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
    ctx.beginPath();
    ctx.ellipse(sx, baseY, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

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

  // Outfit-aware torso
  const torsoColor =
    opts.outfit === 'kopitiam'
      ? '#F6EFE0'
      : opts.outfit === 'batik'
        ? '#6D28D9'
        : opts.outfit === 'harimau'
          ? '#FACC15'
          : opts.shirt;
  ctx.fillStyle = torsoColor;
  drawRoundedRect(ctx, sx - 9, baseY - 23 - bob, 18, 16, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,20,14,0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (opts.isStaff) {
    if (opts.outfit === 'kopitiam') {
      // Jade green retro collar & apron
      ctx.fillStyle = '#1D6F5A';
      ctx.fillRect(sx - 6, baseY - 22 - bob, 12, 3);
      ctx.fillRect(sx - 5, baseY - 17 - bob, 10, 9);
    } else if (opts.outfit === 'batik') {
      // Gold & magenta Batik floral dots
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(sx - 4, baseY - 18 - bob, 1.5, 0, Math.PI * 2);
      ctx.arc(sx + 4, baseY - 15 - bob, 1.5, 0, Math.PI * 2);
      ctx.arc(sx, baseY - 12 - bob, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(sx + 3.5, baseY - 19 - bob, 1.3, 0, Math.PI * 2);
      ctx.arc(sx - 3.5, baseY - 12 - bob, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (opts.outfit === 'harimau') {
      // Harimau Malaya bold black stripes
      ctx.fillStyle = '#18181B';
      ctx.fillRect(sx - 6, baseY - 22 - bob, 2.5, 14);
      ctx.fillRect(sx - 1.2, baseY - 22 - bob, 2.5, 14);
      ctx.fillRect(sx + 3.5, baseY - 22 - bob, 2.5, 14);
    } else {
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(sx - 5.5, baseY - 19 - bob, 11, 11);
    }
  }

  ctx.fillStyle = opts.skin;
  ctx.beginPath();
  ctx.arc(sx, baseY - 30 - bob, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,20,14,0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = opts.hair;
  ctx.beginPath();
  ctx.arc(sx, baseY - 32 - bob, 8.2, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = '#1E1A18';
  ctx.beginPath();
  ctx.arc(sx - 3, baseY - 29.5 - bob, 1.3, 0, Math.PI * 2);
  ctx.arc(sx + 3, baseY - 29.5 - bob, 1.3, 0, Math.PI * 2);
  ctx.fill();

  if (opts.role === 'chef') {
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

  if (opts.carryingDishId) {
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.ellipse(sx + 10, baseY - 22 - bob, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawPlatedDish(ctx, sx + 10, baseY - 24 - bob, opts.carryingDishId);
  }

  if (opts.isVip) {
    ctx.fillStyle = '#FFD166';
    ctx.font = '700 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👑', sx, baseY - 42 - bob);
  }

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

  if (opts.bubbleText) {
    const label = opts.bubbleEmoji ? `${opts.bubbleEmoji} ${opts.bubbleText}` : opts.bubbleText;
    drawSpeechBubble(ctx, sx, baseY - 68 - bob, label);
  }

  ctx.restore();
}

function drawTilamOyen(ctx: CanvasRenderingContext2D, gridSize: number) {
  const { sx, sy } = tileToIso(0, Math.max(1, gridSize - 2));
  const cy = sy + TILE_H / 2;
  ctx.save();
  // Cozy crimson & gold embroidered cat cushion
  ctx.fillStyle = '#991B1B';
  ctx.beginPath();
  ctx.ellipse(sx, cy + 2, 18, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.ellipse(sx, cy + 1, 13, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTapauRider(
  ctx: CanvasRenderingContext2D,
  order: TapauOrder,
  gridSize: number,
  nowSec: number
) {
  const rx = gridSize - 1.1;
  const ry = gridSize + 0.55;
  const { sx, sy } = tileToIso(rx, ry);
  const cy = sy + TILE_H / 2;
  const bob = Math.sin(nowSec * 6.5) * 2;

  ctx.save();
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, cy + 4, 17, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Parked motorbike + colored delivery thermal bag
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(sx - 9, cy + 2, 4.5, 0, Math.PI * 2);
  ctx.arc(sx + 8, cy - 2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Thermal delivery box
  drawIsoBox(ctx, sx - 9, cy - 11, 18, 9, 13, order.color, order.color, '#111827');
  // Rider jacket & helmet
  ctx.fillStyle = order.color;
  drawRoundedRect(ctx, sx + 1, cy - 24, 13, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(sx + 7, cy - 30, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(sx + 3, cy - 31.5, 6, 3);

  // Pulsing "🛵 TAPAU!" action badge
  ctx.fillStyle = order.color;
  drawRoundedRect(ctx, sx - 28, cy - 52 + bob, 58, 16, 8);
  ctx.fill();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🛵 TAPAU ${order.packsDone}/${order.packsNeeded}`, sx + 1, cy - 41.5 + bob);
  ctx.restore();
}

function drawBusker(
  ctx: CanvasRenderingContext2D,
  busker: BuskerState,
  selected: boolean,
  nowSec: number
) {
  const { sx, sy } = tileToIso(busker.x, busker.y);
  const baseY = sy + TILE_H / 2 + 2;
  const sway = busker.musicTimer > 0 ? Math.sin(busker.animPhase) * 2.5 : 0;

  ctx.save();
  if (selected) {
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 2, 16, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(sx, baseY + 2, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mini street amp box next to busker
  drawIsoBox(ctx, sx - 16, baseY - 2, 14, 7, 11, '#334155', '#1E293B', '#0F172A');

  // Musician legs & denim jacket
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(sx - 3, baseY - 8);
  ctx.lineTo(sx - 4, baseY);
  ctx.moveTo(sx + 3, baseY - 8);
  ctx.lineTo(sx + 4, baseY);
  ctx.stroke();

  ctx.fillStyle = '#3B82F6';
  drawRoundedRect(ctx, sx - 8 + sway * 0.4, baseY - 23, 16, 15, 5);
  ctx.fill();

  // Head + cool beanie
  ctx.fillStyle = '#C98E5E';
  ctx.beginPath();
  ctx.arc(sx + sway * 0.6, baseY - 30, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.arc(sx + sway * 0.6, baseY - 33, 8, Math.PI, 0);
  ctx.fill();

  // Acoustic wooden guitar across torso!
  ctx.save();
  ctx.translate(sx + 3 + sway * 0.5, baseY - 15);
  ctx.rotate(-0.35 + sway * 0.04);
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.ellipse(-2, 0, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.arc(-1, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(15, 0);
  ctx.stroke();
  ctx.restore();

  // Interactive prompt badge
  if (busker.musicTimer <= 0) {
    const bob = Math.sin(nowSec * 5.5) * 2;
    ctx.fillStyle = 'rgba(30, 64, 175, 0.94)';
    drawRoundedRect(ctx, sx - 28, baseY - 56 + bob, 56, 15, 7);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎸 TIP RM 10', sx, baseY - 46 + bob);
  } else if (busker.bubbleText) {
    drawSpeechBubble(ctx, sx, baseY - 64, busker.bubbleText);
  }
  ctx.restore();
}

function drawFuseBox(ctx: CanvasRenderingContext2D, gridSize: number, nowSec: number) {
  const anchor = tileToIso(0, Math.min(2, gridSize - 1));
  const fx = anchor.sx + 2;
  const fy = anchor.sy - 52;
  const blink = Math.sin(nowSec * 12) > 0;

  ctx.save();
  // Glowing spotlight halo around fuse box during blackout
  const g = ctx.createRadialGradient(fx, fy, 4, fx, fy, 36);
  g.addColorStop(0, blink ? 'rgba(250, 204, 21, 0.85)' : 'rgba(239, 68, 68, 0.75)');
  g.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(fx, fy, 36, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, fx - 12, fy - 14, 24, 26, 4);
  ctx.fill();
  ctx.strokeStyle = blink ? '#FACC15' : '#EF4444';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.font = '700 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('⚡', fx, fy - 1);

  ctx.fillStyle = '#DC2626';
  drawRoundedRect(ctx, fx - 26, fy - 32, 52, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('⚡ FIX TNB!', fx, fy - 24.5);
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
  nowMs: number,
  shopClosed = false
) {
  const nowSec = nowMs / 1000;
  const theme = FLOOR_THEME_MAP[state.floorTheme] ?? FLOOR_THEME_MAP.kopitiam_jade;
  const day = getDayPhaseInfo(state.timeOfDay);
  const isBlackout = Boolean(state.blackout);

  // 1. Dynamic Malaysian Day/Night Street Backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (isBlackout) {
    bgGrad.addColorStop(0, '#070912');
    bgGrad.addColorStop(1, '#04050B');
  } else if (state.activeEvent?.type === 'hujan_lebat') {
    bgGrad.addColorStop(0, '#1D2E3D');
    bgGrad.addColorStop(1, '#121D27');
  } else if (state.feverTimer > 0) {
    bgGrad.addColorStop(0, '#4E2510');
    bgGrad.addColorStop(1, '#291208');
  } else if (day.phase === 'pagi') {
    bgGrad.addColorStop(0, '#583A28');
    bgGrad.addColorStop(1, '#312017');
  } else if (day.phase === 'tengah_hari') {
    bgGrad.addColorStop(0, '#453023');
    bgGrad.addColorStop(1, '#2A1D15');
  } else if (day.phase === 'malam') {
    bgGrad.addColorStop(0, '#1F253A');
    bgGrad.addColorStop(1, '#131724');
  } else {
    bgGrad.addColorStop(0, '#121728');
    bgGrad.addColorStop(1, '#090C16');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  if (!isBlackout) {
    const glowGrad = ctx.createRadialGradient(
      width / 2 + camera.x,
      height / 2 + camera.y,
      30,
      width / 2 + camera.x,
      height / 2 + camera.y,
      Math.max(width, height) * 0.62
    );
    glowGrad.addColorStop(
      0,
      state.feverTimer > 0
        ? 'rgba(255, 196, 77, 0.30)'
        : day.isNight
        ? 'rgba(255, 186, 94, 0.22)'
        : 'rgba(244, 192, 128, 0.16)'
    );
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // Transform into isometric camera space
  ctx.save();
  const originX = width / 2 + camera.x;
  const originY = height / 2 - (state.gridSize * TILE_H * camera.zoom) / 2 + 44 * camera.zoom + camera.y;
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

  const isFloor2 = state.activeFloor === 2 && state.floor2Unlocked;
  const activeFurniture = isFloor2 ? (state.furnitureFloor2 ?? []) : state.furniture;

  // 2b. Malaysian Neighbour Shoplots (Kedai Runcit & Gunting Rambut) on Ground Floor!
  if (!isFloor2) {
    drawMalaysianNeighbours(ctx, state.gridSize, day.isNight || isBlackout, nowSec);
  }

  // 3. Back Walls + Signboard + DBKL Gred Plaque
  const prestigePrefix = (state.prestigeLevel ?? 0) > 0 ? `👑${state.prestigeLevel}★ ` : '';
  drawBackWalls(
    ctx,
    state.gridSize,
    isFloor2 ? '#1E293B' : theme.wallTop,
    isFloor2 ? '#0F172A' : theme.wallBottom,
    isFloor2 ? `${prestigePrefix}${state.shopName} · 2F VIP` : `${prestigePrefix}${state.shopName}`,
    state.hygieneGrade,
    nowSec,
    state.feverTimer > 0 || (state.prestigeLevel ?? 0) > 0,
    day.isNight && !isBlackout
  );

  // 3b. Wall-mounted Festival Decor (Merdeka Jalur Gemilang Bunting / CNY Lanterns)
  if (state.activeFestival && state.activeFestival !== 'none') {
    drawFestivalWallDecor(ctx, state.gridSize, state.activeFestival, nowSec, day.isNight && !isBlackout);
  }

  // 4. Checkered Kopitiam Floor Tiles (or warm timber rooftop deck on 2F!)
  for (let ty = 0; ty < state.gridSize; ty++) {
    for (let tx = 0; tx < state.gridSize; tx++) {
      const p = tileToIso(tx, ty);
      const isEven = (tx + ty) % 2 === 0;
      const stroke = buildMode.active ? 'rgba(65, 45, 30, 0.24)' : 'rgba(65, 45, 30, 0.09)';
      const colA = isFloor2 ? '#8B5E3C' : theme.tileA;
      const colB = isFloor2 ? '#7A5032' : theme.tileB;
      drawDiamond(ctx, p.sx, p.sy, TILE_W, TILE_H, isEven ? colA : colB, stroke);
    }
  }

  // Adopted Oyen's cozy Tilam Oyen Cat Bed!
  if (!isFloor2 && state.oyenAdopted) {
    drawTilamOyen(ctx, state.gridSize);
  }

  // 5. Asphalt Street + Kaki Lima Sidewalk (1F only)
  if (!isFloor2) {
    drawRoadAndKakiLima(
      ctx,
      state.gridSize,
      state.kakiLimaUnlocked,
      buildMode.active,
      day.isNight || isBlackout,
      shopClosed || buildMode.active
    );

    // 5b. Ground-level Festival Decor (Deepavali Kolam / Ramadan Pelita / CNY Lion Dance)
    if (state.activeFestival && state.activeFestival !== 'none') {
      drawFestivalGroundDecor(ctx, state.gridSize, state.activeFestival, nowSec, day.isNight && !isBlackout);
    }
  }

  // 6. Build Mode Ghost Tile Preview
  if (buildMode.active && buildMode.hoverTile && buildMode.selectedDefId) {
    const { tx, ty } = buildMode.hoverTile;
    const maxY = !isFloor2 && state.kakiLimaUnlocked ? state.gridSize + 1 : state.gridSize;
    if (tx >= 0 && ty >= 0 && tx < state.gridSize && ty < maxY) {
      const check = isFloor2
        ? { ok: !activeFurniture.some((f) => f.tx === tx && f.ty === ty && f.uid !== buildMode.movingUid) }
        : canPlaceFurnitureAt(state, buildMode.selectedDefId, tx, ty, buildMode.movingUid);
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
      drawFurnitureItem(ctx, ghost, nowSec, false, false, day.isNight, 0.7);
    }
  }

  // 7. Depth-sorted render queue
  type Drawable = { depth: number; draw: () => void };
  const drawables: Drawable[] = [];
  const isBolaEvent = state.activeEvent?.type === 'bola_match';

  for (const f of activeFurniture) {
    if (buildMode.movingUid === f.uid) continue;
    const isSel = selected?.kind === 'furniture' && selected.uid === f.uid;
    drawables.push({
      depth: f.tx + f.ty + 0.1,
      draw: () =>
        drawFurnitureItem(
          ctx,
          f,
          nowSec,
          isSel,
          isBolaEvent,
          day.isNight && !isBlackout,
          1,
          buildMode.active,
          state.buffetStock ?? 8
        ),
    });
  }

  // Hide 1F people, speech bubbles & clutter while decorating in Build Mode (or when viewing 2F!)
  if (!isFloor2 && !buildMode.active) {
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
            outfit: s.outfit,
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

    if (state.oyen) {
      const oyen = state.oyen;
      drawables.push({
        depth: oyen.x + oyen.y + 0.42,
        draw: () => drawOyenCat(ctx, oyen, selected?.kind === 'oyen', nowSec),
      });
    }

    if (state.busker) {
      const busker = state.busker;
      drawables.push({
        depth: busker.x + busker.y + 0.43,
        draw: () => drawBusker(ctx, busker, selected?.kind === 'busker', nowSec),
      });
    }

    if (state.tapauOrder) {
      const order = state.tapauOrder;
      drawables.push({
        depth: state.gridSize * 2 + 0.5,
        draw: () => drawTapauRider(ctx, order, state.gridSize, nowSec),
      });
    }

    if (state.inspector && state.inspector.phase !== 'warning') {
      const insp = state.inspector;
      drawables.push({
        depth: insp.x + insp.y + 0.44,
        draw: () => drawInspector(ctx, insp),
      });
    }

    for (const cr of state.crates) {
      const ing = INGREDIENTS[cr.ingredientId];
      drawables.push({
        depth: cr.x + cr.y + 0.45,
        draw: () => {
          const p = tileToIso(cr.x, cr.y);
          const bob = Math.sin(cr.bobPhase) * 4;
          const cx = p.sx;
          const cy = p.sy + TILE_H / 2 - 12 + bob;
          ctx.fillStyle = 'rgba(255, 224, 102, 0.38)';
          ctx.beginPath();
          ctx.arc(cx, cy, 16, 0, Math.PI * 2);
          ctx.fill();
          drawIsoBox(ctx, cx, cy + 5, 22, 11, 11, '#E8B059', '#C07D2D', '#995D1C');
          ctx.font = '13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ing?.emoji ?? '📦', cx, cy - 8);
        },
      });
    }
  }

  drawables.sort((a, b) => a.depth - b.depth);
  for (const d of drawables) d.draw();

  if (!isFloor2) {
    // 8. Kaki Lima String Lights & Striped Rain Canopy
    drawKakiLimaOverhead(
      ctx,
      state.gridSize,
      state.kakiLimaUnlocked,
      state.canopyUnlocked,
      day.isNight && !isBlackout,
      nowSec
    );

    if (!buildMode.active) {
      // 9. Passing Malaysian Street Traffic
      drawStreetVehicles(ctx, state.vehicles, state.gridSize, day.isNight || isBlackout);

      // 9b. v5 Street Encounters (Double-Park Myvi, Convoy Bikes, Peddlers & Buzzing Lalat)
      drawV5StreetAndFlies(ctx, state, nowSec, day.isNight || isBlackout);
    }
  }

  // 10. TNB Blackout Customer Phone Flashlights & Blinking Wall Fuse Box!
  if (isBlackout && !isFloor2 && !buildMode.active) {
    for (const c of state.customers) {
      if (c.state === 'using_toilet') continue;
      const p = tileToIso(c.x, c.y);
      const fl = ctx.createRadialGradient(p.sx, p.sy, 2, p.sx, p.sy, 32);
      fl.addColorStop(0, 'rgba(255, 252, 220, 0.72)');
      fl.addColorStop(1, 'rgba(255, 252, 220, 0)');
      ctx.fillStyle = fl;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 32, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFuseBox(ctx, state.gridSize, nowSec);
  }

  // 11. Particles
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

  // 12. Floating Feedback Texts (crisp rounded pill badges so text is always sharp)
  for (const ft of state.floatingTexts) {
    const iso = tileToIso(ft.x, ft.y);
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    const sz = Math.round(12 * (ft.scale ?? 1));
    ctx.font = `700 ${sz}px "Fredoka", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fx = iso.sx;
    const fy = iso.sy + TILE_H / 2 - ft.z;
    const tw = ctx.measureText(ft.text).width;
    ctx.fillStyle = 'rgba(28, 16, 10, 0.76)';
    drawRoundedRect(ctx, fx - tw / 2 - 7, fy - sz * 0.7, tw + 14, sz * 1.4, 8);
    ctx.fill();
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, fx, fy + 0.5);
    ctx.restore();
  }

  ctx.restore();

  // 13. Cozy Ambient Lighting, Warm Lantern Center Glow & Vignette
  if (isBlackout) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 8, 22, 0.44)';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  } else if (day.isNight) {
    ctx.save();
    const nightGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      Math.min(width, height) * 0.12,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    nightGrad.addColorStop(0, 'rgba(255, 200, 110, 0.07)');
    nightGrad.addColorStop(
      1,
      day.phase === 'supper' ? 'rgba(8, 14, 36, 0.34)' : 'rgba(14, 18, 44, 0.24)'
    );
    ctx.fillStyle = nightGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  } else {
    ctx.save();
    const dayGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.46,
      Math.min(width, height) * 0.24,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78
    );
    dayGrad.addColorStop(0, 'rgba(255, 248, 220, 0.04)');
    dayGrad.addColorStop(1, 'rgba(24, 14, 6, 0.15)');
    ctx.fillStyle = dayGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 14. Screen-space Dynamic Malaysian Weather (Panas Terik / Hujan Lebat / Ribut Petir + Lightning!)
  if (state.weather === 'panas_terik' && !day.isNight && !isBlackout) {
    ctx.save();
    const sunGrad = ctx.createRadialGradient(width * 0.85, 0, 20, width * 0.85, 0, width * 0.65);
    sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
    sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (state.activeEvent?.type === 'hujan_lebat' || state.weather === 'ribut_petir') {
    ctx.save();
    const isStorm = state.weather === 'ribut_petir';
    ctx.strokeStyle = isStorm ? 'rgba(186, 230, 253, 0.5)' : 'rgba(174, 224, 248, 0.38)';
    ctx.lineWidth = isStorm ? 1.8 : 1.4;
    const rainCount = isStorm ? 105 : 70;
    for (let i = 0; i < rainCount; i++) {
      const rx = ((i * 97.3 + nowSec * (isStorm ? 280 : 220)) % (width + 120)) - 60;
      const ry = ((i * 61.7 + nowSec * (isStorm ? 640 : 520)) % (height + 80)) - 40;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 11, ry + 25);
      ctx.stroke();
    }
    ctx.restore();
  }

  if ((state.lightningFlash ?? 0) > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(241, 245, 249, ${Math.min(0.65, state.lightningFlash * 0.65)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

function drawFestivalWallDecor(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  festival: FestivalId,
  nowSec: number,
  isNight: boolean
) {
  const topCorner = tileToIso(0, 0);
  const leftCorner = tileToIso(0, gridSize);
  const rightCorner = tileToIso(gridSize, 0);
  const wallH = 88;

  ctx.save();

  const drawWallString = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    count: number,
    drawItem: (x: number, y: number, idx: number) => void
  ) => {
    ctx.strokeStyle = 'rgba(60, 35, 18, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * 5;
      drawItem(px, py, i);
    }
  };

  if (festival === 'merdeka') {
    const colors = ['#CC0001', '#FFFFFF', '#010066', '#FFCC00'];
    const drawPennant = (x: number, y: number, idx: number) => {
      const sway = Math.sin(nowSec * 3.5 + idx) * 1.5;
      ctx.fillStyle = colors[idx % colors.length];
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y);
      ctx.lineTo(x + sway, y + 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    };
    drawWallString(
      leftCorner.sx,
      leftCorner.sy - wallH,
      topCorner.sx,
      topCorner.sy - wallH,
      Math.max(8, gridSize + 2),
      drawPennant
    );
    drawWallString(
      topCorner.sx,
      topCorner.sy - wallH,
      rightCorner.sx,
      rightCorner.sy - wallH,
      Math.max(8, gridSize + 2),
      drawPennant
    );
  } else if (festival === 'cny') {
    const drawLantern = (x: number, y: number, idx: number) => {
      const sway = Math.sin(nowSec * 2.6 + idx) * 1.5;
      ctx.save();
      if (isNight) {
        ctx.shadowColor = '#EF4444';
        ctx.shadowBlur = 12;
      }
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(x + sway, y + 7, 6.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(x + sway - 3.5, y, 7, 2.2);
      ctx.fillRect(x + sway - 3.5, y + 13.5, 7, 2.2);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + sway, y + 15.5);
      ctx.lineTo(x + sway, y + 21);
      ctx.stroke();
      ctx.restore();
    };
    drawWallString(
      leftCorner.sx,
      leftCorner.sy - wallH,
      topCorner.sx,
      topCorner.sy - wallH,
      5,
      drawLantern
    );
    drawWallString(
      topCorner.sx,
      topCorner.sy - wallH,
      rightCorner.sx,
      rightCorner.sy - wallH,
      5,
      drawLantern
    );
  } else if (festival === 'ramadan') {
    const drawKetupat = (x: number, y: number, idx: number) => {
      const sway = Math.sin(nowSec * 2.4 + idx) * 1.3;
      ctx.fillStyle = idx % 2 === 0 ? '#16A34A' : '#EAB308';
      ctx.beginPath();
      ctx.moveTo(x + sway, y + 1);
      ctx.lineTo(x + sway + 6, y + 8);
      ctx.lineTo(x + sway, y + 15);
      ctx.lineTo(x + sway - 6, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    };
    drawWallString(
      leftCorner.sx,
      leftCorner.sy - wallH,
      topCorner.sx,
      topCorner.sy - wallH,
      6,
      drawKetupat
    );
    drawWallString(
      topCorner.sx,
      topCorner.sy - wallH,
      rightCorner.sx,
      rightCorner.sy - wallH,
      6,
      drawKetupat
    );
  } else if (festival === 'deepavali') {
    const drawMarigold = (x: number, y: number, idx: number) => {
      ctx.fillStyle = idx % 2 === 0 ? '#F97316' : '#FACC15';
      ctx.beginPath();
      ctx.arc(x, y + 4, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.arc(x, y + 9, 2.2, 0, Math.PI * 2);
      ctx.fill();
    };
    drawWallString(
      leftCorner.sx,
      leftCorner.sy - wallH,
      topCorner.sx,
      topCorner.sy - wallH,
      8,
      drawMarigold
    );
    drawWallString(
      topCorner.sx,
      topCorner.sy - wallH,
      rightCorner.sx,
      rightCorner.sy - wallH,
      8,
      drawMarigold
    );
  }

  ctx.restore();
}

function drawFestivalGroundDecor(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  festival: FestivalId,
  nowSec: number,
  isNight: boolean
) {
  ctx.save();

  if (festival === 'ramadan') {
    // Glowing bamboo Pelita oil lamps along the Kaki Lima curb!
    for (let tx = 0; tx < gridSize; tx += 2) {
      const p = tileToIso(tx + 0.5, gridSize + 0.88);
      const sx = p.sx;
      const sy = p.sy + TILE_H / 2;
      // Bamboo stake
      ctx.strokeStyle = '#713F12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy - 20);
      ctx.stroke();
      // Oil cup
      ctx.fillStyle = '#B45309';
      ctx.fillRect(sx - 4.5, sy - 23, 9, 5);
      // Flickering flame + warm glow
      const flick = Math.sin(nowSec * 14 + tx * 2) * 1.4;
      const grad = ctx.createRadialGradient(sx, sy - 27, 1, sx, sy - 27, isNight ? 24 : 14);
      grad.addColorStop(0, 'rgba(255, 224, 102, 0.9)');
      grad.addColorStop(1, 'rgba(255, 140, 26, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy - 27, isNight ? 24 : 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 26 - flick * 0.4, 2.8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (festival === 'deepavali') {
    // Vibrant geometric Kolam mandala right in front of the entrance!
    const ent = getEntranceTile(gridSize);
    const p = tileToIso(ent.tx, gridSize + 0.12);
    const cx = p.sx;
    const cy = p.sy + TILE_H / 2;
    const rings = [
      { rx: 24, ry: 12, color: '#EC4899' },
      { rx: 18, ry: 9, color: '#FACC15' },
      { rx: 12, ry: 6, color: '#06B6D4' },
      { rx: 6, ry: 3, color: '#F97316' },
    ];
    for (const r of rings) {
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r.rx, r.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // White rice-flour petals
    ctx.fillStyle = '#FFFDF7';
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + nowSec * 0.15;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * 20, cy + Math.sin(ang) * 10, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // 2 glowing clay diyas flanking the Kolam
    for (const dx of [-28, 28]) {
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + 2, 5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 2, 2.4 + Math.sin(nowSec * 12 + dx) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (festival === 'cny') {
    // Animated red & gold Lion Dance bouncing joyfully on the Kaki Lima!
    const lionTx = Math.max(0.8, Math.min(gridSize - 2, 1.2)) + Math.sin(nowSec * 0.9) * 0.7;
    const p = tileToIso(lionTx, gridSize + 0.35);
    const sx = p.sx;
    const baseY = p.sy + TILE_H / 2;
    const bounce = Math.abs(Math.sin(nowSec * 6.5)) * 7;

    // Shadow
    ctx.fillStyle = 'rgba(30, 15, 10, 0.28)';
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 2, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flowing red-gold body cape
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.ellipse(sx - 10, baseY - 11 - bounce * 0.6, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Big expressive Lion Head
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(sx + 6, baseY - 19 - bounce, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // White fluffy mane trim & horn
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(sx + 6, baseY - 12 - bounce, 7.5, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(sx + 6, baseY - 29 - bounce, 3, 0, Math.PI * 2);
    ctx.fill();

    // Big blinking lion eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(sx + 2.5, baseY - 20 - bounce, 3.2, 0, Math.PI * 2);
    ctx.arc(sx + 9.5, baseY - 20 - bounce, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(sx + 3, baseY - 20 - bounce, 1.5, 0, Math.PI * 2);
    ctx.arc(sx + 10, baseY - 20 - bounce, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawV5StreetAndFlies(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  nowSec: number,
  isNight: boolean
) {
  ctx.save();

  // 0. v9 Livestream "Viral Kat Threads!" Vlogger + Ring-Light Tripod on Kaki Lima
  if (state.threadsLive) {
    const lx = Math.max(1.4, state.gridSize - 2.2);
    const ly = state.gridSize + 0.52;
    const p = tileToIso(lx, ly);
    const vx = p.sx;
    const vy = p.sy + TILE_H / 2;
    const bob = Math.abs(Math.sin(nowSec * 5.2)) * 2;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(vx, vy + 2, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vlogger character (trendy hoodie)
    ctx.fillStyle = '#EC4899';
    drawRoundedRect(ctx, vx - 14, vy - 23 - bob, 16, 17, 5);
    ctx.fill();
    ctx.fillStyle = '#E0AC69';
    ctx.beginPath();
    ctx.arc(vx - 6, vy - 30 - bob, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E1B4B';
    ctx.beginPath();
    ctx.arc(vx - 6, vy - 33 - bob, 7.2, Math.PI, Math.PI * 2);
    ctx.fill();

    // Tripod stand
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(vx + 12, vy - 28);
    ctx.lineTo(vx + 6, vy + 2);
    ctx.moveTo(vx + 12, vy - 28);
    ctx.lineTo(vx + 18, vy + 2);
    ctx.moveTo(vx + 12, vy - 28);
    ctx.lineTo(vx + 12, vy + 3);
    ctx.stroke();

    // Glowing Ring Light + Phone
    const glow = 0.55 + Math.sin(nowSec * 8) * 0.25;
    ctx.strokeStyle = `rgba(244, 114, 182, ${glow})`;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(vx + 12, vy - 34, 9.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(vx + 12, vy - 34, 8, 0, Math.PI * 2);
    ctx.stroke();
    // Phone in center
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(vx + 9.5, vy - 38, 5, 8);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(vx + 12, vy - 35, 1.5, 0, Math.PI * 2);
    ctx.fill();

    drawSpeechBubble(
      ctx,
      vx + 2,
      vy - 56,
      `📱 LIVE ON THREADS! (${state.threadsLive.served}/${state.threadsLive.target})`
    );
  }

  // 1. Midnight Geng Konvoi Motor (4 parked Kapcai/Superbikes along the curb!)
  if (state.convoy) {
    const bikeColors = ['#EF4444', '#2563EB', '#FACC15', '#10B981'];
    for (let i = 0; i < state.convoy.bikes; i++) {
      const p = tileToIso(0.7 + i * 1.15, state.gridSize + 1.32);
      const bx = p.sx;
      const by = p.sy + TILE_H / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(bx, by + 3, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Wheels
      ctx.fillStyle = '#18181B';
      ctx.beginPath();
      ctx.arc(bx - 8, by + 1, 4.5, 0, Math.PI * 2);
      ctx.arc(bx + 8, by + 1, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Bike fairing
      ctx.fillStyle = bikeColors[i % bikeColors.length];
      drawRoundedRect(ctx, bx - 10, by - 9, 20, 8, 3);
      ctx.fill();
      // Glowing headlight
      if (isNight) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
        ctx.beginPath();
        ctx.arc(bx + 11, by - 5, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 2. Double-Park Honking Myvi Crisis!
  if (state.doublePark) {
    const midTx = Math.max(1.8, state.gridSize * 0.45);
    const p = tileToIso(midTx, state.gridSize + 1.72);
    const cx = p.sx;
    const cy = p.sy + TILE_H / 2;
    const honkShake = Math.sin(nowSec * 22) * 1.5;

    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iconic Malaysian Myvi hatchback body
    drawIsoBox(ctx, cx + honkShake, cy - 10, 48, 22, 14, state.doublePark.carColor, '#CBD5E1', '#94A3B8');
    // Roof cabin
    drawIsoBox(ctx, cx + honkShake, cy - 23, 28, 13, 9, state.doublePark.carColor, '#334155', '#1E293B');

    // Flashing orange hazard blinkers!
    const blink = Math.floor(nowSec * 6) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(cx - 18, cy - 6, 4, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy - 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSpeechBubble(ctx, cx, cy - 60, `📢 PIN! PIN! ${state.doublePark.plate}`);
  }

  // 3. Abang Tisu / Mak Cik Karipap Street Peddler on Kaki Lima
  if (state.peddler) {
    const pd = state.peddler;
    const p = tileToIso(pd.x, pd.y);
    const sx = p.sx;
    const baseY = p.sy + TILE_H / 2;
    const bob = Math.abs(Math.sin(pd.animPhase)) * 2.5;

    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 2, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outfit (Abang Tisu blue batik shirt vs Mak Cik Karipap floral baju kurung)
    ctx.fillStyle = pd.kind === 'abang_tisu' ? '#2563EB' : '#DB2777';
    drawRoundedRect(ctx, sx - 9, baseY - 23 - bob, 18, 17, 6);
    ctx.fill();

    // Head
    ctx.fillStyle = '#C68642';
    ctx.beginPath();
    ctx.arc(sx, baseY - 30 - bob, 8.2, 0, Math.PI * 2);
    ctx.fill();
    // Kopiah or Tudung
    ctx.fillStyle = pd.kind === 'abang_tisu' ? '#F8FAFC' : '#F472B6';
    ctx.beginPath();
    ctx.arc(sx, baseY - 32 - bob, 8.5, Math.PI, 0);
    ctx.fill();

    // Tissue pack or Karipap basket held in front
    ctx.fillStyle = pd.kind === 'abang_tisu' ? '#FFFFFF' : '#D97706';
    ctx.fillRect(sx + 6, baseY - 19 - bob, 10, 8);
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx + 6, baseY - 19 - bob, 10, 8);

    if (pd.bubbleText) {
      drawSpeechBubble(ctx, sx, baseY - 62 - bob, pd.bubbleText);
    }
  }

  // 4. Sneaky Lalat (Buzzing Houseflies) around dirty tables
  for (const fl of state.flies ?? []) {
    const p = tileToIso(fl.tx, fl.ty);
    const fx = p.sx + Math.cos(fl.angle) * 14;
    const fy = p.sy + TILE_H / 2 - 22 + Math.sin(fl.angle * 1.6) * 7;
    // Tiny wings
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(fx - 3, fy - 2, 3.5, 1.8, -0.4, 0, Math.PI * 2);
    ctx.ellipse(fx + 3, fy - 2, 3.5, 1.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
    // Fly body + red target ring
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(fx, fy, 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 5. v7 Kucing Tompok (Adopted Tuxedo Cat Mascot patrolling floor!)
  if (state.tompokAdopted) {
    const tp = tileToIso(state.tompokX ?? 4, state.tompokY ?? 4);
    const sx = tp.sx;
    const baseY = tp.sy + TILE_H / 2 + 2;
    const bob = Math.abs(Math.sin(nowSec * 5.5)) * 2.5;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 2, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tuxedo black body + white chest
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.ellipse(sx, baseY - 7 - bob, 10, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(sx + 3, baseY - 5 - bob, 4, 0, Math.PI * 2);
    ctx.fill();
    // Head + ears
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(sx + 6, baseY - 14 - bob, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.arc(sx + 4.5, baseY - 14.5 - bob, 1.2, 0, Math.PI * 2);
    ctx.arc(sx + 8, baseY - 14.5 - bob, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. v7 Burung Murai Songbird Cage hanging on the Kaki Lima!
  if (state.muraiAdopted) {
    const mp = tileToIso(0.35, state.gridSize + 0.15);
    const sway = Math.sin(nowSec * 2.2) * 2.2;
    const cx = mp.sx + sway;
    const cy = mp.sy - 36;
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(mp.sx, mp.sy - 56);
    ctx.lineTo(cx, cy - 12);
    ctx.stroke();
    // Golden bamboo birdcage dome
    ctx.fillStyle = 'rgba(254, 243, 199, 0.35)';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 11, Math.PI, 0);
    ctx.lineTo(cx + 11, cy + 10);
    ctx.lineTo(cx - 11, cy + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Little chirping Murai bird + floating music note!
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(cx, cy + 3, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.font = '700 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♪', cx + 14, cy - 4 + Math.sin(nowSec * 5) * 4);
  }

  // 7. v7 Mamak Catering Van parked outside during Tempahan Kenduri!
  if (state.catering) {
    const vp = tileToIso(state.gridSize - 0.5, state.gridSize + 1.5);
    const vx = vp.sx;
    const vy = vp.sy + TILE_H / 2;
    drawIsoBox(ctx, vx, vy - 12, 52, 24, 18, '#F8FAFC', '#15803D', '#166534', '#FACC15');
    ctx.fillStyle = '#FACC15';
    ctx.font = '700 7px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KATERING', vx, vy - 18);
  }

  // 8. v7 Pop-Up Pasar Malam Stall on Kaki Lima!
  if (state.pasarMalam) {
    const pp = tileToIso(Math.max(1, state.gridSize - 2), state.gridSize + 0.35);
    const px = pp.sx;
    const py = pp.sy + TILE_H / 2;
    drawIsoBox(ctx, px, py + 2, 56, 26, 20, '#FEF3C7', '#DC2626', '#991B1B');
    // Glowing Pasar Malam yellow canopy roof
    drawDiamond(ctx, px, py - 42, 62, 30, '#F59E0B', '#FEF08A');
    const pulse = Math.sin(nowSec * 9) * 2;
    drawSpeechBubble(ctx, px, py - 68 + pulse, `🎪 TAP PASAR! ${state.pasarMalam.combo}×`);
  }

  // 9. v8 Permanent Rider Fleet Motorbikes parked outside (Kapcai -> Y15ZR -> Superbike!)
  if ((state.riderFleetLevel ?? 0) > 0) {
    const bikeColors = ['#16A34A', '#2563EB', '#DC2626'];
    const count = state.riderFleetLevel;
    for (let i = 0; i < count; i++) {
      const bp = tileToIso(0.8 + i * 0.9, state.gridSize + 0.65);
      const bx = bp.sx;
      const by = bp.sy + TILE_H / 2;
      const col = bikeColors[Math.min(2, count - 1)];
      // Bike wheels
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(bx - 7, by + 2, 4, 0, Math.PI * 2);
      ctx.arc(bx + 7, by - 1, 4, 0, Math.PI * 2);
      ctx.fill();
      // Bike chassis + thermal Tapau delivery box
      ctx.fillStyle = col;
      drawRoundedRect(ctx, bx - 9, by - 7, 18, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      drawRoundedRect(ctx, bx - 9, by - 14, 9, 8, 2);
      ctx.fill();
    }
  }

  // 10. v8 Watch Party Waving Malaysian Flags!
  if (state.watchParty) {
    for (let i = 0; i < 3; i++) {
      const fp = tileToIso(1.2 + i * 2.2, state.gridSize - 0.15);
      const fx = fp.sx;
      const fy = fp.sy - 12 + Math.sin(nowSec * 8 + i) * 3;
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(fx, fy + 10);
      ctx.lineTo(fx, fy - 10);
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(fx, fy - 10, 14, 8);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(fx, fy - 8, 14, 2);
      ctx.fillRect(fx, fy - 4, 14, 2);
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(fx, fy - 10, 6, 4.5);
    }
  }

  ctx.restore();
}

export function hitTestCanvas(
  clientX: number,
  clientY: number,
  width: number,
  height: number,
  state: GameState,
  camera: CameraState
):
  | { kind: 'fusebox' }
  | { kind: 'pasarmalam' }
  | { kind: 'fly'; id: string }
  | { kind: 'doublepark' }
  | { kind: 'peddler' }
  | { kind: 'crate'; id: string }
  | { kind: 'tapau' }
  | { kind: 'oyen' }
  | { kind: 'busker' }
  | { kind: 'staff'; uid: string }
  | { kind: 'customer'; uid: string }
  | { kind: 'furniture'; uid: string }
  | null {
  const isFloor2 = state.activeFloor === 2 && state.floor2Unlocked;
  const activeFurniture = isFloor2 ? (state.furnitureFloor2 ?? []) : state.furniture;

  if (!isFloor2) {
    // 0. TNB Blackout Wall Fuse Box (highest priority when active!)
    if (state.blackout) {
      const p = worldToScreen(0, Math.min(2, state.gridSize - 1), width, height, camera, state.gridSize);
      if (Math.hypot(clientX - p.sx, clientY - (p.sy - 52 * camera.zoom)) < 36 * camera.zoom) {
        return { kind: 'fusebox' };
      }
    }

    // 0a. Pop-Up Pasar Malam Stall tap!
    if (state.pasarMalam) {
      const p = worldToScreen(
        Math.max(1, state.gridSize - 2),
        state.gridSize + 0.35,
        width,
        height,
        camera,
        state.gridSize
      );
      if (Math.hypot(clientX - p.sx, clientY - (p.sy - 12 * camera.zoom)) < 44 * camera.zoom) {
        return { kind: 'pasarmalam' };
      }
    }

    // 0b. Buzzing Lalat (Houseflies) — tap to swat!
    for (const fl of state.flies ?? []) {
      const p = worldToScreen(fl.tx, fl.ty, width, height, camera, state.gridSize);
      const fx = p.sx + Math.cos(fl.angle) * 14 * camera.zoom;
      const fy = p.sy + (TILE_H / 2 - 22 + Math.sin(fl.angle * 1.6) * 7) * camera.zoom;
      if (Math.hypot(clientX - fx, clientY - fy) < 26 * camera.zoom) {
        return { kind: 'fly', id: fl.id };
      }
    }

    // 0c. Double-Park Honking Myvi
    if (state.doublePark) {
      const midTx = Math.max(1.8, state.gridSize * 0.45);
      const p = worldToScreen(midTx, state.gridSize + 1.72, width, height, camera, state.gridSize);
      if (Math.hypot(clientX - p.sx, clientY - (p.sy - 12 * camera.zoom)) < 44 * camera.zoom) {
        return { kind: 'doublepark' };
      }
    }

    // 0d. Abang Tisu / Mak Cik Karipap Peddler
    if (state.peddler) {
      const p = worldToScreen(state.peddler.x, state.peddler.y, width, height, camera, state.gridSize);
      if (Math.hypot(clientX - p.sx, clientY - (p.sy - 12 * camera.zoom)) < 32 * camera.zoom) {
        return { kind: 'peddler' };
      }
    }

    // 1. Crates
    for (const cr of state.crates) {
      const p = worldToScreen(cr.x, cr.y, width, height, camera, state.gridSize);
      if (Math.hypot(clientX - p.sx, clientY - (p.sy + 4 * camera.zoom)) < 28 * camera.zoom) {
        return { kind: 'crate', id: cr.id };
      }
    }

    // 2. Parked Tapau Delivery Rider
    if (state.tapauOrder) {
      const p = worldToScreen(
        state.gridSize - 1.1,
        state.gridSize + 0.55,
        width,
        height,
        camera,
        state.gridSize
      );
      if (Math.hypot(clientX - p.sx, clientY - (p.sy - 12 * camera.zoom)) < 36 * camera.zoom) {
        return { kind: 'tapau' };
      }
    }

    // 3. Kucing Oyen!
    if (state.oyen) {
      const p = worldToScreen(state.oyen.x, state.oyen.y, width, height, camera, state.gridSize);
      if (Math.hypot(clientX - p.sx, clientY - (p.sy + 6 * camera.zoom)) < 28 * camera.zoom) {
        return { kind: 'oyen' };
      }
    }

    // 4. Kaki Lima Busker!
    if (state.busker) {
      const p = worldToScreen(state.busker.x, state.busker.y, width, height, camera, state.gridSize);
      if (Math.hypot(clientX - p.sx, clientY - (p.sy - 10 * camera.zoom)) < 30 * camera.zoom) {
        return { kind: 'busker' };
      }
    }

    // 5. Staff
    for (const s of state.staff) {
      const p = worldToScreen(s.x, s.y, width, height, camera, state.gridSize);
      if (Math.hypot(clientX - p.sx, clientY - (p.sy - 8 * camera.zoom)) < 24 * camera.zoom) {
        return { kind: 'staff', uid: s.uid };
      }
    }

    // 6. Customers
    for (const c of state.customers) {
      if (c.state === 'using_toilet') continue;
      const p = worldToScreen(c.x, c.y, width, height, camera, state.gridSize);
      if (Math.hypot(clientX - p.sx, clientY - (p.sy - 8 * camera.zoom)) < 22 * camera.zoom) {
        return { kind: 'customer', uid: c.uid };
      }
    }
  }

  // 7. Furniture via exact isometric tile (supports both 1F and 2F!)
  const tile = screenToTile(clientX, clientY, width, height, camera, state.gridSize);
  const furn = activeFurniture.find((f) => f.tx === tile.tx && f.ty === tile.ty);
  if (furn) {
    return { kind: 'furniture', uid: furn.uid };
  }

  const tileAbove = screenToTile(
    clientX,
    clientY + 18 * camera.zoom,
    width,
    height,
    camera,
    state.gridSize
  );
  const furnAbove = activeFurniture.find(
    (f) => f.tx === tileAbove.tx && f.ty === tileAbove.ty
  );
  if (furnAbove && FURNITURE_MAP[furnAbove.defId]) {
    return { kind: 'furniture', uid: furnAbove.uid };
  }

  return null;
}
