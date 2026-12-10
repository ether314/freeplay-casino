// Gem Rush 3D HD: the 3D reels with the gems and coin rendered from Blender models (tools/assets/). Symbols without a
// sprite keep their SVG art. Same math and paytable as Gem Rush 3D.
import * as gem3d from './gem3d.js';

// Every Gem Rush symbol has a Blender-rendered sprite in assets/symbols-3d/ (the coin is for Vault Rush)
export const HD_SPRITES = { cherry: 'ruby', lemon: 'topaz', grape: 'amethyst', bell: 'emerald', diamond: 'diamond', bar: 'bars', seven: 'seven', star: 'star', crown: 'crown' };

export function mount(root, ctx) {
  return gem3d.mount(root, ctx, { ...gem3d.DEFAULT_CFG, title: 'GEM RUSH 3D HD', paytableName: 'Gem Rush 3D HD', returnPct: 101, machineClass: 'machine-gem-rush-hd', sprites: HD_SPRITES });
}
