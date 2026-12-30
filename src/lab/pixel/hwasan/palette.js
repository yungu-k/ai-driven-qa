// 보름달 밤의 색표. 칸 그리개(cheok/raster.js)는 석양 색표를 쓰므로, 여기서 같은 자리에 달빛 색을 끼우고 새 재질을 뒤에 붙인다.
import { M, RAMP, rgb } from "../cheok/raster.js";

const OLD = { // 두 작품이 같이 쓰는 재질(무기 등)의 달빛 색
  iron: ["#0b0d20", "#181c36", "#2b3354", "#4a5682", "#8b9fd0", "#e2ecff"], red: ["#2a0820", "#550f2c", "#8b1b3c", "#c23350", "#ee7080", "#ffc9c6"], skin: ["#5a3350", "#8f5f72", "#c79290", "#ecc4b2", "#fbe3d4", "#fff6ec"],
  hair: ["#090816", "#111027", "#1d1d3b", "#343a64", "#6d7fb4", "#c3d3f5"], steel: ["#4a5684", "#8396c4", "#bccbea", "#e8f1ff", "#ffffff", "#ffffff"], gold: ["#2a1a2c", "#5b3a34", "#96683a", "#d1a04c", "#f7d988", "#fffbe0"],
  leather: ["#0d0a18", "#1a1528", "#2c2438", "#473a4e", "#7c7296", "#c3c0e4"], wood: ["#120d1a", "#241a28", "#3d2d38", "#5d4850", "#94869c", "#d8d2ea"], white: ["#3b3c6e", "#5f63a0", "#9398cb", "#c8cdec", "#eef1ff", "#ffffff"], boot: ["#0a0917", "#141329", "#211f3d", "#363459", "#6d6fa2", "#bfc6ee"],
};
const NEW = {
  silk: ["#4a4c84", "#6f74b0", "#a0a6d6", "#d2d7f1", "#f3f5ff", "#ffffff"], // 흰 도포
  plum: ["#300c28", "#5e173a", "#99274c", "#d24465", "#f58a97", "#ffd8d6"], vio: ["#1c1236", "#37235e", "#573a8c", "#8062bb", "#b79fe6", "#e9deff"], jade: ["#0e2a34", "#1c4a50", "#2f7a74", "#56ad98", "#9be0c4", "#e0fff0"],
  hairS: ["#33365a", "#5a618c", "#8c97c0", "#c0cce8", "#ecf3ff", "#ffffff"], hairB: ["#150b16", "#2a1722", "#482a34", "#774a4a", "#b8826e", "#f0c6a2"],
  robe: ["#05050d", "#0b0a18", "#141226", "#221e38", "#443f68", "#8a88c4"], rust: ["#1c0616", "#3c0b20", "#68142b", "#98222f", "#cf4a42", "#f9977a"], bone: ["#35304c", "#625b7c", "#9a93ae", "#cdc8d8", "#efecf4", "#ffffff"],
  ember: ["#ff2438", "#ff3a40", "#ff5a4a", "#ff8a5c", "#ffc27a", "#fff0c0"], pale: ["#2f2b4a", "#57527a", "#8a84a4", "#b9b4c8", "#dcdae8", "#f6f6ff"], void: ["#030208", "#04030a", "#06040d", "#080611", "#0b0818", "#120d24"],
};
export const N = { ...M };
export const NIGHT = new Uint32Array(64 * 8); NIGHT.set(RAMP);
let id = RAMP.length / 8; for (const k in NEW) N[k] = id++;
for (const [k, v] of [...Object.entries(OLD), ...Object.entries(NEW)]) v.forEach((c, j) => { NIGHT[N[k] * 8 + j] = rgb(c); });
export const OUTLINE = rgb("#0b0a1e");
