// App shell: wallet bar, routing, limits, break lock and the "your numbers" panel.
import { startTheme } from './theme.js';
import { startCardSkin } from './card-skin.js';
import { startSoundModes } from './sound-modes.js';
import * as store from './store.js';
import { h, s, fmt, fmtNum, fmtSigned, fmtDuration, modal, toast, countUp } from './ui.js';
import * as lobby from './lobby.js';
import * as gameArt from './games/new-game-art.js'; // lobby pictures for the 2026-12-09 games (games lane)
import { artGumdropFalls, artGumdropFallsBoost } from './games/gumdropfalls-art.js'; // Gumdrop Falls' lobby picture (art lane, 2026-12-13)
import { dressLobbyCards } from './slot-covers.js'; // the nine small slots' own lobby pictures (art lane, 2026-12-14)
import { startAmbient } from './fx.js';
import * as vaultrush from './games/vaultrush.js';
import * as audio from './audio.js';
import { setTrack, duck, trackFor } from './audio.js';
import { mounts as sinMounts, SINS } from './games/sins.js';
import * as whack from './minigames/whack.js';
import * as stack from './minigames/stack.js';
import * as memory from './minigames/memory.js';
import * as reaction from './minigames/reaction.js';
import * as gemCatch from './minigames/catch.js';
import * as gemEcho from './minigames/echo.js';
import * as strike from './minigames/strike.js';
import * as lockpick from './minigames/lockpick.js';
import * as gemDig from './minigames/dig.js';
import * as progress from './features/progress.js';
import * as arcadePage from './features/arcade.js';
import { startAchievements } from './features/achievements.js';
import { startDiceFaces } from './dice-faces.js';
import { startCoinFit } from './coin-fit.js';

// A game's code is fetched when its route is first opened, not with the page: the router needs only `mount(root, ctx)`, and the visitor may have left by the time the module arrives.
const lazy = (url) => ({
  mount(root, ctx) {
    let inst = null;
    let gone = false;
    // a dropped connection left the screen blank; a reload also clears the browser's memory of the failed file
    import(url).then((m) => { if (!gone) inst = m.mount(root, ctx); }, () => {
      if (gone) return;
      root.replaceChildren(h('section', { class: 'game load-failed' },
        h('h1', { tabindex: '-1', text: 'This game did not load' }),
        h('p', { text: 'Check your connection and try again. Nothing was staked.' }),
        h('div', { class: 'bet-line' },
          h('button', { class: 'btn btn-primary big', type: 'button', text: 'Try again', onclick: () => location.reload() }),
          h('a', { class: 'btn btn-ghost', href: '#/', text: 'Back to the lobby' }))));
    });
    // live(): the game has a timed round in the air (see realityCheck)
    return { unmount() { gone = true; inst?.unmount?.(); }, live: () => !!inst?.live?.() };
  },
});

const GAMES = [
  { id: 'slots', name: 'Gem Rush', cat: 'slots', blurb: '5 reels · 10 lines · wild & scatter', mod: lazy('./games/slots.js'), art: lobby.artGemRush },
  { id: 'gem3d', name: 'Gem Rush 3D', cat: 'slots', blurb: 'Real 3D drum reels \u00b7 10 lines \u00b7 wild & scatter', mod: lazy('./games/gem3d.js'), art: lobby.artGem3d },
  { id: 'vaultrush', name: 'Vault Rush', cat: 'slots', blurb: 'Hold & Win respins · 4 jackpots', mod: lazy('./games/vault3d.js'), art: lobby.artVault },
  { id: 'gumdropfalls', name: 'Gumdrop Falls', cat: 'slots', badge: 'NEW', blurb: 'Cascades · pay anywhere · multiplier bombs · 96% return', mod: lazy('./games/gumdropfalls.js'), art: artGumdropFalls },
  { id: 'gumdropfallsboost', name: 'Gumdrop Falls Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · cascades · every pay about 6% higher · 102% return', mod: lazy('./games/gumdropfalls-boost.js'), art: artGumdropFallsBoost },
  { id: 'blackjack', name: 'Blackjack', cat: 'table', blurb: '6 decks · pays 3:2 · double down', mod: lazy('./games/blackjack.js'), art: lobby.artBlackjack },
  { id: 'blackjackboost', name: 'Blackjack Boost', cat: 'bonus', blurb: 'Player-favored · 6 decks · naturals pay 2.20 to 1 · 102% return', mod: lazy('./games/blackjack-boost.js'), art: lobby.artBlackjack },
  { id: 'diceclimb', name: 'Dice Climb', cat: 'table', blurb: 'Pick safe rolls · a 1 or 2 busts · 96% return', mod: lazy('./games/diceclimb.js'), art: lobby.artOneDie },
  { id: 'diceclimbboost', name: 'Dice Climb Boost', cat: 'bonus', blurb: 'Player-favored · pick safe rolls · 102% return', mod: lazy('./games/diceclimb-boost.js'), art: lobby.artOneDie },
  { id: 'sumtoten', name: 'Sum to Ten', cat: 'table', blurb: 'Roll until 10 · predict the rolls · 96% return', mod: lazy('./games/sumtoten.js'), art: lobby.artSumToTen },
  { id: 'sumtotenboost', name: 'Sum to Ten Boost', cat: 'bonus', blurb: 'Player-favored · roll until 10 · 102% return', mod: lazy('./games/sumtoten-boost.js'), art: lobby.artSumToTen },
  { id: 'dicerace', name: 'Dice Race', cat: 'table', blurb: 'You vs the house · first to 10 · 96% return', mod: lazy('./games/dicerace.js'), art: gameArt.artDiceRace },
  { id: 'diceraceboost', name: 'Dice Race Boost', cat: 'bonus', blurb: 'Player-favored · you vs the house · first to 10 · 102% return', mod: lazy('./games/dicerace-boost.js'), art: gameArt.artDiceRace },
  { id: 'newhigh', name: 'New High', cat: 'table', blurb: 'Three dice, then a fourth · beat the high · 96% return', mod: lazy('./games/newhigh.js'), art: gameArt.artNewHigh },
  { id: 'newhighboost', name: 'New High Boost', cat: 'bonus', blurb: 'Player-favored · three dice, then a fourth · 102% return', mod: lazy('./games/newhigh-boost.js'), art: gameArt.artNewHigh },
  { id: 'rollflip', name: 'Roll and Flip', cat: 'table', blurb: 'A die sets the coin count · all heads or a tail · 96% return', mod: lazy('./games/rollflip.js'), art: lobby.artDieCoin },
  { id: 'rollflipboost', name: 'Roll and Flip Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a die sets the coin count · 102% return', mod: lazy('./games/rollflip-boost.js'), art: lobby.artDieCoin },
  { id: 'twobag', name: 'Two From the Bag', cat: 'table', blurb: 'Six balls, two red · none, one or both red · 96% return', mod: lazy('./games/twobag.js'), art: lobby.artBalls },
  { id: 'twobagboost', name: 'Two From the Bag Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six balls, two red · 102% return', mod: lazy('./games/twobag-boost.js'), art: lobby.artBalls },
  { id: 'sixagain', name: 'Six Again', cat: 'table', blurb: 'A six rolls again · reach 10 or stay under · 96% return', mod: lazy('./games/sixagain.js'), art: lobby.artSixDie },
  { id: 'sixagainboost', name: 'Six Again Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a six rolls again · reach 10 · 102% return', mod: lazy('./games/sixagain-boost.js'), art: lobby.artSixDie },
  { id: 'letitride', name: 'Let It Ride', cat: 'table', blurb: 'Three bets · ride or withdraw · 97% return', mod: lazy('./games/letitride.js'), art: lobby.artLetItRide },
  { id: 'letitrideboost', name: 'Let It Ride Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three bets · pair of tens 1.5 to 1 · 102% return', mod: lazy('./games/letitride-boost.js'), art: lobby.artLetItRide },
  { id: 'edgewalk', name: 'Edge Walk', cat: 'table', blurb: 'Walk from 0 · reach +2 or -4 first · 96% return', mod: lazy('./games/edgewalk.js'), art: gameArt.artEdgeWalk },
  { id: 'edgewalkboost', name: 'Edge Walk Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · walk from 0 · reach an edge first · 102% return', mod: lazy('./games/edgewalk-boost.js'), art: gameArt.artEdgeWalk },
  { id: 'roulette', name: 'European Roulette', cat: 'table', blurb: 'Single zero · all the classic bets', mod: lazy('./games/roulette.js'), art: lobby.artRoulette },
  { id: 'rouletteboost', name: 'European Roulette Boost', cat: 'bonus', blurb: 'Player-favored · single zero · 102% return', mod: lazy('./games/roulette-boost.js'), art: lobby.artRoulette },
  { id: 'dice', name: 'Dice Roll', cat: 'table', blurb: 'Pick your odds · 1 to 100 · 96% return', mod: lazy('./games/dice.js'), art: lobby.artDice },
  { id: 'crash', name: 'Crash', cat: 'table', blurb: 'Cash out before it crashes · auto cash out', mod: lazy('./games/crash.js'), art: lobby.artCrash },
  { id: 'crashboost', name: 'Crash Boost', cat: 'bonus', blurb: 'Player-favored · cash out before it crashes · 102% return', mod: lazy('./games/crash-boost.js'), art: lobby.artCrash },
  { id: 'slotsboost', name: 'Gem Rush Boost', cat: 'bonus', blurb: 'Player-favored slots · 102% return · high volatility', mod: lazy('./games/slots-boost.js'), art: lobby.artGemRushBoost },
  { id: 'vaultboost', name: 'Vault Rush Boost', cat: 'bonus', blurb: 'Player-favored Hold & Win · about 102% return', mod: lazy('./games/vault-boost.js'), art: lobby.artVault },
  ...SINS.map((sin) => ({ id: sin.id, name: `${sin.name}`, cat: 'slots', blurb: `Seven Sins · ${sin.name.toLowerCase()} machine · 99% return`, mod: sinMounts[sin.id], art: lobby.artSin(sin.id) })),
  { id: 'girls', name: 'Pretty Girls', cat: 'slots', blurb: 'Heroines and a queen · 10 lines · 99% return', mod: lazy('./games/girls.js'), art: lobby.artGirls },
  { id: 'gemhd', name: 'Gem Rush 3D HD', cat: 'slots', blurb: '3D drum reels with rendered gems · 101% return', mod: lazy('./games/gem-hd.js'), art: lobby.artGem3dHd },
  { id: 'boostdice', name: 'Boost Dice', cat: 'bonus', blurb: 'Player-favored · 102% return', mod: lazy('./games/boost-dice.js'), art: lobby.artBoostDice },
  { id: 'coinflip', name: 'Coin Flip', cat: 'bonus', blurb: 'Player-favored · right call pays 2.04×', mod: lazy('./games/coinflip.js'), art: lobby.artCoinFlip },
  { id: 'hilo', name: 'High-Low', cat: 'table', blurb: 'Higher or lower · ties push · 96% return', mod: lazy('./games/hilo.js'), art: lobby.artHilo },
  { id: 'hiloboost', name: 'High-Low Boost', cat: 'bonus', blurb: 'Player-favored · higher or lower · ties push · 102% return', mod: lazy('./games/hilo-boost.js'), art: lobby.artHilo },
  { id: 'scratch', name: 'Scratch Card', cat: 'table', blurb: 'Scratch three of a kind · 96% return', mod: lazy('./games/scratch.js'), art: lobby.artScratch },
  { id: 'scratchboost', name: 'Scratch Card Boost', cat: 'bonus', blurb: 'Player-favored · scratch three of a kind · 102% return', mod: lazy('./games/scratch-boost.js'), art: lobby.artScratch },
  { id: 'plinko', name: 'Plinko', cat: 'table', blurb: 'Drop balls · 8 to 16 rows · 96% return', mod: lazy('./games/plinko.js'), art: gameArt.artPlinko },
  { id: 'plinkoboost', name: 'Plinko Boost', cat: 'bonus', blurb: 'Player-favored · drop balls · 8 to 16 rows · 102% return', mod: lazy('./games/plinko-boost.js'), art: gameArt.artPlinko },
  { id: 'mines', name: 'Mines', cat: 'table', blurb: 'Reveal safe cells · cash out any time · 96% return', mod: lazy('./games/mines.js'), art: lobby.artMines },
  { id: 'minesboost', name: 'Mines Boost', cat: 'bonus', blurb: 'Player-favored · reveal safe cells · cash out any time · 102% return', mod: lazy('./games/mines-boost.js'), art: lobby.artMines },
  { id: 'keno', name: 'Keno', cat: 'table', blurb: 'Pick 10 of 80 · 96% return', mod: lazy('./games/keno.js'), art: lobby.artKeno },
  { id: 'kenoboost', name: 'Keno Boost', cat: 'bonus', blurb: 'Player-favored · pick 10 of 80 · 102% return', mod: lazy('./games/keno-boost.js'), art: lobby.artKeno },
  { id: 'dragontiger', name: 'Dragon Tiger', cat: 'table', blurb: 'Higher card wins · ties return half · 96% return', mod: lazy('./games/dragontiger.js'), art: lobby.artDragonTiger },
  { id: 'dragontigerboost', name: 'Dragon Tiger Boost', cat: 'bonus', blurb: 'Player-favored · higher card wins 1.13× · 102% return', mod: lazy('./games/dragontiger-boost.js'), art: lobby.artDragonTiger },
  { id: 'chuckaluck', name: 'Chuck-a-luck', cat: 'table', blurb: 'Three dice · pick your number · 96% return', mod: lazy('./games/chuckaluck.js'), art: lobby.artChuck },
  { id: 'chuckaluckboost', name: 'Chuck-a-luck Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three dice · two matches 2.88 to 1 · 102% return', mod: lazy('./games/chuckaluck-boost.js'), art: lobby.artChuck },
  { id: 'horses', name: 'Horse Race', cat: 'table', blurb: 'Six horses · one in six · 96% return', mod: lazy('./games/horses.js'), art: lobby.artHorses },
  { id: 'horsesboost', name: 'Horse Race Boost', cat: 'bonus', blurb: 'Player-favored · six horses · one in six · 102% return', mod: lazy('./games/horses-boost.js'), art: lobby.artHorses },
  { id: 'baccarat', name: 'Baccarat', cat: 'table', blurb: 'Player, Banker or Tie · 98.9% best bet', mod: lazy('./games/baccarat.js'), art: lobby.artBaccarat },
  { id: 'baccaratboost', name: 'Baccarat Boost', cat: 'bonus', blurb: 'Player-favored · Player, Banker or Tie · 102% return', mod: lazy('./games/baccarat-boost.js'), art: lobby.artBaccarat },
  { id: 'threecard', name: 'Three Card Poker', cat: 'table', blurb: 'Ante, then play or fold · ante bonus · 98% return', mod: lazy('./games/threecard.js'), art: lobby.artThreeCard },
  { id: 'threecardboost', name: 'Three Card Poker Boost', cat: 'bonus', blurb: 'Player-favored · ante, then play or fold · 102% return', mod: lazy('./games/threecard-boost.js'), art: lobby.artThreeCard },
  { id: 'sicbo', name: 'Sic Bo', cat: 'table', blurb: 'Three dice · small, big or a single number · 97% return', mod: lazy('./games/sicbo.js'), art: gameArt.artSicBo },
  { id: 'sicboboost', name: 'Sic Bo Boost', cat: 'bonus', blurb: 'Player-favored · three dice · 102% return', mod: lazy('./games/sicbo-boost.js'), art: gameArt.artSicBo },
  { id: 'repeatroll', name: 'Repeat Roll', cat: 'table', blurb: 'Roll until a face repeats · pick the count · 96% return', mod: lazy('./games/repeatroll.js'), art: lobby.artRepeatRoll },
  { id: 'repeatrollboost', name: 'Repeat Roll Boost', cat: 'bonus', blurb: 'Player-favored · roll until a face repeats · 102% return', mod: lazy('./games/repeatroll-boost.js'), art: lobby.artRepeatRoll },
  { id: 'topdie', name: 'Top Die', cat: 'table', blurb: 'Three dice · predict the highest · 96% return', mod: lazy('./games/topdie.js'), art: gameArt.artTopDie },
  { id: 'topdieboost', name: 'Top Die Boost', cat: 'bonus', blurb: 'Player-favored · three dice · predict the highest · 102% return', mod: lazy('./games/topdie-boost.js'), art: gameArt.artTopDie },
  { id: 'craps', name: 'Craps', cat: 'table', blurb: 'Pass line · come-out and point · 98.6% return', mod: lazy('./games/craps.js'), art: lobby.artCraps },
  { id: 'crapsboost', name: 'Craps Boost', cat: 'bonus', blurb: 'Player-favored · pass line · 102% return', mod: lazy('./games/craps-boost.js'), art: lobby.artCraps },
  { id: 'gemstack', name: 'Gem Stack', cat: 'arcade', blurb: 'Free play · no tokens · stack the gems', mod: lazy('./games/gemstack.js'), art: lobby.artGemStack },
  { id: 'gembreaker', name: 'Gem Breaker', cat: 'arcade', blurb: 'Free play · breakout · break the gems', mod: lazy('./games/gembreaker.js'), art: lobby.artGemBreaker },
  { id: 'bingo', name: 'Bingo', cat: 'arcade', blurb: 'Free play · call the balls · complete a line', mod: lazy('./games/bingo.js'), art: lobby.artBingo },
  { id: 'marbles', name: 'Marble Race', cat: 'arcade', blurb: 'Free play · back a marble · the ramps decide', mod: lazy('./games/marbles.js'), art: lobby.artMarbles },
  { id: 'lottery', name: 'Lucky Numbers', cat: 'arcade', blurb: 'Free play · six of forty-nine · the exact odds', mod: lazy('./games/lottery.js'), art: lobby.artLottery },
  { id: 'penalty', name: 'Penalty Shootout', cat: 'arcade', blurb: 'Free play · beat the keeper · build a streak', mod: lazy('./games/penalty.js'), art: lobby.artPenalty },
  { id: 'gemswap', name: 'Gem Swap', cat: 'arcade', blurb: 'Free play · match three · cascades', mod: lazy('./games/gemswap.js'), art: lobby.artGemSwap },
  { id: 'pachinko', name: 'Pachinko', cat: 'arcade', blurb: 'Free play · drop the balls · watch the bins fill', mod: lazy('./games/pachinko.js'), art: lobby.artPachinko },
  { id: 'coinpusher', name: 'Coin Pusher', cat: 'arcade', blurb: 'Free play · no tokens · push the coins off', mod: lazy('./games/coinpusher.js'), art: lobby.artCoinPusher },
  { id: 'fivecard', name: 'Five Card Deal', cat: 'table', blurb: 'Five cards · best hand pays · 96.18% return', mod: lazy('./games/fivecard.js'), art: lobby.artFive5 },
  { id: 'fivecardboost', name: 'Five Card Deal Boost', cat: 'bonus', blurb: 'Player-favored · five cards · best hand pays · 102% return', mod: lazy('./games/fivecard-boost.js'), art: lobby.artFive5 },
  { id: 'triple', name: 'Triple Seven', cat: 'slots', blurb: 'Three reels · one line · 96.11% return', mod: lazy('./games/triple.js'), art: lobby.artTriple },
  { id: 'pickbox', name: 'Pick a Box', cat: 'table', blurb: 'Instant win · six boxes · 96% return', mod: lazy('./games/pickbox.js'), art: lobby.artPickBox },
  { id: 'pickboxboost', name: 'Pick a Box Boost', cat: 'bonus', blurb: 'Player-favored · six boxes · 102% return', mod: lazy('./games/pickbox-boost.js'), art: lobby.artPickBox },
  { id: 'twodice', name: 'Two Dice Total', cat: 'table', blurb: 'Pick the total of two dice · about 96% return', mod: lazy('./games/twodice.js'), art: lobby.artTwoDice },
  { id: 'lucky5', name: 'Lucky Five', cat: 'slots', blurb: 'Five reels · three lines · 96.19% return', mod: lazy('./games/lucky5.js'), art: gameArt.artLuckyFive },
  { id: 'tripleboost', name: 'Triple Seven Boost', cat: 'bonus', blurb: 'Player-favored · three reels · 102% return', mod: lazy('./games/triple-boost.js'), art: lobby.artTriple },
  { id: 'nudge', name: 'Nudge Reels', cat: 'slots', blurb: 'Three reels · one line · nudge a near miss · 96% return', mod: lazy('./games/nudge.js'), art: lobby.artNudge },
  { id: 'nudgeboost', name: 'Nudge Reels Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · nudge a near miss · 102% return', mod: lazy('./games/nudge-boost.js'), art: lobby.artNudge },
  { id: 'reddog', name: 'Red Dog', cat: 'table', blurb: 'Two cards, then a spread · 96% return', mod: lazy('./games/reddog.js'), art: lobby.artRedDog },
  { id: 'reddogboost', name: 'Red Dog Boost', cat: 'bonus', blurb: 'Player-favored · two-card spread · 102% return', mod: lazy('./games/reddog-boost.js'), art: lobby.artRedDog },
  { id: 'sixsymbols', name: 'Six Symbols', cat: 'table', blurb: 'Three dice · six symbols · 96.13% return', mod: lazy('./games/symbols.js'), art: lobby.artSixSymbols },
  { id: 'sixsymbolsboost', name: 'Six Symbols Boost', cat: 'bonus', blurb: 'Player-favored · three dice · 102% return', mod: lazy('./games/symbols-boost.js'), art: lobby.artSixSymbols },
  { id: 'twodiceboost', name: 'Two Dice Total Boost', cat: 'bonus', blurb: 'Player-favored · two dice · about 102% return', mod: lazy('./games/twodice-boost.js'), art: lobby.artTwoDice },
  { id: 'ladder', name: 'Ladder', cat: 'table', blurb: 'Climb five rungs · cash out any time · 96% return', mod: lazy('./games/ladder.js'), art: gameArt.artLadderRungs },
  { id: 'ladderboost', name: 'Ladder Boost', cat: 'bonus', blurb: 'Player-favored · climb five rungs · 102% return', mod: lazy('./games/ladder-boost.js'), art: gameArt.artLadderRungs },
  { id: 'overunder', name: 'Over or Under Seven', cat: 'table', blurb: 'Two dice · over or under · a seven loses both · 95.83% return', mod: lazy('./games/overunder.js'), art: lobby.artOverUnder },
  { id: 'overunderboost', name: 'Over or Under Seven Boost', cat: 'bonus', blurb: 'Player-favored · two dice · 102% return', mod: lazy('./games/overunder-boost.js'), art: lobby.artOverUnder },
  { id: 'lucky5boost', name: 'Lucky Five Boost', cat: 'bonus', blurb: 'Player-favored · five reels · three lines · 102% return', mod: lazy('./games/lucky5-boost.js'), art: gameArt.artLuckyFive },
  { id: 'samecolor', name: 'Same Color Pair', cat: 'table', blurb: 'Two cards · both red or both black · 96.08% return', mod: lazy('./games/samecolor.js'), art: lobby.artSameColour },
  { id: 'samecolorboost', name: 'Same Color Pair Boost', cat: 'bonus', blurb: 'Player-favored · two cards · both red or both black pays 1.08× · 102% return', mod: lazy('./games/samecolor-boost.js'), art: lobby.artSameColour },
  { id: 'sixcount', name: 'Six Count', cat: 'table', blurb: 'Four dice · count the sixes · 95.99% return', mod: lazy('./games/sixcount.js'), art: lobby.artSixCount },
  { id: 'sixcountboost', name: 'Six Count Boost', cat: 'bonus', blurb: 'Player-favored · four dice · count the sixes · 102% return', mod: lazy('./games/sixcount-boost.js'), art: lobby.artSixCount },
  { id: 'coinstreak', name: 'Coin Streak', cat: 'table', blurb: 'Five coin flips · cash out any time · 96% return', mod: lazy('./games/coinstreak.js'), art: lobby.artCoinStreak },
  { id: 'coinstreakboost', name: 'Coin Streak Boost', cat: 'bonus', blurb: 'Player-favored · five coin flips · cash out any time · 102% return', mod: lazy('./games/coinstreak-boost.js'), art: lobby.artCoinStreak },
  { id: 'diceduel', name: 'Dice Duel', cat: 'table', blurb: 'You vs the house · two dice each · push on a tie · 96% return', mod: lazy('./games/diceduel.js'), art: lobby.artDiceDuel },
  { id: 'diceduelboost', name: 'Dice Duel Boost', cat: 'bonus', blurb: 'Player-favored · you vs the house · two dice each · higher total pays 1.05× · 102% return', mod: lazy('./games/diceduel-boost.js'), art: lobby.artDiceDuel },
  { id: 'pickthree', name: 'Pick Three of Ten', cat: 'table', blurb: 'Pick three of ten · two or three matches pay · 96% return', mod: lazy('./games/pickthree.js'), art: gameArt.artPickThreeOfTen },
  { id: 'pickthreeboost', name: 'Pick Three of Ten Boost', cat: 'bonus', blurb: 'Pick three of ten · two match pays 4.25× · 102% return', mod: lazy('./games/pickthree-boost.js'), art: gameArt.artPickThreeOfTen },
  { id: 'doubles', name: 'Lucky Doubles', cat: 'table', blurb: 'Two dice · matching faces win 4.76× · 96% return', mod: lazy('./games/doubles.js'), art: lobby.artDoubles },
  { id: 'acehunt', name: 'Ace Hunt', cat: 'table', blurb: 'One card · find an ace · 11.5× · 96% return', mod: lazy('./games/acehunt.js'), art: lobby.artAceHunt },
  { id: 'suithunt', name: 'Suit Hunt', cat: 'table', blurb: 'Pick a suit · one card · 2.84× · 96% return', mod: lazy('./games/suithunt.js'), art: lobby.artSuitHunt },
  { id: 'wildtriple', name: 'Crown Wild Triple', cat: 'slots', blurb: 'Three reels · one line · crowns are wild · 95.90% return', mod: lazy('./games/wildtriple.js'), art: lobby.artWildTriple },
  { id: 'wildtripleboost', name: 'Crown Wild Triple Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · wild crowns · three cherries 17.94 to 1 · 102% return', mod: lazy('./games/wildtriple-boost.js'), art: lobby.artWildTripleBoost },
  { id: 'bellbonus', name: 'Bell Bonus', cat: 'slots', blurb: 'Three reels · three bells give a free spin · 96.03% return', mod: lazy('./games/bellbonus.js'), art: lobby.artBellBonus },
  { id: 'bellbonusboost', name: 'Bell Bonus Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three reels · free spin on three bells · 102% return', mod: lazy('./games/bellbonus-boost.js'), art: lobby.artBellBonus },
  { id: 'stardouble', name: 'Star Double', cat: 'slots', blurb: 'Three reels · stars are wild and double a win · 96.18% return', mod: lazy('./games/stardouble.js'), art: lobby.artStarDouble },
  { id: 'stardoubleboost', name: 'Star Double Boost', cat: 'bonus', blurb: 'Three reels · stars are wild and double a win · 102% return', mod: lazy('./games/stardouble-boost.js'), art: lobby.artStarDouble },
  { id: 'rising', name: 'Rising Three', cat: 'table', blurb: 'Three cards · each higher than the last · 95.94% return', mod: lazy('./games/rising.js'), art: lobby.artRising },
  { id: 'risingboost', name: 'Rising Three Boost', cat: 'bonus', blurb: 'Player-favored · three cards · each higher than the last pays 6.39× · 102% return', mod: lazy('./games/rising-boost.js'), art: lobby.artRising },
  { id: 'switchgrid', name: 'Switch Grid', cat: 'table', badge: 'NEW', blurb: 'A scrambled grid of lights · fewest presses to clear it · 96% return', mod: lazy('./games/switchgrid.js'), art: gameArt.artSwitchGrid },
  { id: 'switchgridboost', name: 'Switch Grid Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · scrambled lights · a dark grid pays 421.82× · 102% return', mod: lazy('./games/switchgrid-boost.js'), art: gameArt.artSwitchGrid },
  { id: 'geartrain', name: 'Gear Train', cat: 'table', badge: 'NEW', blurb: 'Three meshed gears · more turns to line up pays more · 96% return', mod: lazy('./games/geartrain.js'), art: gameArt.artGearTrain },
  { id: 'geartrainboost', name: 'Gear Train Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three meshed gears · long trains pay 9.39× · 102% return', mod: lazy('./games/geartrain-boost.js'), art: gameArt.artGearTrain },
  { id: 'cheapestroute', name: 'Cheapest Route', cat: 'table', badge: 'NEW', blurb: 'A grid of tolls · the cheapest route pays · 96% return', mod: lazy('./games/cheapestroute.js'), art: gameArt.artCheapestRoute },
  { id: 'cheapestrouteboost', name: 'Cheapest Route Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a grid of tolls · costs 12 and 13+ pay more · 102% return', mod: lazy('./games/cheapestroute-boost.js'), art: gameArt.artCheapestRoute },
  { id: 'symmetrygrid', name: 'Symmetry Grid', cat: 'table', badge: 'NEW', blurb: 'A light and dark grid · turned and flipped · symmetry pays · 96% return', mod: lazy('./games/symmetrygrid.js'), art: gameArt.artSymmetryGrid },
  { id: 'symmetrygridboost', name: 'Symmetry Grid Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a light and dark grid · all eight symmetries pay 19.08× · 102% return', mod: lazy('./games/symmetrygrid-boost.js'), art: gameArt.artSymmetryGrid },
  { id: 'mirrormaze', name: 'Mirror Maze', cat: 'table', badge: 'NEW', blurb: 'A beam bounces off mirrors · more bounces pay more · 96% return', mod: lazy('./games/mirrormaze.js'), art: gameArt.artMirrorMaze },
  { id: 'mirrormazeboost', name: 'Mirror Maze Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a beam and mirrors · a long path pays 15.84× · 102% return', mod: lazy('./games/mirrormaze-boost.js'), art: gameArt.artMirrorMaze },
  { id: 'tidepools', name: 'Tide Pools', cat: 'table', badge: 'NEW', blurb: 'Six columns · rain fills the dips · more water pays more · 96% return', mod: lazy('./games/tidepools.js'), art: gameArt.artTidePools },
  { id: 'tidepoolsboost', name: 'Tide Pools Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six columns and rain · a flood pays 13.22× · 102% return', mod: lazy('./games/tidepools-boost.js'), art: gameArt.artTidePools },
  { id: 'roombooking', name: 'Room Booking', cat: 'table', badge: 'NEW', blurb: 'Five bookings sorted into rooms · fewer rooms pays big · 96% return', mod: lazy('./games/roombooking.js'), art: gameArt.artRoomBooking },
  { id: 'roombookingboost', name: 'Room Booking Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five bookings and rooms · one room pays 63.83× · 102% return', mod: lazy('./games/roombooking-boost.js'), art: gameArt.artRoomBooking },
  { id: 'mapcolors', name: 'Map Colors', cat: 'table', badge: 'NEW', blurb: 'Six regions · fewest colors that keep neighbors apart pays · 96% return', mod: lazy('./games/mapcolors.js'), art: gameArt.artMapColors },
  { id: 'mapcolorsboost', name: 'Map Colors Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six regions and colors · a rare map pays 1,699.28× · 102% return', mod: lazy('./games/mapcolors-boost.js'), art: gameArt.artMapColors },
  { id: 'hailstone', name: 'Hailstone', cat: 'table', badge: 'NEW', blurb: 'Halve or triple plus one down to 1 · long falls pay more · 96% return', mod: lazy('./games/hailstone.js'), art: gameArt.artHailstone },
  { id: 'treeheight', name: 'Tree Height', cat: 'table', badge: 'NEW', blurb: 'Seven keys grow a search tree · balanced or bare pays most · 96% return', mod: lazy('./games/treeheight.js'), art: gameArt.artTreeHeight },
  { id: 'treeheightboost', name: 'Tree Height Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a search tree of seven keys · a bare chain pays 22× · 102% return', mod: lazy('./games/treeheight-boost.js'), art: gameArt.artTreeHeight },
  { id: 'stacksort', name: 'Stack Sort', cat: 'table', badge: 'NEW', blurb: 'Six tiles through a stack until sorted · few or many passes pay most · 96% return', mod: lazy('./games/stacksort.js'), art: gameArt.artStackSort },
  { id: 'stacksortboost', name: 'Stack Sort Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · sort six tiles through a stack · already sorted pays 17.22× · 102% return', mod: lazy('./games/stacksort-boost.js'), art: gameArt.artStackSort },
  { id: 'heapswaps', name: 'Heap Swaps', cat: 'table', badge: 'NEW', blurb: 'Seven keys into a min-heap · count the swaps · none or a storm pays most · 96% return', mod: lazy('./games/heapswaps.js'), art: gameArt.artHeapSwaps },
  { id: 'heapswapsboost', name: 'Heap Swaps Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · seven keys into a min-heap · a swap storm pays 97.8× · 102% return', mod: lazy('./games/heapswaps-boost.js'), art: gameArt.artHeapSwaps },
  { id: 'linkup', name: 'Link Up', cat: 'table', badge: 'NEW', blurb: 'Seven links among eight points · the biggest group pays · scattered pays most · 96% return', mod: lazy('./games/linkup.js'), art: gameArt.artLinkUp },
  { id: 'linkupboost', name: 'Link Up Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · seven links among eight points · a scattered picture pays 990.88× · 102% return', mod: lazy('./games/linkup-boost.js'), art: gameArt.artLinkUp },
  { id: 'towermoves', name: 'Tower Moves', cat: 'table', badge: 'NEW', blurb: 'Four disks on three pegs · solved in the fewest moves · a built tower pays most · 96% return', mod: lazy('./games/towermoves.js'), art: gameArt.artTowerMoves },
  { id: 'towermovesboost', name: 'Tower Moves Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · four disks on three pegs · a built tower pays 30.02× · 102% return', mod: lazy('./games/towermoves-boost.js'), art: gameArt.artTowerMoves },
  { id: 'pancakesort', name: 'Pancake Sort', cat: 'table', badge: 'NEW', blurb: 'Six pancakes sorted by flips · sorted or seven flips pays most · 96% return', mod: lazy('./games/pancakesort.js'), art: gameArt.artPancakeSort },
  { id: 'pancakesortboost', name: 'Pancake Sort Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six pancakes sorted by flips · seven flips pays 111.6× · 102% return', mod: lazy('./games/pancakesort-boost.js'), art: gameArt.artPancakeSort },
  { id: 'nimheaps', name: 'Nim Heaps', cat: 'table', badge: 'NEW', blurb: 'Three heaps of Nim · the winning move pays by its size · 96% return', mod: lazy('./games/nimheaps.js'), art: gameArt.artNimHeaps },
  { id: 'nimheapsboost', name: 'Nim Heaps Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three heaps of Nim · a seven-stick move pays 14.82× · 102% return', mod: lazy('./games/nimheaps-boost.js'), art: gameArt.artNimHeaps },
  { id: 'slidepuzzle', name: 'Slide Puzzle', cat: 'table', badge: 'NEW', blurb: 'A 2 by 3 sliding puzzle solved in the fewest moves · easy or hardest pays most · 96% return', mod: lazy('./games/slidepuzzle.js'), art: gameArt.artSlidePuzzle },
  { id: 'slidepuzzleboost', name: 'Slide Puzzle Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a 2 by 3 sliding puzzle · the hardest pays 19.05× · 102% return', mod: lazy('./games/slidepuzzle-boost.js'), art: gameArt.artSlidePuzzle },
  { id: 'latincheck', name: 'Latin Check', cat: 'table', badge: 'NEW', blurb: 'A 3 by 3 grid of three symbols · count the complete rows and columns · 96% return', mod: lazy('./games/latincheck.js'), art: gameArt.artLatinCheck },
  { id: 'latincheckboost', name: 'Latin Check Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a 3 by 3 grid of three symbols · a Latin square pays 163.56× · 102% return', mod: lazy('./games/latincheck-boost.js'), art: gameArt.artLatinCheck },
  { id: 'roundrobin', name: 'Round Robin', cat: 'table', badge: 'NEW', blurb: 'Five players, ten matches · a tie at the top pays most · 96% return', mod: lazy('./games/roundrobin.js'), art: gameArt.artRoundRobin },
  { id: 'roundrobinboost', name: 'Round Robin Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five players, ten matches · everyone level pays 10.67× · 102% return', mod: lazy('./games/roundrobin-boost.js'), art: gameArt.artRoundRobin },
  { id: 'codebreaker', name: 'Code Breaker', cat: 'table', badge: 'NEW', blurb: 'A secret code and a guess · black and white marks · cracking it pays most · 96% return', mod: lazy('./games/codebreaker.js'), art: gameArt.artCodeBreaker },
  { id: 'codebreakerboost', name: 'Code Breaker Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a secret code and a guess · a cracked code pays 25.44× · 102% return', mod: lazy('./games/codebreaker-boost.js'), art: gameArt.artCodeBreaker },
  { id: 'magicsquare', name: 'Magic Square', cat: 'table', badge: 'NEW', blurb: 'The numbers 1 to 9 on a board · count the lines that add to 15 · a magic square pays 4,348× · 96% return', mod: lazy('./games/magicsquare.js'), art: gameArt.artMagicSquare },
  { id: 'magicsquareboost', name: 'Magic Square Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · the numbers 1 to 9 on a board · a magic square pays 7,070× · 102% return', mod: lazy('./games/magicsquare-boost.js'), art: gameArt.artMagicSquare },
  { id: 'subsetsum', name: 'Subset Sum', cat: 'table', badge: 'NEW', blurb: 'Six numbers, target 10 · count the subsets that add up · ten or more pays 34.83× · 96% return', mod: lazy('./games/subsetsum.js'), art: gameArt.artSubsetSum },
  { id: 'subsetsumboost', name: 'Subset Sum Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six numbers, target 10 · ten or more subsets pay 69.23× · 102% return', mod: lazy('./games/subsetsum-boost.js'), art: gameArt.artSubsetSum },
  { id: 'pairingup', name: 'Pairing Up', cat: 'table', badge: 'NEW', blurb: 'Four people, four jobs, random links · the biggest pairing pays · 96% return', mod: lazy('./games/pairingup.js'), art: gameArt.artPairingUp },
  { id: 'pairingupboost', name: 'Pairing Up Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · four people, four jobs · many ways to pair everyone pays 24.42× · 102% return', mod: lazy('./games/pairingup-boost.js'), art: gameArt.artPairingUp },
  { id: 'mirrorrun', name: 'Mirror Run', cat: 'table', badge: 'NEW', blurb: 'Seven symbols in a row · the longest run that reads the same backwards pays · 96% return', mod: lazy('./games/mirrorrun.js'), art: gameArt.artMirrorRun },
  { id: 'mirrorrunboost', name: 'Mirror Run Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · seven symbols in a row · a whole-row mirror pays 7× · 102% return', mod: lazy('./games/mirrorrun-boost.js'), art: gameArt.artMirrorRun },
  { id: 'ladderclimb', name: 'Ladder Climb', cat: 'table', badge: 'NEW', blurb: 'Five rails, six levels of rungs · the rail the marker ends on pays · 96% return', mod: lazy('./games/ladderclimb.js'), art: gameArt.artLadderClimb },
  { id: 'ladderclimbboost', name: 'Ladder Climb Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five rails, six levels · the far rail pays 5.27× · 102% return', mod: lazy('./games/ladderclimb-boost.js'), art: gameArt.artLadderClimb },
  { id: 'chainreact', name: 'Chain Reaction', cat: 'table', badge: 'NEW', blurb: 'Eight colored cells · runs of three pop and the gap closes · the bigger the chain, the more it pays · 96% return', mod: lazy('./games/chainreact.js'), art: gameArt.artChainReact },
  { id: 'chainreactboost', name: 'Chain Reaction Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · eight colored cells · a clean sweep pays 43.62× · 102% return', mod: lazy('./games/chainreact-boost.js'), art: gameArt.artChainReact },
  { id: 'waterjugs', name: 'Water Jugs', cat: 'table', badge: 'NEW', blurb: 'A 3-unit and a 5-unit jug, six random moves · the water left pays · 96% return', mod: lazy('./games/waterjugs.js'), art: gameArt.artWaterJugs },
  { id: 'waterjugsboost', name: 'Water Jugs Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a 3-unit and a 5-unit jug · a rare total pays 158.66× · 102% return', mod: lazy('./games/waterjugs-boost.js'), art: gameArt.artWaterJugs },
  { id: 'bitflip', name: 'Bit Flip Lights', cat: 'table', badge: 'NEW', blurb: 'A 3×3 grid of lights, four random presses · the lights left on pay · 96% return', mod: lazy('./games/bitflip.js'), art: gameArt.artBitFlip },
  { id: 'bitflipboost', name: 'Bit Flip Lights Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a 3×3 grid of lights · all dark pays 8.06× · 102% return', mod: lazy('./games/bitflip-boost.js'), art: gameArt.artBitFlip },
  { id: 'stablematch', name: 'Stable Marriage', cat: 'table', badge: 'NEW', blurb: 'Three men, three women, ranked lists · count the stable matchings · 96% return', mod: lazy('./games/stablematch.js'), art: gameArt.artStableMatch },
  { id: 'stablematchboost', name: 'Stable Marriage Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three men, three women · a rare match pays 33.18× · 102% return', mod: lazy('./games/stablematch-boost.js'), art: gameArt.artStableMatch },
  { id: 'parkinglot', name: 'Parking Lot', cat: 'table', badge: 'NEW', blurb: 'Six cars, six spots on a one-way street · the cars turned away pay · 96% return', mod: lazy('./games/parkinglot.js'), art: gameArt.artParkingLot },
  { id: 'parkinglotboost', name: 'Parking Lot Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six cars, six spots · a gridlock pays 363.92× · 102% return', mod: lazy('./games/parkinglot-boost.js'), art: gameArt.artParkingLot },
  { id: 'longestclimb', name: 'Longest Climb', cat: 'table', badge: 'NEW', blurb: 'Nine shuffled tiles · the longest climb, each bigger than the last, pays · 96% return', mod: lazy('./games/longestclimb.js'), art: gameArt.artLongestClimb },
  { id: 'longestclimbboost', name: 'Longest Climb Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · nine shuffled tiles · a full climb pays 19,142.85× · 102% return', mod: lazy('./games/longestclimb-boost.js'), art: gameArt.artLongestClimb },
  { id: 'cointowers', name: 'Coin Towers', cat: 'table', badge: 'NEW', blurb: 'Six coins on six piles, then Bulgarian solitaire to 3-2-1 · the rounds it takes pay\u00a0· 96% return', mod: lazy('./games/cointowers.js'), art: gameArt.artCoinTowers },
  { id: 'cointowersboost', name: 'Coin Towers Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six coins, Bulgarian solitaire · a quick staircase pays 9.46× · 102% return', mod: lazy('./games/cointowers-boost.js'), art: gameArt.artCoinTowers },
  { id: 'bridgehands', name: 'Bridge Hands', cat: 'table', badge: 'NEW', blurb: 'Five cards dealt · how they split among the suits pays · a flush pays 100.8× · 96% return', mod: lazy('./games/bridgehands.js'), art: gameArt.artBridgeHands },
  { id: 'bridgehandsboost', name: 'Bridge Hands Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five cards, suit shapes · a flush pays 118.41× · 102% return', mod: lazy('./games/bridgehands-boost.js'), art: gameArt.artBridgeHands },
  { id: 'ropeknots', name: 'Rope Knots', cat: 'table', badge: 'NEW', blurb: 'Seven ropes, 14 ends tied at random · the loops they make pay · 96% return', mod: lazy('./games/ropeknots.js'), art: gameArt.artRopeKnots },
  { id: 'ropeknotsboost', name: 'Rope Knots Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · seven ropes, random knots · seven loops pay 7,288.9× · 102% return', mod: lazy('./games/ropeknots-boost.js'), art: gameArt.artRopeKnots },
  { id: 'lanternrow', name: 'Lantern Row', cat: 'table', badge: 'NEW', blurb: 'Twelve lanterns, lit or dark · the longest dark gap pays · 96% return', mod: lazy('./games/lanternrow.js'), art: gameArt.artLanternRow },
  { id: 'lanternrowboost', name: 'Lantern Row Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · twelve lanterns · a long dark gap pays 44.44× · 102% return', mod: lazy('./games/lanternrow-boost.js'), art: gameArt.artLanternRow },
  { id: 'elevatorstops', name: 'Elevator Stops', cat: 'table', badge: 'NEW', blurb: 'Six riders press one of eight floors · the different floors the lift stops at pay · 96% return', mod: lazy('./games/elevatorstops.js'), art: gameArt.artElevatorStops },
  { id: 'elevatorstopsboost', name: 'Elevator Stops Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six riders, eight floors · one stop pays 1,041.36× · 102% return', mod: lazy('./games/elevatorstops-boost.js'), art: gameArt.artElevatorStops },
  { id: 'tilespiral', name: 'Tile Spiral', cat: 'table', badge: 'NEW', blurb: 'Nine tiles on a 3×3 board, read in a spiral · the steps up pay · 96% return', mod: lazy('./games/tilespiral.js'), art: gameArt.artTileSpiral },
  { id: 'tilespiralboost', name: 'Tile Spiral Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · nine tiles, spiral reading · a straight line pays 10,313.5× · 102% return', mod: lazy('./games/tilespiral-boost.js'), art: gameArt.artTileSpiral },
  { id: 'dominolinks', name: 'Domino Links', cat: 'table', badge: 'NEW', blurb: 'Five dominoes with three-color ends · matching neighbors link up · the chain pays · 96% return', mod: lazy('./games/dominolinks.js'), art: gameArt.artDominoLinks },
  { id: 'dominolinksboost', name: 'Domino Links Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five three-color dominoes · a full chain pays 17.02× · 102% return', mod: lazy('./games/dominolinks-boost.js'), art: gameArt.artDominoLinks },
  { id: 'seatingchart', name: 'Seating Chart', cat: 'table', badge: 'NEW', blurb: 'Five couples seated at random in ten seats · the couples side by side pay · 96% return', mod: lazy('./games/seatingchart.js'), art: gameArt.artSeatingChart },
  { id: 'seatingchartboost', name: 'Seating Chart Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five couples, ten seats · all together pays 85.1× · 102% return', mod: lazy('./games/seatingchart-boost.js'), art: gameArt.artSeatingChart },
  { id: 'weighingscale', name: 'Weighing Scale', cat: 'table', badge: 'NEW', blurb: 'Ten weights on two pans · the size of the tip pays · 96% return', mod: lazy('./games/weighingscale.js'), art: gameArt.artWeighingScale },
  { id: 'weighingscaleboost', name: 'Weighing Scale Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · ten weights, two pans · a big tip pays 16.02× · 102% return', mod: lazy('./games/weighingscale-boost.js'), art: gameArt.artWeighingScale },
  { id: 'beadstring', name: 'Bead String', cat: 'table', badge: 'NEW', blurb: 'Twelve two-color beads on a necklace · repeat and mirror symmetry pay · 96% return', mod: lazy('./games/beadstring.js'), art: gameArt.artBeadString },
  { id: 'beadstringboost', name: 'Bead String Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · twelve beads, necklace symmetry · all one color pays 223.06× · 102% return', mod: lazy('./games/beadstring-boost.js'), art: gameArt.artBeadString },
  { id: 'tightrope', name: 'Tightrope', cat: 'table', badge: 'NEW', blurb: 'A marker on a rope, one coin flip per step · the step it falls on pays · 96% return', mod: lazy('./games/tightrope.js'), art: gameArt.artTightrope },
  { id: 'tightropeboost', name: 'Tightrope Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a marker on a rope · a long walk pays 2.6× · 102% return', mod: lazy('./games/tightrope-boost.js'), art: gameArt.artTightrope },
  { id: 'rollingdie', name: 'Rolling Die', cat: 'table', badge: 'NEW', blurb: 'A die rolled six times in random directions · the total of the top faces, and its distance from 21, pays · 96% return', mod: lazy('./games/rollingdie.js'), art: gameArt.artRollingDie },
  { id: 'rollingdieboost', name: 'Rolling Die Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a die rolled six times · a far-off total pays 12.17× · 102% return', mod: lazy('./games/rollingdie-boost.js'), art: gameArt.artRollingDie },
  { id: 'tugofwar', name: 'Tug of War', cat: 'table', badge: 'NEW', blurb: 'Red and Blue roll a die each round · the flag moves by the difference · how far it ends from the middle pays · 96% return', mod: lazy('./games/tugofwar.js'), art: gameArt.artTugOfWar },
  { id: 'tugofwarboost', name: 'Tug of War Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · Red against Blue, four rounds · a runaway flag pays 42.52× · 102% return', mod: lazy('./games/tugofwar-boost.js'), art: gameArt.artTugOfWar },
  { id: 'hatcheck', name: 'Hat Check', cat: 'table', badge: 'NEW', blurb: 'Seven hats handed back at random · the guests who get their own hat pay · 96% return', mod: lazy('./games/hatcheck.js'), art: gameArt.artHatCheck },
  { id: 'hatcheckboost', name: 'Hat Check Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · seven hats · all seven right pays 248.9× · 102% return', mod: lazy('./games/hatcheck-boost.js'), art: gameArt.artHatCheck },
  { id: 'dicehands', name: 'Dice Hands', cat: 'table', badge: 'NEW', blurb: 'Five dice ranked like a poker hand · five of a kind pays 168.16× · 96% return', mod: lazy('./games/dicehands.js'), art: gameArt.artDiceHands },
  { id: 'dicehandsboost', name: 'Dice Hands Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five dice, poker hands · five of a kind pays 179.92× · 102% return', mod: lazy('./games/dicehands-boost.js'), art: gameArt.artDiceHands },
  { id: 'oddone', name: 'Odd One Out', cat: 'table', badge: 'NEW', blurb: 'Five dice, and the faces that show only once pay · no odd one pays 11.16× · 96% return', mod: lazy('./games/oddone.js'), art: gameArt.artOddOne },
  { id: 'oddoneboost', name: 'Odd One Out Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five dice, lone faces pay · no odd one pays 12.17× · 102% return', mod: lazy('./games/oddone-boost.js'), art: gameArt.artOddOne },
  { id: 'coupondice', name: 'Coupon Dice', cat: 'table', badge: 'NEW', blurb: 'Four dice, and the number of different faces pays · one face pays 24.36× · 96% return', mod: lazy('./games/coupondice.js'), art: gameArt.artCouponDice },
  { id: 'coupondiceboost', name: 'Coupon Dice Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · four dice, different faces pay · one face pays 25.07× · 102% return', mod: lazy('./games/coupondice-boost.js'), art: gameArt.artCouponDice },
  { id: 'ladderrungs', name: 'Ladder Rungs', cat: 'table', badge: 'NEW', blurb: 'Five dice in a row, and the longest climb of rising faces pays · five rising pays 198.36× · 96% return', mod: lazy('./games/ladderrungs.js'), art: gameArt.artDiceClimb },
  { id: 'ladderrungsboost', name: 'Ladder Rungs Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five dice, the longest climb pays · five rising pays 199.12× · 102% return', mod: lazy('./games/ladderrungs-boost.js'), art: gameArt.artDiceClimb },
  { id: 'mailboxmix', name: 'Mailbox Mix', cat: 'table', badge: 'NEW', blurb: 'Six letters mixed into six mailboxes, and the number of loops pays · six loops pays 109× · 96% return', mod: lazy('./games/mailboxmix.js'), art: gameArt.artMailboxMix },
  { id: 'mailboxmixboost', name: 'Mailbox Mix Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six mailboxes, loops pay · six loops pays 128.5× · 102% return', mod: lazy('./games/mailboxmix-boost.js'), art: gameArt.artMailboxMix },
  { id: 'pairingdice', name: 'Pairing Dice', cat: 'table', badge: 'NEW', blurb: 'Six dice pair up by face, and the number of pairs pays · three pairs pays 5.46× · 96% return', mod: lazy('./games/pairingdice.js'), art: gameArt.artPairingDice },
  { id: 'pairingdiceboost', name: 'Pairing Dice Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six dice, pairs pay · three pairs pays 6.47× · 102% return', mod: lazy('./games/pairingdice-boost.js'), art: gameArt.artPairingDice },
  { id: 'lowdrop', name: 'Low Card Drop', cat: 'table', badge: 'NEW', blurb: 'Five dice, and the lowest face shown pays · a lowest 6 pays 279.66× · 96% return', mod: lazy('./games/lowdrop.js'), art: gameArt.artLowDrop },
  { id: 'lowdropboost', name: 'Low Card Drop Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five dice, the lowest face pays · a lowest 6 pays 578.72× · 102% return', mod: lazy('./games/lowdrop-boost.js'), art: gameArt.artLowDrop },
  { id: 'rundice', name: 'Run Dice', cat: 'table', badge: 'NEW', blurb: 'Five dice in a row, and the longest run of one face pays · five alike pays 274.16× · 96% return', mod: lazy('./games/rundice.js'), art: gameArt.artRunDice },
  { id: 'rundiceboost', name: 'Run Dice Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five dice, runs of one face pay · five alike pays 314.92× · 102% return', mod: lazy('./games/rundice-boost.js'), art: gameArt.artRunDice },
  { id: 'mirrordice', name: 'Mirror Dice', cat: 'table', badge: 'NEW', blurb: 'Six dice folded in the middle, and the mirror matches pay · three matches pays 22.36× · 96% return', mod: lazy('./games/mirrordice.js'), art: gameArt.artMirrorDice },
  { id: 'mirrordiceboost', name: 'Mirror Dice Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six dice, mirror matches pay · three matches pays 23.32× · 102% return', mod: lazy('./games/mirrordice-boost.js'), art: gameArt.artMirrorDice },
  { id: 'sumedge', name: 'Sum Edge', cat: 'table', badge: 'NEW', blurb: 'Three dice, and the farther the sum from the middle the more it pays · an edge sum pays 10.62× · 96% return', mod: lazy('./games/sumedge.js'), art: gameArt.artSumEdge },
  { id: 'sumedgeboost', name: 'Sum Edge Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three dice, far sums pay · an edge sum pays 11.44× · 102% return', mod: lazy('./games/sumedge-boost.js'), art: gameArt.artSumEdge },
  { id: 'gapdice', name: 'Gap Dice', cat: 'table', badge: 'NEW', blurb: 'Four dice put in order, and the biggest gap between neighbors pays · a gap of 5 pays 10× · 96% return', mod: lazy('./games/gapdice.js'), art: gameArt.artGapDice },
  { id: 'gapdiceboost', name: 'Gap Dice Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · four dice in order, big gaps pay · all alike pays 20.17× · 102% return', mod: lazy('./games/gapdice-boost.js'), art: gameArt.artGapDice },
  { id: 'spreaddice', name: 'Spread Dice', cat: 'table', badge: 'NEW', blurb: 'Four dice, and the spread from the lowest to the highest face pays · a spread of 0 pays 30.51× · 96% return', mod: lazy('./games/spreaddice.js'), art: gameArt.artSpreadDice },
  { id: 'spreaddiceboost', name: 'Spread Dice Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · four dice, the spread pays · a spread of 0 pays 30.67× · 102% return', mod: lazy('./games/spreaddice-boost.js'), art: gameArt.artSpreadDice },
  { id: 'evenoddsplit', name: 'Even Odd Split', cat: 'table', badge: 'NEW', blurb: 'Six dice, and the split between even and odd pays · all one parity pays 10.72× · 96% return', mod: lazy('./games/evenoddsplit.js'), art: gameArt.artEvenOddSplit },
  { id: 'evenoddsplitboost', name: 'Even Odd Split Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six dice, lopsided splits pay · all one parity pays 11.64× · 102% return', mod: lazy('./games/evenoddsplit-boost.js'), art: gameArt.artEvenOddSplit },
  { id: 'secondhigh', name: 'Second Highest', cat: 'table', badge: 'NEW', blurb: 'Four dice, and the second highest face pays · a second highest of 1 pays 8× · 96% return', mod: lazy('./games/secondhigh.js'), art: gameArt.artSecondHigh },
  { id: 'secondhighboost', name: 'Second Highest Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · four dice, the second highest pays · a second highest of 1 pays 8.01× · 102% return', mod: lazy('./games/secondhigh-boost.js'), art: gameArt.artSecondHigh },
  { id: 'dicedifference', name: 'Dice Difference', cat: 'table', badge: 'NEW', blurb: 'Two dice, and the difference between them pays · a difference of 5 pays 3.78× · 96% return', mod: lazy('./games/dicedifference.js'), art: gameArt.artDiceDifference },
  { id: 'dicedifferenceboost', name: 'Dice Difference Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · two dice, the difference pays · a difference of 5 pays 4.78× · 102% return', mod: lazy('./games/dicedifference-boost.js'), art: gameArt.artDiceDifference },
  { id: 'headsrow', name: 'Heads Row', cat: 'table', badge: 'NEW', blurb: 'Eight coins, and the longest row of heads pays · all eight heads pays 16.46× · 96% return', mod: lazy('./games/headsrow.js'), art: gameArt.artHeadsRow },
  { id: 'headsrowboost', name: 'Heads Row Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · eight coins, rows of heads pay · all eight heads pays 21.02× · 102% return', mod: lazy('./games/headsrow-boost.js'), art: gameArt.artHeadsRow },
  { id: 'cardpair', name: 'Card Pair Draw', cat: 'table', badge: 'NEW', blurb: 'Five cards drawn from twelve, and pairs or one color pay · all one color pays 10.36× · 96% return', mod: lazy('./games/cardpair.js'), art: gameArt.artCardPair },
  { id: 'cardpairboost', name: 'Card Pair Draw Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five cards from twelve, pairs pay · all one color pays 11.32× · 102% return', mod: lazy('./games/cardpair-boost.js'), art: gameArt.artCardPair },
  { id: 'luckypairs', name: 'Lucky Seven Pairs', cat: 'table', badge: 'NEW', blurb: 'Six dice in three pairs, and each pair adding to 7 or 11 pays · three lucky pairs pays 29.73× · 96% return', mod: lazy('./games/luckypairs.js'), art: gameArt.artLuckyPairs },
  { id: 'luckypairsboost', name: 'Lucky Seven Pairs Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three pairs of dice, 7 or 11 pays · three lucky pairs pays 33.57× · 102% return', mod: lazy('./games/luckypairs-boost.js'), art: gameArt.artLuckyPairs },
  { id: 'diceorder', name: 'Dice Order', cat: 'table', badge: 'NEW', blurb: 'Three dice in order, and three alike, a straight or a climb pays · three alike pays 10× · 96% return', mod: lazy('./games/diceorder.js'), art: gameArt.artDiceOrder },
  { id: 'diceorderboost', name: 'Dice Order Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three dice, patterns pay · a straight pays 1.74× · 102% return', mod: lazy('./games/diceorder-boost.js'), art: gameArt.artDiceOrder },
  { id: 'latticewalk', name: 'Lattice Walk', cat: 'table', badge: 'NEW', blurb: 'A walker crosses a grid on coin flips, and the exit cell pays · straight along an edge pays 5.11× · 96% return', mod: lazy('./games/latticewalk.js'), art: gameArt.artLatticeWalk },
  { id: 'latticewalkboost', name: 'Lattice Walk Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a coin-flip walk across a grid, exits pay · along an edge pays 5.12× · 102% return', mod: lazy('./games/latticewalk-boost.js'), art: gameArt.artLatticeWalk },
  { id: 'urndraw', name: 'Urn Draw', cat: 'table', badge: 'NEW', blurb: 'Three balls drawn from an urn of red, blue and one gold · two blue and the gold pays 6.6× · 96% return', mod: lazy('./games/urndraw.js'), art: gameArt.artUrnDraw },
  { id: 'urndrawboost', name: 'Urn Draw Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three balls from an urn, colors pay · two blue and the gold pays 7.4× · 102% return', mod: lazy('./games/urndraw-boost.js'), art: gameArt.artUrnDraw },
  { id: 'ropeslides', name: 'Ropes and Slides', cat: 'table', badge: 'NEW', blurb: 'Two dice move a token along a track with ropes and slides · the end square pays 1.54× · 96% return', mod: lazy('./games/ropeslides.js'), art: gameArt.artRopeSlides },
  { id: 'ropeslidesboost', name: 'Ropes and Slides Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · two dice, ropes and slides · the end square pays 1.78× · 102% return', mod: lazy('./games/ropeslides-boost.js'), art: gameArt.artRopeSlides },
  { id: 'threedoors', name: 'Three Doors', cat: 'table', badge: 'NEW', blurb: 'Pick a door, the host opens an empty one, then stay or switch · stay pays 2.88×, switch 1.44× · 96% return either way', mod: lazy('./games/threedoors.js'), art: gameArt.artThreeDoors },
  { id: 'threedoorsboost', name: 'Three Doors Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · pick a door, stay or switch · stay pays 3.06×, switch 1.53× · 102% return either way', mod: lazy('./games/threedoors-boost.js'), art: gameArt.artThreeDoors },
  { id: 'tilematch', name: 'Tile Match', cat: 'table', badge: 'NEW', blurb: 'Four tiles drawn from eight, and color pairs and the shape split pay · four colors of one shape pays 6.3× · 96% return', mod: lazy('./games/tilematch.js'), art: gameArt.artTileMatch },
  { id: 'tilematchboost', name: 'Tile Match Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · four tiles from eight, pairs and shapes pay · four colors of one shape pays 8.4× · 102% return', mod: lazy('./games/tilematch-boost.js'), art: gameArt.artTileMatch },
  { id: 'fourdoors', name: 'Four Doors', cat: 'table', badge: 'NEW', blurb: 'Pick a door, the host opens two empty ones, then stay or switch · stay pays 3.84×, switch 1.28× · 96% return either way', mod: lazy('./games/fourdoors.js'), art: gameArt.artFourDoors },
  { id: 'fourdoorsboost', name: 'Four Doors Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · four doors, stay or switch · stay pays 4.08×, switch 1.36× · 102% return either way', mod: lazy('./games/fourdoors-boost.js'), art: gameArt.artFourDoors },
  { id: 'treasuredig', name: 'Treasure Dig', cat: 'table', badge: 'NEW', blurb: 'Dig a square of a 3 by 3 field: a hit, near or far pays · corners pay 4.64× for a hit · 96% return on every square', mod: lazy('./games/treasuredig.js'), art: gameArt.artTreasureDig },
  { id: 'treasuredigboost', name: 'Treasure Dig Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · dig any square · corners pay 5.18× for a hit · 102% return on every square', mod: lazy('./games/treasuredig-boost.js'), art: gameArt.artTreasureDig },
  { id: 'hotcold', name: 'Hot and Cold', cat: 'table', badge: 'NEW', blurb: 'Pick a number from 1 to 9, exact, hot or cold pays · an exact edge pick pays 6.14× · 96% return on every number', mod: lazy('./games/hotcold.js'), art: gameArt.artHotCold },
  { id: 'hotcoldboost', name: 'Hot and Cold Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · pick a number from 1 to 9 · an exact edge pick pays 6.68× · 102% return on every number', mod: lazy('./games/hotcold-boost.js'), art: gameArt.artHotCold },
  { id: 'balloonpump', name: 'Balloon Pump', cat: 'table', badge: 'NEW', blurb: 'Choose how many pumps to go for before the balloon pops · 22 pumps pays 11.52× · 96% return on every target', mod: lazy('./games/balloonpump.js'), art: gameArt.artBalloonPump },
  { id: 'balloonpumpboost', name: 'Balloon Pump Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · choose how many pumps to go for · 22 pumps pays 12.24× · 102% return on every target', mod: lazy('./games/balloonpump-boost.js'), art: gameArt.artBalloonPump },
  { id: 'pairflip', name: 'Pair Flip', cat: 'table', badge: 'NEW', blurb: 'Twelve tiles hide six pairs: choose to flip 2, 3 or 4 · flip 2 and match pays 10.56× · 96% return in every mode', mod: lazy('./games/pairflip.js'), art: gameArt.artPairFlip },
  { id: 'pairflipboost', name: 'Pair Flip Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · flip 2, 3 or 4 tiles to find pairs · flip 2 and match pays 11.22× · 102% return in every mode', mod: lazy('./games/pairflip-boost.js'), art: gameArt.artPairFlip },
  { id: 'dialwindow', name: 'Dial Window', cat: 'table', badge: 'NEW', blurb: 'Choose a window on a twelve-sector dial and where it starts · one sector pays 11.52× · 96% return for every width', mod: lazy('./games/dialwindow.js'), art: gameArt.artDialWindow },
  { id: 'dialwindowboost', name: 'Dial Window Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · choose a window on a twelve-sector dial · one sector pays 12.24× · 102% return for every width', mod: lazy('./games/dialwindow-boost.js'), art: gameArt.artDialWindow },
  { id: 'bucketpick', name: 'Bucket Pick', cat: 'table', badge: 'NEW', blurb: 'Choose the bucket a ball will fall into through four rows of pegs · an end bucket pays 15.36× · 96% return for every bucket', mod: lazy('./games/bucketpick.js'), art: gameArt.artBucketPick },
  { id: 'bucketpickboost', name: 'Bucket Pick Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · choose the bucket a ball falls into · an end bucket pays 16.32× · 102% return for every bucket', mod: lazy('./games/bucketpick-boost.js'), art: gameArt.artBucketPick },
  { id: 'bracketpick', name: 'Bracket Pick', cat: 'table', badge: 'NEW', blurb: 'Choose the champion of a four-player knockout bracket · the long shot pays 5.76× · 96% return for every player', mod: lazy('./games/bracketpick.js'), art: gameArt.artBracketPick },
  { id: 'bracketpickboost', name: 'Bracket Pick Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · choose the champion of a four-player knockout · the long shot pays 6.12× · 102% return for every player', mod: lazy('./games/bracketpick-boost.js'), art: gameArt.artBracketPick },
  { id: 'trackpick', name: 'Track Pick', cat: 'table', badge: 'NEW', blurb: 'Choose the winner of a three-runner race, each on its own wheel · the long shot pays 12.80× · a photo finish pays nobody · 96% return for every runner', mod: lazy('./games/trackpick.js'), art: gameArt.artTrackPick },
  { id: 'trackpickboost', name: 'Track Pick Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · choose the winner of a three-runner race · the long shot pays 13.60× · 102% return for every runner', mod: lazy('./games/trackpick-boost.js'), art: gameArt.artTrackPick },
  { id: 'hintshop', name: 'Hint Shop', cat: 'table', badge: 'NEW', blurb: 'Buy a hint about a hidden die, then guess it · no hint pays 5.76× · a pair of faces 1.92× · 96% return however you play', mod: lazy('./games/hintshop.js'), art: gameArt.artHintShop },
  { id: 'hintshopboost', name: 'Hint Shop Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · buy a hint about a hidden die, then guess it · no hint pays 6.12× · 102% return however you play', mod: lazy('./games/hintshop-boost.js'), art: gameArt.artHintShop },
  { id: 'nextcard', name: 'Next Card', cat: 'table', badge: 'NEW', blurb: 'A card is turned over: call the next one higher, lower or the same · a sharp call pays 3.84× · 96% return for every call', mod: lazy('./games/nextcard.js'), art: gameArt.artNextCard },
  { id: 'nextcardboost', name: 'Next Card Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · call the next card higher, lower or the same · a sharp call pays 4.08× · 102% return for every call', mod: lazy('./games/nextcard-boost.js'), art: gameArt.artNextCard },
  { id: 'presswin', name: 'Press Your Win', cat: 'table', badge: 'NEW', blurb: 'Flip a coin: heads wins 1.92×, then take it or press it with a coin (3.84×) or a die (11.52×) · 96% return for every choice', mod: lazy('./games/presswin.js'), art: gameArt.artPressWin },
  { id: 'presswinboost', name: 'Press Your Win Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · flip a coin, then take or press your win · up to 12.24× · 102% return for every choice', mod: lazy('./games/presswin-boost.js'), art: gameArt.artPressWin },
  { id: 'twinwheels', name: 'Twin Wheels', cat: 'table', badge: 'NEW', blurb: 'Two wheels, three and four sectors: choose one of six bets on how they land · the corner pays 11.52× · 96% return for every bet', mod: lazy('./games/twinwheels.js'), art: gameArt.artTwinWheels },
  { id: 'twinwheelsboost', name: 'Twin Wheels Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · two wheels, six bets on how they land · the corner pays 12.24× · 102% return for every bet', mod: lazy('./games/twinwheels-boost.js'), art: gameArt.artTwinWheels },
  { id: 'scratchsix', name: 'Scratch Six', cat: 'table', badge: 'NEW', blurb: 'Scratch six cells, each a star, moon or sun · four alike pays 2.50×, six alike 23.28× · Calm or Wild · 96% return', mod: lazy('./games/scratchsix.js'), art: gameArt.artScratchSix },
  { id: 'scratchsixboost', name: 'Scratch Six Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · scratch six cells · four alike pays 2.70×, six alike 25.86× · Calm or Wild · 102% return', mod: lazy('./games/scratchsix-boost.js'), art: gameArt.artScratchSix },
  { id: 'combolock', name: 'Combo Lock', cat: 'table', badge: 'NEW', blurb: 'Set three dials, then the lock opens: each matching dial counts · all three pay 36× · Calm or Wild · 96% return whatever you guess', mod: lazy('./games/combolock.js'), art: gameArt.artComboLock },
  { id: 'combolockboost', name: 'Combo Lock Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · set three dials · all three pay 43.50× · Calm or Wild · 102% return whatever you guess', mod: lazy('./games/combolock-boost.js'), art: gameArt.artComboLock },
  { id: 'dartaim', name: 'Dart Aim', cat: 'table', badge: 'NEW', blurb: 'Choose where to aim a dart at a three-ring board: center, middle or edge · an edge bull pays 3.84× · 96% return for every aim', mod: lazy('./games/dartaim.js'), art: gameArt.artDartAim },
  { id: 'dartaimboost', name: 'Dart Aim Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · aim a dart at a three-ring board · an edge bull pays 4.08× · 102% return for every aim', mod: lazy('./games/dartaim-boost.js'), art: gameArt.artDartAim },
  { id: 'frogpond', name: 'Frog Pond', cat: 'table', badge: 'NEW', blurb: 'A frog makes four hops of one or two pads: choose a pad it will land on · pad 8 pays 15.36× · 96% return for every pad', mod: lazy('./games/frogpond.js'), art: gameArt.artFrogPond },
  { id: 'frogpondboost', name: 'Frog Pond Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · choose a pad a hopping frog will land on · pad 8 pays 16.32× · 102% return for every pad', mod: lazy('./games/frogpond-boost.js'), art: gameArt.artFrogPond },
  { id: 'sealedbid', name: 'Sealed Bid', cat: 'table', badge: 'NEW', blurb: 'The house seals a rank: bid 2, 3 or 5, higher wins and a tie returns your stake · a bid of 2 pays 4.76× · 96% return for every bid', mod: lazy('./games/sealedbid.js'), art: gameArt.artSealedBid },
  { id: 'sealedbidboost', name: 'Sealed Bid Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · bid against a sealed house rank · a tie returns your stake · a bid of 2 pays 5.12× · 102% return for every bid', mod: lazy('./games/sealedbid-boost.js'), art: gameArt.artSealedBid },
  { id: 'respinwheel', name: 'Respin Wheel', cat: 'table', badge: 'NEW', blurb: 'Spin again on Respin · ten prizes · Calm or Wild · 96% return', mod: lazy('./games/respinwheel.js'), art: gameArt.artRespinWheel },
  { id: 'respinwheelboost', name: 'Respin Wheel Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a richer top prize · 102% return', mod: lazy('./games/respinwheel-boost.js'), art: gameArt.artRespinWheel },
  { id: 'videopoker', name: 'Video Poker', cat: 'table', badge: 'NEW', blurb: 'Hold and draw · Jacks or Better · 96% return', mod: lazy('./games/videopoker.js'), art: gameArt.artVideoPoker },
  { id: 'videopokerboost', name: 'Video Poker Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · hold and draw · 102% return', mod: lazy('./games/videopoker-boost.js'), art: gameArt.artVideoPoker },
  { id: 'deuceswildboost', name: 'Deuces Wild Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · video poker with 2s wild · strategy coach · 102% return', mod: lazy('./games/deuceswild-boost.js'), art: gameArt.artVideoPoker },
  { id: 'andarbahar', name: 'Andar Bahar', cat: 'table', badge: 'NEW', blurb: 'Andar or Bahar · match the joker · 96% to 98% return', mod: lazy('./games/andarbahar.js'), art: gameArt.artAndarBahar },
  { id: 'andarbaharboost', name: 'Andar Bahar Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · richer pays · 102% return', mod: lazy('./games/andarbahar-boost.js'), art: gameArt.artAndarBahar },
  { id: 'fantan', name: 'Fan-Tan', cat: 'table', badge: 'NEW', blurb: 'Count the beads off by fours · 96% return', mod: lazy('./games/fantan.js'), art: gameArt.artFanTan },
  { id: 'fantanboost', name: 'Fan-Tan Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · richer pays · 102% return', mod: lazy('./games/fantan-boost.js'), art: gameArt.artFanTan },
  { id: 'shutbox', name: 'Shut the Box', cat: 'table', badge: 'NEW', blurb: 'Close tiles that add to the roll · 96% with best play', mod: lazy('./games/shutbox.js'), art: gameArt.artShutBox },
  { id: 'shutboxboost', name: 'Shut the Box Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · richer pays · 102% with best play', mod: lazy('./games/shutbox-boost.js'), art: gameArt.artShutBox },
  { id: 'yacht', name: 'Yacht', cat: 'table', badge: 'NEW', blurb: 'Hold and re-roll five dice · 96% with best play', mod: lazy('./games/yacht.js'), art: gameArt.artYacht },
  { id: 'yachtboost', name: 'Yacht Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · richer pays · 102% with best play', mod: lazy('./games/yacht-boost.js'), art: gameArt.artYacht },
  { id: 'hailstoneboost', name: 'Hailstone Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · the 3n+1 path to 1 · a long fall pays 4.31× · 102% return', mod: lazy('./games/hailstone-boost.js'), art: gameArt.artHailstone },
  { id: 'dialspread', name: 'Dial Spread', cat: 'table', badge: 'NEW', blurb: 'Three digit dials · tight or wide spreads pay · 96% return', mod: lazy('./games/dialspread.js'), art: gameArt.artDialSpread },
  { id: 'dialspreadboost', name: 'Dial Spread Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three digit dials · three alike pays 26.7× · 102% return', mod: lazy('./games/dialspread-boost.js'), art: gameArt.artDialSpread },
  { id: 'bracket', name: 'Bracket', cat: 'table', badge: 'NEW', blurb: 'Eight teams drawn · when do seeds 1 and 2 meet · 96% return', mod: lazy('./games/bracket.js'), art: gameArt.artBracket },
  { id: 'bracketboost', name: 'Bracket Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · eight teams drawn · round-1 clash pays 3.54× · 102% return', mod: lazy('./games/bracket-boost.js'), art: gameArt.artBracket },
  { id: 'balancebeam', name: 'Balance Beam', cat: 'table', badge: 'NEW', blurb: 'Six chips on a seesaw · lopsided pays more · 96% return', mod: lazy('./games/balancebeam.js'), art: gameArt.artBalanceBeam },
  { id: 'balancebeamboost', name: 'Balance Beam Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six chips on a seesaw · difference 9 pays 4.7× · 102% return', mod: lazy('./games/balancebeam-boost.js'), art: gameArt.artBalanceBeam },
  { id: 'cyclecount', name: 'Cycle Count', cat: 'table', badge: 'NEW', blurb: 'Five tiles in five slots · follow the loops · more cycles pay more · 96% return', mod: lazy('./games/cyclecount.js'), art: gameArt.artCycleCount },
  { id: 'cyclecountboost', name: 'Cycle Count Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five tiles in five slots · five cycles pay 32.6× · 102% return', mod: lazy('./games/cyclecount-boost.js'), art: gameArt.artCycleCount },
  { id: 'tangle', name: 'Tangle', cat: 'table', badge: 'NEW', blurb: 'Five shuffled tiles · count the tangles · extremes pay 27.5× · 96% return', mod: lazy('./games/tangle.js'), art: gameArt.artTangle },
  { id: 'tangleboost', name: 'Tangle Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · five shuffled tiles · extremes pay 31.1× · 102% return', mod: lazy('./games/tangle-boost.js'), art: gameArt.artTangle },
  { id: 'zigzag', name: 'Zigzag', cat: 'table', badge: 'NEW', blurb: 'Six bars · count the turns · fewer pay more · 96% return', mod: lazy('./games/zigzag.js'), art: gameArt.artZigzag },
  { id: 'zigzagboost', name: 'Zigzag Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six bars · no turns pays 42× · 102% return', mod: lazy('./games/zigzag-boost.js'), art: gameArt.artZigzag },
  { id: 'gapfill', name: 'Gap Fill', cat: 'table', badge: 'NEW', blurb: 'Three numbers from 1 to 9 · wider gaps pay more · 96% return', mod: lazy('./games/gapfill.js'), art: gameArt.artGapFill },
  { id: 'gapfillboost', name: 'Gap Fill Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three numbers from 1 to 9 · gap of 4 pays 14.88× · 102% return', mod: lazy('./games/gapfill-boost.js'), art: gameArt.artGapFill },
  { id: 'compasspick', name: 'Compass Pick', cat: 'table', badge: 'NEW', blurb: 'Pick a direction · the needle lands · near pays · 96% return', mod: lazy('./games/compasspick.js'), art: gameArt.artCompassPick },
  { id: 'compasspickboost', name: 'Compass Pick Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · pick a direction · exact hit pays 4.48× · 102% return', mod: lazy('./games/compasspick-boost.js'), art: gameArt.artCompassPick },
  { id: 'colorruns', name: 'Color Runs', cat: 'table', badge: 'NEW', blurb: 'Seven gems · fewer runs of one color pay more · 96% return', mod: lazy('./games/colorruns.js'), art: gameArt.artColorRuns },
  { id: 'colorrunsboost', name: 'Color Runs Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · seven gems · one run pays 224.38× · 102% return', mod: lazy('./games/colorruns-boost.js'), art: gameArt.artColorRuns },
  { id: 'orbitmatch', name: 'Orbit Match', cat: 'table', badge: 'NEW', blurb: 'Two rings · the inner ring turns to its best match · 96% return', mod: lazy('./games/orbitmatch.js'), art: gameArt.artOrbitMatch },
  { id: 'orbitmatchboost', name: 'Orbit Match Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · two rings · six matches pay 145.52× · 102% return', mod: lazy('./games/orbitmatch-boost.js'), art: gameArt.artOrbitMatch },
  { id: 'tileflip', name: 'Tile Flip', cat: 'table', badge: 'NEW', blurb: 'Flip three of eight tiles · a pair pays · 96% return', mod: lazy('./games/tileflip.js'), art: gameArt.artTileFlip },
  { id: 'tileflipboost', name: 'Tile Flip Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · flip three of eight tiles · star pair 5.5× · 102% return', mod: lazy('./games/tileflip-boost.js'), art: gameArt.artTileFlip },
  { id: 'multiplierduo', name: 'Multiplier Duo', cat: 'table', badge: 'NEW', blurb: 'Prize card × multiplier card · up to 24× · 96% return', mod: lazy('./games/multiplierduo.js'), art: gameArt.artMultiplierDuo },
  { id: 'multiplierduoboost', name: 'Multiplier Duo Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · prize × multiplier · up to 27× · 102% return', mod: lazy('./games/multiplierduo-boost.js'), art: gameArt.artMultiplierDuo },
  { id: 'ringecho', name: 'Ring Echo', cat: 'table', badge: 'NEW', blurb: '12-segment ring · neighbors echo · 96% return', mod: lazy('./games/ringecho.js'), art: gameArt.artRingEcho },
  { id: 'ringechoboost', name: 'Ring Echo Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · 12-segment ring · big segment 4.72× · 102% return', mod: lazy('./games/ringecho-boost.js'), art: gameArt.artRingEcho },
  { id: 'dominochain', name: 'Domino Chain', cat: 'table', badge: 'NEW', blurb: 'Three dominoes · rings and chains pay · 96% return', mod: lazy('./games/dominochain.js'), art: gameArt.artDominoChain },
  { id: 'dominochainboost', name: 'Domino Chain Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three dominoes · a ring pays 39.27× · 102% return', mod: lazy('./games/dominochain-boost.js'), art: gameArt.artDominoChain },
  { id: 'clusterpop', name: 'Cluster Pop', cat: 'table', badge: 'NEW', blurb: '3×3 gems · touching same colors pay · 96% return', mod: lazy('./games/clusterpop.js'), art: gameArt.artClusterPop },
  { id: 'clusterpopboost', name: 'Cluster Pop Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · 3×3 gems · all nine of a color pays 8,234.22× · 102% return', mod: lazy('./games/clusterpop-boost.js'), art: gameArt.artClusterPop },
  { id: 'packrip', name: 'Pack Rip', cat: 'bonus', badge: 'NEW', blurb: 'Player-favored · rip a pack · five cards, rarest last · 102% return', mod: lazy('./games/packrip.js'), art: lobby.artPackRip },
  { id: 'twin', name: 'Twin Cards', cat: 'table', blurb: 'Two cards · matching rank pays 15.32× · 96% return', mod: lazy('./games/twin.js'), art: lobby.artTwin },
  { id: 'twinboost', name: 'Twin Cards Boost', cat: 'bonus', blurb: 'Player-favored · two cards · same rank pays 16.34× · 102% return', mod: lazy('./games/twin-boost.js'), art: lobby.artTwin },
  { id: 'tworeel', name: 'Twin Reels', cat: 'slots', blurb: 'Two reels · one line · matching pair wins · 96% return', mod: lazy('./games/tworeel.js'), art: gameArt.artTwinReels },
  { id: 'tworeelboost', name: 'Twin Reels Boost', cat: 'bonus', blurb: 'Player-favored · two reels · 102% return', mod: lazy('./games/tworeel-boost.js'), art: gameArt.artTwinReels },
  { id: 'neighbour', name: 'Neighbor Dice', cat: 'table', blurb: 'Two dice · faces one apart win 2.46× · 96% return', mod: lazy('./games/neighbour.js'), art: lobby.artNeighbour },
  { id: 'neighbourboost', name: 'Neighbor Dice Boost', cat: 'bonus', blurb: 'Player-favored · two dice · faces one apart · 102% return', mod: lazy('./games/neighbour-boost.js'), art: lobby.artNeighbour },
  { id: 'alldiff', name: 'All Different', cat: 'table', blurb: 'Three dice · three different faces win 0.73× · 96% return', mod: lazy('./games/alldiff.js'), art: lobby.artThreeDice },
  { id: 'alldiffboost', name: 'All Different Boost', cat: 'bonus', blurb: 'Player-favored · three dice · three different faces pay 0.84× · 102% return', mod: lazy('./games/alldiff-boost.js'), art: lobby.artThreeDice },
  { id: 'redfive', name: 'Red Five', cat: 'table', blurb: 'Five cards · four or five reds pay · 96% return', mod: lazy('./games/redfive.js'), art: lobby.artRedFive },
  { id: 'faces', name: 'Face Cards', cat: 'table', blurb: 'Three cards · two or three faces pay · 96% return', mod: lazy('./games/faces.js'), art: lobby.artFaces },
  { id: 'facesboost', name: 'Face Cards Boost', cat: 'bonus', blurb: 'Player-favored · three cards · two or three faces pay · 102% return', mod: lazy('./games/faces-boost.js'), art: lobby.artFaces },
  { id: 'redfiveboost', name: 'Red Five Boost', cat: 'bonus', blurb: 'Player-favored · five cards · about 102% return', mod: lazy('./games/redfive-boost.js'), art: lobby.artRedFive },
  { id: 'aces5', name: 'Five Card Aces', cat: 'table', blurb: 'Five cards · two or more aces pay · 96% return', mod: lazy('./games/aces5.js'), art: lobby.artAces5 },
  { id: 'aces5boost', name: 'Five Card Aces Boost', cat: 'bonus', blurb: 'Player-favored · five cards · two, three or four aces pay · 102% return', mod: lazy('./games/aces5-boost.js'), art: lobby.artAces5 },
  { id: 'thirteen', name: 'Thirteen', cat: 'table', blurb: 'Two cards · values add to 13 · 12.26× · 96% return', mod: lazy('./games/thirteen.js'), art: lobby.artThirteen },
  { id: 'thirteenboost', name: 'Thirteen Boost', cat: 'bonus', blurb: 'Player-favored · two cards · values add to 13 · 13.09× · 102% return', mod: lazy('./games/thirteen-boost.js'), art: lobby.artThirteen },
  { id: 'hightotal', name: 'High Total', cat: 'table', blurb: 'Three dice · a total of 15 or more pays 9.37× · 96% return', mod: lazy('./games/hightotal.js'), art: lobby.artHighTotal },
  { id: 'oddthree', name: 'Odd Three', cat: 'table', blurb: 'Three cards · odd total pays 0.93× · 96% return', mod: lazy('./games/oddthree.js'), art: lobby.artOddThree },
  { id: 'oddthreeboost', name: 'Odd Three Boost', cat: 'bonus', blurb: 'Player-favored · three cards · an odd total pays 1.05× · 102% return', mod: lazy('./games/oddthree-boost.js'), art: lobby.artOddThree },
  { id: 'samesuit', name: 'Same Suit', cat: 'table', blurb: 'Two cards · matching suit pays 3.08× · 96% return', mod: lazy('./games/samesuit.js'), art: lobby.artSameSuit },
  { id: 'samesuitboost', name: 'Same Suit Boost', cat: 'bonus', blurb: 'Player-favored · two cards · matching suit pays 3.34× · 102% return', mod: lazy('./games/samesuit-boost.js'), art: lobby.artSameSuit },
  { id: 'over14', name: 'Over Fourteen', cat: 'table', blurb: 'Two cards · values total 15 or more pays 1.08× · 96% return', mod: lazy('./games/over14.js'), art: gameArt.artOver14 },
  { id: 'over14boost', name: 'Over Fourteen Boost', cat: 'bonus', blurb: 'Player-favored · two cards · values total 15 or more pays 1.21× · 102% return', mod: lazy('./games/over14-boost.js'), art: gameArt.artOver14 },
  { id: 'lowdice', name: 'Low Dice', cat: 'table', blurb: 'Two dice · a total of 4 or less pays 4.76× · 96% return', mod: lazy('./games/lowdice.js'), art: lobby.artLowDice },
  { id: 'lowdiceboost', name: 'Low Dice Boost', cat: 'bonus', blurb: 'Two dice · a total of 4 or less pays 5.12× · 102% return', mod: lazy('./games/lowdice-boost.js'), art: lobby.artLowDice },
  { id: 'topcard', name: 'Top Card', cat: 'table', blurb: 'One card · ten or higher pays 2.12× · 96% return', mod: lazy('./games/topcard.js'), art: lobby.artTopCard },
  { id: 'pairparity', name: 'Pair Parity', cat: 'table', blurb: 'Two cards · both odd or both even pays 0.95× · 96% return', mod: lazy('./games/pairparity.js'), art: lobby.artPairParity },
  { id: 'pairparityboost', name: 'Pair Parity Boost', cat: 'bonus', blurb: 'Player-favored · two cards · both odd or both even pays 1.07× · 102% return', mod: lazy('./games/pairparity-boost.js'), art: lobby.artPairParity },
  { id: 'oddtotal', name: 'Odd Total', cat: 'table', blurb: 'Two dice · an odd total pays 0.92× · 96% return', mod: lazy('./games/oddtotal.js'), art: lobby.artOddTotal },
  { id: 'luckyseven', name: 'Lucky Seven Cards', cat: 'table', blurb: 'Two cards · values total 7 pays 25.52× · 96% return', mod: lazy('./games/luckyseven.js'), art: lobby.artLuckySeven },
  { id: 'luckysevenboost', name: 'Lucky Seven Cards Boost', cat: 'bonus', blurb: 'Player-favored · two cards · values total 7 pays 27.18× · 102% return', mod: lazy('./games/luckyseven-boost.js'), art: lobby.artLuckySeven },
  { id: 'twinorsuit', name: 'Twin or Suit', cat: 'table', blurb: 'Two cards · same rank or same suit pays 2.26× · 95.88% return', mod: lazy('./games/twinorsuit.js'), art: lobby.artTwinOrSuit },
  { id: 'twinorsuitboost', name: 'Twin or Suit Boost', cat: 'bonus', blurb: 'Player-favored · two cards · same rank or same suit pays 2.47× · 102% return', mod: lazy('./games/twinorsuit-boost.js'), art: lobby.artTwinOrSuit },
  { id: 'tripleheads', name: 'Triple Heads', cat: 'table', blurb: 'Three coins · three heads pays 6.68× · 96% return', mod: lazy('./games/tripleheads.js'), art: lobby.artTripleHeads },
  { id: 'majoritycoins', name: 'Majority Coins', cat: 'table', blurb: 'Three coins · two or three heads pays 0.92× · 96% return', mod: lazy('./games/majoritycoins.js'), art: lobby.artMajorityCoins },
  { id: 'doubleheads', name: 'Double Heads', cat: 'table', blurb: 'Two coins · two heads pays 2.84× · 96% return', mod: lazy('./games/doubleheads.js'), art: lobby.artDoubleHeads },
  { id: 'bigdie', name: 'Big Die', cat: 'table', blurb: 'One die · a 5 or 6 pays 1.88× · 96% return', mod: lazy('./games/bigdie.js'), art: lobby.artBigDie },
  { id: 'odddie', name: 'Odd Die', cat: 'table', blurb: 'One die · an odd face pays 0.92× · 96% return', mod: lazy('./games/odddie.js'), art: lobby.artOddDie },
  { id: 'bothbig', name: 'Both Big', cat: 'table', blurb: 'Two dice · both 5 or 6 pays 7.64× · 96% return', mod: lazy('./games/bothbig.js'), art: lobby.artBothBig },
  { id: 'eitherbig', name: 'Either Big', cat: 'table', blurb: 'Two dice · one 5 or 6 pays 0.73× · 96% return', mod: lazy('./games/eitherbig.js'), art: lobby.artEitherBig },
  { id: 'justonebig', name: 'Just One Big', cat: 'table', blurb: 'Two dice · exactly one 5 or 6 pays 1.16× · 96% return', mod: lazy('./games/justonebig.js'), art: lobby.artJustOneBig },
  { id: 'mixedcoins', name: 'Mixed Coins', cat: 'table', blurb: 'Two coins · one heads and one tails pays 0.92× · 96% return', mod: lazy('./games/mixedcoins.js'), art: gameArt.artMixedCoins },
  { id: 'loneone', name: 'Lone One', cat: 'table', blurb: 'Three dice · exactly one 1 pays 1.76× · 95.83% return', mod: lazy('./games/loneone.js'), art: lobby.artLoneOne },
  { id: 'anypair', name: 'Any Pair', cat: 'table', blurb: 'Three dice · two or three alike pays 1.16× · 96% return', mod: lazy('./games/anypair.js'), art: lobby.artAnyPair },
  { id: 'allsame', name: 'All Same', cat: 'table', blurb: 'Three dice · three alike pays 33.56× · 96% return', mod: lazy('./games/allsame.js'), art: lobby.artAllSame },
  { id: 'doubleace', name: 'Double Ace', cat: 'table', blurb: 'Two cards · both aces pays 211.16× · 96% return', mod: lazy('./games/doubleace.js'), art: lobby.artDoubleAce },
  { id: 'doubleaceboost', name: 'Double Ace Boost', cat: 'bonus', blurb: 'Player-favored · two cards · both aces pays 224.42× · 102% return', mod: lazy('./games/doubleace-boost.js'), art: lobby.artDoubleAce },
  { id: 'quadheads', name: 'Quad Heads', cat: 'table', blurb: 'Four coins · all four heads pays 14.36× · 96% return', mod: lazy('./games/quadheads.js'), art: lobby.artQuadHeads },
  { id: 'quadheadsboost', name: 'Quad Heads Boost', cat: 'bonus', blurb: 'Four coins · all four heads pays 15.32× · 102% return', mod: lazy('./games/quadheads-boost.js'), art: lobby.artQuadHeads },
  { id: 'flushthree', name: 'Flush Three', cat: 'table', blurb: 'Three cards · all one suit pays 17.55× · 96% return', mod: lazy('./games/flushthree.js'), art: lobby.artFlushThree },
  { id: 'flushthreeboost', name: 'Flush Three Boost', cat: 'bonus', blurb: 'Player-favored · three cards · all one suit pays 18.70× · 102% return', mod: lazy('./games/flushthree-boost.js'), art: lobby.artFlushThree },
  { id: 'loneoneboost', name: 'Lone One Boost', cat: 'bonus', blurb: 'Player-favored · three dice · 102% return', mod: lazy('./games/loneone-boost.js'), art: lobby.artLoneOne },
  { id: 'smalldoubles', name: 'Small Doubles', cat: 'table', blurb: 'Two dice · a double of 1, 2 or 3 pays 10.52× · 96% return', mod: lazy('./games/smalldoubles.js'), art: lobby.artSmallDoubles },
  { id: 'nosix', name: 'No Six', cat: 'table', blurb: 'Three dice · no 6 showing pays 0.66× · 96% return', mod: lazy('./games/nosix.js'), art: lobby.artNoSix },
  { id: 'dicethirteen', name: 'Dice Thirteen', cat: 'table', blurb: 'Three dice · a total of exactly 13 pays 8.9× · 96% return', mod: lazy('./games/dicethirteen.js'), art: lobby.artDiceThirteen },
  { id: 'dicethirteenboost', name: 'Dice Thirteen Boost', cat: 'bonus', blurb: 'Three dice · a total of exactly 13 pays 9.49× · 101.99% return', mod: lazy('./games/dicethirteen-boost.js'), art: lobby.artDiceThirteen },
  { id: 'bothblack', name: 'Both Black', cat: 'table', blurb: 'Two cards · both black pays 2.92× · 96% return', mod: lazy('./games/bothblack.js'), art: lobby.artBothBlack },
  { id: 'bothblackboost', name: 'Both Black Boost', cat: 'bonus', blurb: 'Player-favored · two cards · both black pays 3.16× · 102% return', mod: lazy('./games/bothblack-boost.js'), art: lobby.artBothBlack },
  { id: 'pickcoin', name: 'Pick a Coin', cat: 'table', blurb: 'Three coins · pick the one that hides the win · 96% return', mod: lazy('./games/pickcoin.js'), art: lobby.artPickCoin },
  { id: 'pickcoinboost', name: 'Pick a Coin Boost', cat: 'bonus', blurb: 'Player-favored · pick the hidden coin pays 2.06× · 102% return', mod: lazy('./games/pickcoin-boost.js'), art: lobby.artPickCoin },
  { id: 'pickcard', name: 'Pick a Card', cat: 'table', blurb: 'Four cards · pick the one that hides the win · 96% return', mod: lazy('./games/pickcard.js'), art: lobby.artPickCard },
  { id: 'pickcardboost', name: 'Pick a Card Boost', cat: 'bonus', blurb: 'Player-favored · pick the hidden card pays 3.08× · 102% return', mod: lazy('./games/pickcard-boost.js'), art: lobby.artPickCard },
  { id: 'facepick', name: 'Face Pick', cat: 'table', blurb: 'One die · your face comes up pays 4.76× · 96% return', mod: lazy('./games/facepick.js'), art: lobby.artFacePick },
  { id: 'twofaces', name: 'Two Faces', cat: 'table', blurb: 'One die · either of two faces pays 1.88× · 96% return', mod: lazy('./games/twofaces.js'), art: lobby.artTwoFaces },
  { id: 'threefaces', name: 'Three Faces', cat: 'table', blurb: 'One die · one of three faces pays 0.92× · 96% return', mod: lazy('./games/threefaces.js'), art: lobby.artThreeFaces },
  { id: 'fourfaces', name: 'Four Faces', cat: 'table', blurb: 'One die · one of four faces pays 0.44× · 96% return', mod: lazy('./games/fourfaces.js'), art: lobby.artFourFaces },
  { id: 'facepickboost', name: 'Face Pick Boost', cat: 'bonus', blurb: 'Player-favored · one die · 102% return', mod: lazy('./games/facepick-boost.js'), art: lobby.artFacePick },
  { id: 'fivefaces', name: 'Five Faces', cat: 'table', blurb: 'One die · one of five faces pays 0.15× · 95.83% return', mod: lazy('./games/fivefaces.js'), art: lobby.artFivefaces },
  { id: 'headshigh', name: 'Heads and High', cat: 'table', blurb: 'Coin and die · heads with a 4 to 6 pays 2.84× · 96% return', mod: lazy('./games/headshigh.js'), art: lobby.artHeadsHigh },
  { id: 'headsred', name: 'Heads and Red', cat: 'table', blurb: 'Coin and card · heads with a red card pays 2.84× · 96% return', mod: lazy('./games/headsred.js'), art: lobby.artHeadsRed },
  { id: 'tailseven', name: 'Tails and Even', cat: 'table', blurb: 'Coin and die · tails with an even face pays 2.84× · 96% return', mod: lazy('./games/tailseven.js'), art: lobby.artTailsEven },
  { id: 'aceorking', name: 'Ace or King', cat: 'table', blurb: 'One card · an ace or a king pays 5.24× · 96% return', mod: lazy('./games/aceorking.js'), art: lobby.artAceOrKing },
  { id: 'bothlow', name: 'Both Low', cat: 'table', blurb: 'Two cards · both 5 or low pays 5.7× · 96% return', mod: lazy('./games/bothlow.js'), art: lobby.artBothLow },
  { id: 'bothhigh', name: 'Both High', cat: 'table', blurb: 'Two cards · both 10 or higher pays 9.6× · 95.93% return', mod: lazy('./games/bothhigh.js'), art: lobby.artBothHigh },
  { id: 'sevenoreleven', name: 'Seven or Eleven', cat: 'table', blurb: 'Two dice · a 7 or 11 pays 3.32× · 96% return', mod: lazy('./games/sevenoreleven.js'), art: lobby.artSevenOrEleven },
  { id: 'samehalf', name: 'Same Half', cat: 'table', blurb: 'Two dice · both in the same half pays 0.92× · 96% return', mod: lazy('./games/samehalf.js'), art: lobby.artSameHalf },
  { id: 'coinmatch3', name: 'Coin Match Three', cat: 'table', blurb: 'Three coins · all the same pays 2.84× · 96% return', mod: lazy('./games/coinmatch3.js'), art: lobby.artCoinMatch3 },
  { id: 'exactlytwo', name: 'Exactly Two', cat: 'table', blurb: 'Three coins · exactly two heads pays 1.56× · 96% return', mod: lazy('./games/exactlytwo.js'), art: gameArt.artExactlyTwo },
  { id: 'lowthree', name: 'Low Three', cat: 'table', blurb: 'Three dice · a total of 7 or less pays 4.93× · 96% return', mod: lazy('./games/lowthree.js'), art: lobby.artLowThree },
  { id: 'dicerun', name: 'Dice Run', cat: 'table', blurb: 'Three dice · three in a row pays 7.64× · 96% return', mod: lazy('./games/dicerun.js'), art: lobby.artDiceRun },
  { id: 'cardrun', name: 'Card Run', cat: 'table', blurb: 'Three cards · three consecutive ranks pays 29.14× · 96% return', mod: lazy('./games/cardrun.js'), art: lobby.artFiveCard },
  { id: 'dicerunboost', name: 'Dice Run Boost', cat: 'bonus', blurb: 'Three dice · three in a row pays 8.18× · 102% return', mod: lazy('./games/dicerun-boost.js'), art: lobby.artDiceRun },
  { id: 'cardrunboost', name: 'Card Run Boost', cat: 'bonus', blurb: 'Three cards · three consecutive ranks pays 31.02× · 102% return', mod: lazy('./games/cardrun-boost.js'), art: lobby.artFiveCard },
  { id: 'acefirst', name: 'Ace First', cat: 'table', blurb: 'Turn cards until the first ace · ace first pays 3× · 96% return', mod: lazy('./games/acefirst.js'), art: lobby.artAceFirst },
  { id: 'acefirstboost', name: 'Ace First Boost', cat: 'bonus', blurb: 'Turn cards until the first ace · player-favored · 101.98% return', mod: lazy('./games/acefirst-boost.js'), art: lobby.artAceFirst },
  { id: 'starpair', name: 'Star Pair', cat: 'table', blurb: 'Ten tiles · pick two · two stars pays 6× · 96% return', mod: lazy('./games/starpair.js'), art: gameArt.artStarPair },
  { id: 'starpairboost', name: 'Star Pair Boost', cat: 'bonus', blurb: 'Ten tiles · pick two · two stars return 6.9× · 102% return', mod: lazy('./games/starpair-boost.js'), art: gameArt.artStarPair },
  { id: 'lowthreeboost', name: 'Low Three Boost', cat: 'bonus', blurb: 'Three dice · a total of 7 or less pays 5.29× · 101.92% return', mod: lazy('./games/lowthree-boost.js'), art: lobby.artLowThree },
  { id: 'vaultkey', name: 'Vault Key', cat: 'table', blurb: 'Find the key, then pick a vault door · up to 5.76× · 96% return', mod: lazy('./games/vaultkey.js'), art: gameArt.artVaultKey },
  { id: 'vaultkeyboost', name: 'Vault Key Boost', cat: 'bonus', blurb: 'Find the key, then pick a vault door · up to 6.12× · 102% return', mod: lazy('./games/vaultkey-boost.js'), art: gameArt.artVaultKey },
  { id: 'cherryscatter', name: 'Cherry Scatter', cat: 'slots', blurb: 'Two-row window · cherries pay anywhere · 96% return', mod: lazy('./games/cherryscatter.js'), art: gameArt.artCherryScatter },
  { id: 'cherryscatterboost', name: 'Cherry Scatter Boost', cat: 'bonus', blurb: 'Player-favored · cherries pay anywhere · 101.99% return', mod: lazy('./games/cherryscatter-boost.js'), art: gameArt.artCherryScatter },
  { id: 'fourdice', name: 'Four Dice Hands', cat: 'table', blurb: 'Four dice make a hand · four of a kind pays 63.36× · 96% return', mod: lazy('./games/fourdice.js'), art: lobby.artFourDice },
  { id: 'fourdiceboost', name: 'Four Dice Hands Boost', cat: 'bonus', blurb: 'Four dice make a hand · four of a kind pays 76.32× · 102% return', mod: lazy('./games/fourdice-boost.js'), art: lobby.artFourDice },
  { id: 'longestrun', name: 'Longest Run', cat: 'table', blurb: 'Four coins · the longest run of heads pays · 96% return', mod: lazy('./games/longestrun.js'), art: gameArt.artLongestRun },
  { id: 'longestrunboost', name: 'Longest Run Boost', cat: 'bonus', blurb: 'Four coins · the longest run of heads pays more · 102% return', mod: lazy('./games/longestrun-boost.js'), art: gameArt.artLongestRun },
  { id: 'exactlytwoboost', name: 'Exactly Two Boost', cat: 'bonus', blurb: 'Three coins · exactly two heads pays 1.72× · 102% return', mod: lazy('./games/exactlytwo-boost.js'), art: gameArt.artExactlyTwo },
  { id: 'coinmatch3boost', name: 'Coin Match Three Boost', cat: 'bonus', blurb: 'Three coins · all the same pays 3.08× · 102% return', mod: lazy('./games/coinmatch3-boost.js'), art: lobby.artCoinMatch3 },
  { id: 'doubleheadsboost', name: 'Double Heads Boost', cat: 'bonus', blurb: 'Two coins · 102% return · 3.08× profit', mod: lazy('./games/doubleheads-boost.js'), art: lobby.artDoubleHeads },
  { id: 'tripleheadsboost', name: 'Triple Heads Boost', cat: 'bonus', blurb: 'Three coins · 102% return · 7.16× profit', mod: lazy('./games/tripleheads-boost.js'), art: lobby.artTripleHeads },
  { id: 'majoritycoinsboost', name: 'Majority Coins Boost', cat: 'bonus', blurb: 'Three coins · 102% return · 1.04× profit', mod: lazy('./games/majoritycoins-boost.js'), art: lobby.artMajorityCoins },
  { id: 'bigdieboost', name: 'Big Die Boost', cat: 'bonus', blurb: 'One die · 102% return · 2.06× profit', mod: lazy('./games/bigdie-boost.js'), art: lobby.artBigDie },
  { id: 'odddieboost', name: 'Odd Die Boost', cat: 'bonus', blurb: 'One die · 102% return · 1.04× profit', mod: lazy('./games/odddie-boost.js'), art: lobby.artOddDie },
  { id: 'bothbigboost', name: 'Both Big Boost', cat: 'bonus', blurb: 'Two dice · 102% return · 8.18× profit', mod: lazy('./games/bothbig-boost.js'), art: lobby.artBothBig },
  { id: 'smalldoublesboost', name: 'Small Doubles Boost', cat: 'bonus', blurb: 'Two dice · 102% return · 11.24× profit', mod: lazy('./games/smalldoubles-boost.js'), art: lobby.artSmallDoubles },
  { id: 'twofacesboost', name: 'Two Faces Boost', cat: 'bonus', blurb: 'One die · 102% return · 2.06× profit', mod: lazy('./games/twofaces-boost.js'), art: lobby.artTwoFaces },
  { id: 'allsameboost', name: 'All Same Boost', cat: 'bonus', blurb: 'Three dice · 102% return · 35.72× profit', mod: lazy('./games/allsame-boost.js'), art: lobby.artAllSame },
  { id: 'threefacesboost', name: 'Three Faces Boost', cat: 'bonus', blurb: 'One die · 102% return · 1.04× profit', mod: lazy('./games/threefaces-boost.js'), art: lobby.artThreeFaces },
  { id: 'sevenorelevenboost', name: 'Seven or Eleven Boost', cat: 'bonus', blurb: 'Two dice · 102% return · 3.59× profit', mod: lazy('./games/sevenoreleven-boost.js'), art: lobby.artSevenOrEleven },
  { id: 'samehalfboost', name: 'Same Half Boost', cat: 'bonus', blurb: 'Two dice · 102% return · 1.04× profit', mod: lazy('./games/samehalf-boost.js'), art: lobby.artSameHalf },
  { id: 'fourfacesboost', name: 'Four Faces Boost', cat: 'bonus', blurb: 'One die · 102% return · 0.53× profit', mod: lazy('./games/fourfaces-boost.js'), art: lobby.artFourFaces },
  { id: 'tailsevenboost', name: 'Tails and Even Boost', cat: 'bonus', blurb: 'Coin and die · 102% return · 3.08× profit', mod: lazy('./games/tailseven-boost.js'), art: lobby.artTailsEven },
  { id: 'oddtotalboost', name: 'Odd Total Boost', cat: 'bonus', blurb: 'Two dice · 102% return · 1.04× profit', mod: lazy('./games/oddtotal-boost.js'), art: lobby.artOddTotal },
  { id: 'mixedcoinsboost', name: 'Mixed Coins Boost', cat: 'bonus', blurb: 'Two coins · 102% return · 1.04× profit', mod: lazy('./games/mixedcoins-boost.js'), art: gameArt.artMixedCoins },
  { id: 'headshighboost', name: 'Heads and High Boost', cat: 'bonus', blurb: 'Coin and die · 102% return · 3.08× profit', mod: lazy('./games/headshigh-boost.js'), art: lobby.artHeadsHigh },
  { id: 'doublesboost', name: 'Lucky Doubles Boost', cat: 'bonus', blurb: 'Two dice · 102% return · 5.12× profit', mod: lazy('./games/doubles-boost.js'), art: lobby.artDoubles },
  { id: 'suithuntboost', name: 'Suit Hunt Boost', cat: 'bonus', blurb: 'One card · 102% return · 3.08× profit', mod: lazy('./games/suithunt-boost.js'), art: lobby.artSuitHunt },
  { id: 'aceorkingboost', name: 'Ace or King Boost', cat: 'bonus', blurb: 'One card · 102% return · 5.63× profit', mod: lazy('./games/aceorking-boost.js'), art: lobby.artAceOrKing },
  { id: 'headsredboost', name: 'Heads and Red Boost', cat: 'bonus', blurb: 'Coin and card · 102% return · 3.08× profit', mod: lazy('./games/headsred-boost.js'), art: lobby.artHeadsRed },
  { id: 'justonebigboost', name: 'Just One Big Boost', cat: 'bonus', blurb: 'Two dice · 102.22% return · 1.3× profit', mod: lazy('./games/justonebig-boost.js'), art: lobby.artJustOneBig },
  { id: 'anypairboost', name: 'Any Pair Boost', cat: 'bonus', blurb: 'Three dice · 102.22% return · 1.3× profit', mod: lazy('./games/anypair-boost.js'), art: lobby.artAnyPair },
  { id: 'topcardboost', name: 'Top Card Boost', cat: 'bonus', blurb: 'One card · 102.15% return · 2.32× profit', mod: lazy('./games/topcard-boost.js'), art: lobby.artTopCard },
  { id: 'fivefacesboost', name: 'Five Faces Boost', cat: 'bonus', blurb: 'One die · 101.67% return · 0.22× profit', mod: lazy('./games/fivefaces-boost.js'), art: lobby.artFivefaces },
  { id: 'bothlowboost', name: 'Both Low Boost', cat: 'bonus', blurb: 'Two cards · 102.02% return · 6.12× profit', mod: lazy('./games/bothlow-boost.js'), art: lobby.artBothLow },
  { id: 'bothhighboost', name: 'Both High Boost', cat: 'bonus', blurb: 'Two cards · 101.99% return · 10.27× profit', mod: lazy('./games/bothhigh-boost.js'), art: lobby.artBothHigh },
  { id: 'acehuntboost', name: 'Ace Hunt Boost', cat: 'bonus', blurb: 'One card · 102% return · 12.26× profit', mod: lazy('./games/acehunt-boost.js'), art: lobby.artAceHunt },
  { id: 'hightotalboost', name: 'High Total Boost', cat: 'bonus', blurb: 'Three dice · 102.04% return · 10.02× profit', mod: lazy('./games/hightotal-boost.js'), art: lobby.artHighTotal },
  { id: 'nosixboost', name: 'No Six Boost', cat: 'bonus', blurb: 'Three dice · 101.85% return · 0.76× profit', mod: lazy('./games/nosix-boost.js'), art: lobby.artNoSix },
  { id: 'eitherbigboost', name: 'Either Big Boost', cat: 'bonus', blurb: 'Two dice · 102.22% return · 0.84× profit', mod: lazy('./games/eitherbig-boost.js'), art: lobby.artEitherBig },
  { id: 'doublepick', name: 'Double Pick', cat: 'table', blurb: 'Choose a face · both dice show it pays 33.56× · 96% return', mod: lazy('./games/doublepick.js'), art: gameArt.artDoublePick },
  { id: 'doublepickboost', name: 'Double Pick Boost', cat: 'bonus', blurb: 'Choose a face · both dice show it pays 35.72× · 102% return', mod: lazy('./games/doublepick-boost.js'), art: gameArt.artDoublePick },
  { id: 'triplepick', name: 'Triple Pick', cat: 'table', blurb: 'Choose a face · all three dice show it pays 206.36× · 96% return', mod: lazy('./games/triplepick.js'), art: gameArt.artTriplePick },
  { id: 'triplepickboost', name: 'Triple Pick Boost', cat: 'bonus', blurb: 'Choose a face · all three dice show it pays 219.32× · 102% return', mod: lazy('./games/triplepick-boost.js'), art: gameArt.artTriplePick },
  { id: 'pickrank', name: 'Pick a Rank', cat: 'table', blurb: 'Choose a rank · both cards match it pays 211.16× · 96% return', mod: lazy('./games/pickrank.js'), art: lobby.artPickRank },
  { id: 'pickrankboost', name: 'Pick a Rank Boost', cat: 'bonus', blurb: 'Choose a rank · both cards match it pays 224.42× · 102% return', mod: lazy('./games/pickrank-boost.js'), art: lobby.artPickRank },
  { id: 'picksuit', name: 'Pick a Suit', cat: 'table', blurb: 'Choose a suit · both cards match it pays 15.32× · 96% return', mod: lazy('./games/picksuit.js'), art: lobby.artSuitPair },
  { id: 'picksuitboost', name: 'Pick a Suit Boost', cat: 'bonus', blurb: 'Choose a suit · both cards match it pays 16.34× · 102% return', mod: lazy('./games/picksuit-boost.js'), art: lobby.artSuitPair },
  { id: 'pickcolor', name: 'Pick a Color', cat: 'table', blurb: 'Choose a color · both cards match it pays 2.92× · 96% return', mod: lazy('./games/pickcolor.js'), art: lobby.artColorPair },
  { id: 'pickcolorboost', name: 'Pick a Color Boost', cat: 'bonus', blurb: 'Choose a color · both cards match it pays 3.16× · 102% return', mod: lazy('./games/pickcolor-boost.js'), art: lobby.artColorPair },
  { id: 'rps', name: 'Rock Paper Scissors', cat: 'table', blurb: 'Pick a hand · against the house · a tie returns your stake · 96% return', mod: lazy('./games/rps.js'), art: lobby.artRPS },
  { id: 'rpsboost', name: 'Rock Paper Scissors Boost', cat: 'bonus', blurb: 'Player-favored · pick a hand against the house · 102% return', mod: lazy('./games/rps-boost.js'), art: lobby.artRPS },
  { id: 'plus3', name: '21 Plus Three', cat: 'table', blurb: 'Your two cards and the dealer\'s up card · a straight pays 9.16× · 96% return', mod: lazy('./games/plus3.js'), art: lobby.artPlusThree },
  { id: 'plus3boost', name: '21 Plus Three Boost', cat: 'bonus', blurb: 'Player-favored · three cards · a straight pays 11× · 102% return', mod: lazy('./games/plus3-boost.js'), art: lobby.artPlusThree },
  { id: 'threecolor', name: 'Three of a Color', cat: 'table', blurb: 'Three cards · all one color pays 3.08× · 96% return', mod: lazy('./games/threecolor.js'), art: gameArt.artThreeOfColor },
  { id: 'threecolorboost', name: 'Three of a Color Boost', cat: 'bonus', blurb: 'Player-favored · three cards · all one color pays 3.34× · 102% return', mod: lazy('./games/threecolor-boost.js'), art: gameArt.artThreeOfColor },
  { id: 'firsttail', name: 'First Tail', cat: 'table', blurb: 'Pick the flip of the first tail · up to six coins · 96% return', mod: lazy('./games/firsttail.js'), art: gameArt.artFirstTail },
  { id: 'firsttailboost', name: 'First Tail Boost', cat: 'bonus', blurb: 'Player-favored · pick the flip of the first tail · 102% return', mod: lazy('./games/firsttail-boost.js'), art: gameArt.artFirstTail },
  { id: 'coinpattern', name: 'Coin Pattern', cat: 'table', blurb: 'Pick a pattern of three coins in order · 96% return', mod: lazy('./games/coinpattern.js'), art: gameArt.artCoinPattern },
  { id: 'coinpatternboost', name: 'Coin Pattern Boost', cat: 'bonus', blurb: 'Player-favored · pick a pattern of three coins · 102% return', mod: lazy('./games/coinpattern-boost.js'), art: gameArt.artCoinPattern },
  { id: 'walk', name: 'Random Walk', cat: 'table', blurb: 'Three steps of plus or minus one · predict where you end · 96% return', mod: lazy('./games/walk.js'), art: gameArt.artRandomWalk },
  { id: 'walkboost', name: 'Random Walk Boost', cat: 'bonus', blurb: 'Player-favored · three steps · predict where you end · 102% return', mod: lazy('./games/walk-boost.js'), art: gameArt.artRandomWalk },
  { id: 'wheel', name: 'Lucky Wheel', cat: 'bonus', blurb: 'Player-favored · 102% return · one spin', mod: lazy('./games/wheel.js'), art: lobby.artWheel },
  { id: 'whack', name: 'Whack-a-Gem', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · 30 seconds · points and XP only', mod: whack, art: whack.art },
  { id: 'stack', name: 'Stack Tower', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · stack the slabs · points and XP only', mod: stack, art: stack.art },
  { id: 'reaction', name: 'Quick Draw', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · tap on green · five rounds · points and XP only', mod: reaction, art: reaction.art },
  { id: 'catch', name: 'Gem Catch', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · catch the gems · points and XP only', mod: gemCatch, art: gemCatch.art },
  { id: 'echo', name: 'Gem Echo', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · repeat the gems · points and XP only', mod: gemEcho, art: gemEcho.art },
  { id: 'strike', name: 'High Striker', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · five swings · points and XP only', mod: strike, art: strike.art },
  { id: 'lockpick', name: 'Lockpick', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · crack the code · points and XP only', mod: lockpick, art: lockpick.art },
  { id: 'dig', name: 'Gem Dig', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · dig for three gems · points and XP only', mod: gemDig, art: gemDig.art },
  { id: 'memory', name: 'Gem Pairs', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · find the pairs · points and XP only', mod: memory, art: memory.art },
];
dressLobbyCards(GAMES); // each small slot's lobby `art` becomes its world's cover (js/slot-covers.js)

const TRACK_FOR = { lobby: 'lobby', slots: 'gem', gem3d: 'gem', vaultrush: 'vault', blackjack: 'lounge', roulette: 'lounge', rouletteboost: 'lounge', dice: 'lounge', crash: 'gem', crashboost: 'crash', boostdice: 'lounge', coinflip: 'lounge', wheel: 'vault', hilo: 'lounge', scratch: 'vault', plinko: 'gem', plinkoboost: 'gem', mines: 'lounge', minesboost: 'lounge', keno: 'gem', kenoboost: 'keno', slotsboost: 'gem', vaultboost: 'vault' };
TRACK_FOR.hiloboost = 'lounge';
for (const sin of SINS) TRACK_FOR[sin.id] = 'sins';
TRACK_FOR.girls = 'gem';
TRACK_FOR.gemhd = 'gemhd';
TRACK_FOR.chuckaluck = 'lounge';
TRACK_FOR.chuckaluckboost = 'lounge';
TRACK_FOR.horses = 'paddock';
TRACK_FOR.keno = 'keno';
TRACK_FOR.crash = 'crash';
TRACK_FOR.mines = 'minefield';
TRACK_FOR.scratch = 'scratchfun';
TRACK_FOR.scratchboost = 'scratchfun';
TRACK_FOR.wheel = 'wheelspin';
// Roulette, Baccarat and their Boosts play the pieces in js/songs/orchestra.js (`screens`), which win over these entries
TRACK_FOR.roulette = 'redblack';
TRACK_FOR.dragontiger = 'banker';
TRACK_FOR.dragontigerboost = 'banker';
TRACK_FOR.baccarat = 'banker';
TRACK_FOR.baccaratboost = 'banker';
TRACK_FOR.gemstack = 'arcade';
TRACK_FOR.coinpusher = 'arcade';
TRACK_FOR.craps = 'lounge';
TRACK_FOR.crapsboost = 'lounge';
TRACK_FOR.gembreaker = 'arcade';
TRACK_FOR.threecard = 'lounge';
TRACK_FOR.threecardboost = 'lounge';
TRACK_FOR.pachinko = 'gem';
TRACK_FOR.sicbo = 'lounge';
TRACK_FOR.sicboboost = 'lounge';
TRACK_FOR.repeatroll = 'lounge';
TRACK_FOR.repeatrollboost = 'lounge';
TRACK_FOR.topdie = 'lounge';
TRACK_FOR.topdieboost = 'lounge';
TRACK_FOR.blackjackboost = 'lounge';
TRACK_FOR.diceclimb = 'lounge';
TRACK_FOR.diceclimbboost = 'lounge';
TRACK_FOR.sumtoten = 'lounge';
TRACK_FOR.sumtotenboost = 'lounge';
TRACK_FOR.dicerace = 'lounge';
TRACK_FOR.diceraceboost = 'lounge';
TRACK_FOR.newhigh = 'lounge';
TRACK_FOR.newhighboost = 'lounge';
TRACK_FOR.rollflip = 'lounge';
TRACK_FOR.rollflipboost = 'lounge';
TRACK_FOR.twobag = 'lounge';
TRACK_FOR.twobagboost = 'lounge';
TRACK_FOR.sixagain = 'lounge';
TRACK_FOR.sixagainboost = 'lounge';
TRACK_FOR.letitride = 'lounge';
TRACK_FOR.letitrideboost = 'lounge';
TRACK_FOR.edgewalk = 'lounge';
TRACK_FOR.edgewalkboost = 'lounge';
TRACK_FOR.gemswap = 'gem';
TRACK_FOR.penalty = 'vault';
TRACK_FOR.lottery = 'lounge';
TRACK_FOR.marbles = 'vault';
TRACK_FOR.bingo = 'lounge';
TRACK_FOR.fivecard = 'lounge';
TRACK_FOR.fivecardboost = 'lounge';
TRACK_FOR.pickbox = 'cabana';
TRACK_FOR.triple = 'gem';
TRACK_FOR.pickboxboost = 'cabana';
TRACK_FOR.twodice = 'lounge';
TRACK_FOR.lucky5 = 'gem';
TRACK_FOR.tripleboost = 'gem';
TRACK_FOR.nudge = 'gem';
TRACK_FOR.nudgeboost = 'gem';
TRACK_FOR.reddog = 'lounge';
TRACK_FOR.reddogboost = 'lounge';
TRACK_FOR.sixsymbols = 'lounge';
TRACK_FOR.sixsymbolsboost = 'lounge';
TRACK_FOR.twodiceboost = 'lounge';
TRACK_FOR.ladder = 'sundeck';
TRACK_FOR.ladderboost = 'sundeck';
TRACK_FOR.overunder = 'lounge';
TRACK_FOR.overunderboost = 'lounge';
TRACK_FOR.lucky5boost = 'gem';
TRACK_FOR.samecolor = 'lounge';
TRACK_FOR.samecolorboost = 'lounge';
TRACK_FOR.sixcount = 'lounge';
TRACK_FOR.sixcountboost = 'lounge';
TRACK_FOR.coinstreak = 'lounge';
TRACK_FOR.coinstreakboost = 'lounge';
TRACK_FOR.diceduel = 'lounge';
TRACK_FOR.diceduelboost = 'lounge';
TRACK_FOR.pickthree = 'lounge';
TRACK_FOR.pickthreeboost = 'lounge';
TRACK_FOR.doubles = 'lounge';
TRACK_FOR.doublesboost = 'lounge';
TRACK_FOR.acehunt = 'lounge';
TRACK_FOR.acehuntboost = 'lounge';
TRACK_FOR.suithunt = 'lounge';
TRACK_FOR.suithuntboost = 'lounge';
TRACK_FOR.wildtriple = 'gem';
TRACK_FOR.wildtripleboost = 'gem';
TRACK_FOR.bellbonus = 'gem';
TRACK_FOR.bellbonusboost = 'gem';
TRACK_FOR.stardouble = 'gem';
TRACK_FOR.stardoubleboost = 'gem';
TRACK_FOR.doublepick = 'lounge';
TRACK_FOR.doublepickboost = 'lounge';
TRACK_FOR.triplepick = 'lounge';
TRACK_FOR.triplepickboost = 'lounge';
TRACK_FOR.pickrank = 'lounge';
TRACK_FOR.pickrankboost = 'lounge';
TRACK_FOR.picksuit = 'lounge';
TRACK_FOR.picksuitboost = 'lounge';
TRACK_FOR.pickcolor = 'lounge';
TRACK_FOR.pickcolorboost = 'lounge';
TRACK_FOR.rps = 'lounge';
TRACK_FOR.rpsboost = 'lounge';
TRACK_FOR.plus3 = 'lounge';
TRACK_FOR.plus3boost = 'lounge';
TRACK_FOR.threecolor = 'lounge';
TRACK_FOR.threecolorboost = 'lounge';
TRACK_FOR.firsttail = 'lounge';
TRACK_FOR.firsttailboost = 'lounge';
TRACK_FOR.coinpattern = 'lounge';
TRACK_FOR.coinpatternboost = 'lounge';
TRACK_FOR.walk = 'lounge';
TRACK_FOR.walkboost = 'lounge';
TRACK_FOR.rising = 'lounge';
TRACK_FOR.risingboost = 'lounge';
TRACK_FOR.whack = 'gem';
TRACK_FOR.stack = 'vault';
TRACK_FOR.memory = 'lounge';
TRACK_FOR.reaction = 'gem';
TRACK_FOR.catch = 'gem';
TRACK_FOR.echo = 'gem';
TRACK_FOR.strike = 'vault';
TRACK_FOR.lockpick = 'lounge';
TRACK_FOR.dig = 'gem';
TRACK_FOR.progress = 'progress';
TRACK_FOR.packrip = 'lounge';
TRACK_FOR.clusterpop = 'lounge';
TRACK_FOR.dominochain = 'lounge';
TRACK_FOR.ringecho = 'lounge';
TRACK_FOR.multiplierduo = 'lounge';
TRACK_FOR.tileflip = 'lounge';
TRACK_FOR.orbitmatch = 'lounge';
TRACK_FOR.colorruns = 'lounge';
TRACK_FOR.compasspick = 'lounge';
TRACK_FOR.gapfill = 'lounge';
TRACK_FOR.zigzag = 'lounge';
TRACK_FOR.tangle = 'lounge';
TRACK_FOR.cyclecount = 'lounge';
TRACK_FOR.balancebeam = 'lounge';
TRACK_FOR.bracket = 'lounge';
TRACK_FOR.dialspread = 'lounge';
TRACK_FOR.switchgrid = 'lounge';
TRACK_FOR.switchgridboost = 'lounge';
TRACK_FOR.geartrain = 'lounge';
TRACK_FOR.geartrainboost = 'lounge';
TRACK_FOR.cheapestroute = 'lounge';
TRACK_FOR.cheapestrouteboost = 'lounge';
TRACK_FOR.symmetrygrid = 'lounge';
TRACK_FOR.symmetrygridboost = 'lounge';
TRACK_FOR.mirrormaze = 'lounge';
TRACK_FOR.mirrormazeboost = 'lounge';
TRACK_FOR.tidepools = 'lounge';
TRACK_FOR.tidepoolsboost = 'lounge';
TRACK_FOR.roombooking = 'lounge';
TRACK_FOR.roombookingboost = 'lounge';
TRACK_FOR.mapcolors = 'lounge';
TRACK_FOR.mapcolorsboost = 'lounge';
TRACK_FOR.hailstone = 'lounge';
TRACK_FOR.hailstoneboost = 'lounge';
TRACK_FOR.treeheight = 'lounge';
TRACK_FOR.treeheightboost = 'lounge';
TRACK_FOR.stacksort = 'lounge';
TRACK_FOR.stacksortboost = 'lounge';
TRACK_FOR.heapswaps = 'lounge';
TRACK_FOR.heapswapsboost = 'lounge';
TRACK_FOR.linkup = 'lounge';
TRACK_FOR.linkupboost = 'lounge';
TRACK_FOR.towermoves = 'lounge';
TRACK_FOR.towermovesboost = 'lounge';
TRACK_FOR.pancakesort = 'lounge';
TRACK_FOR.pancakesortboost = 'lounge';
TRACK_FOR.nimheaps = 'lounge';
TRACK_FOR.nimheapsboost = 'lounge';
TRACK_FOR.slidepuzzle = 'lounge';
TRACK_FOR.slidepuzzleboost = 'lounge';
TRACK_FOR.latincheck = 'lounge';
TRACK_FOR.latincheckboost = 'lounge';
TRACK_FOR.roundrobin = 'lounge';
TRACK_FOR.roundrobinboost = 'lounge';
TRACK_FOR.codebreaker = 'lounge';
TRACK_FOR.codebreakerboost = 'lounge';
TRACK_FOR.magicsquare = 'lounge';
TRACK_FOR.magicsquareboost = 'lounge';
TRACK_FOR.subsetsum = 'lounge';
TRACK_FOR.subsetsumboost = 'lounge';
TRACK_FOR.pairingup = 'lounge';
TRACK_FOR.pairingupboost = 'lounge';
TRACK_FOR.mirrorrun = 'lounge';
TRACK_FOR.mirrorrunboost = 'lounge';
TRACK_FOR.ladderclimb = 'lounge';
TRACK_FOR.ladderclimbboost = 'lounge';
TRACK_FOR.chainreact = 'lounge';
TRACK_FOR.chainreactboost = 'lounge';
TRACK_FOR.waterjugs = 'lounge';
TRACK_FOR.waterjugsboost = 'lounge';
TRACK_FOR.bitflip = 'lounge';
TRACK_FOR.bitflipboost = 'lounge';
TRACK_FOR.stablematch = 'lounge';
TRACK_FOR.stablematchboost = 'lounge';
TRACK_FOR.parkinglot = 'lounge';
TRACK_FOR.parkinglotboost = 'lounge';
TRACK_FOR.longestclimb = 'lounge';
TRACK_FOR.longestclimbboost = 'lounge';
TRACK_FOR.cointowers = 'lounge';
TRACK_FOR.cointowersboost = 'lounge';
TRACK_FOR.bridgehands = 'lounge';
TRACK_FOR.bridgehandsboost = 'lounge';
TRACK_FOR.ropeknots = 'lounge';
TRACK_FOR.ropeknotsboost = 'lounge';
TRACK_FOR.lanternrow = 'lounge';
TRACK_FOR.lanternrowboost = 'lounge';
TRACK_FOR.elevatorstops = 'lounge';
TRACK_FOR.elevatorstopsboost = 'lounge';
TRACK_FOR.tilespiral = 'lounge';
TRACK_FOR.tilespiralboost = 'lounge';
TRACK_FOR.dominolinks = 'lounge';
TRACK_FOR.dominolinksboost = 'lounge';
TRACK_FOR.seatingchart = 'lounge';
TRACK_FOR.seatingchartboost = 'lounge';
TRACK_FOR.weighingscale = 'lounge';
TRACK_FOR.weighingscaleboost = 'lounge';
TRACK_FOR.beadstring = 'lounge';
TRACK_FOR.beadstringboost = 'lounge';
TRACK_FOR.tightrope = 'lounge';
TRACK_FOR.tightropeboost = 'lounge';
TRACK_FOR.rollingdie = 'lounge';
TRACK_FOR.rollingdieboost = 'lounge';
TRACK_FOR.tugofwar = 'lounge';
TRACK_FOR.tugofwarboost = 'lounge';
TRACK_FOR.hatcheck = 'lounge';
TRACK_FOR.hatcheckboost = 'lounge';
TRACK_FOR.dicehands = 'lounge';
TRACK_FOR.dicehandsboost = 'lounge';
TRACK_FOR.oddone = 'lounge';
TRACK_FOR.oddoneboost = 'lounge';
TRACK_FOR.coupondice = 'lounge';
TRACK_FOR.coupondiceboost = 'lounge';
TRACK_FOR.ladderrungs = 'lounge';
TRACK_FOR.ladderrungsboost = 'lounge';
TRACK_FOR.mailboxmix = 'lounge';
TRACK_FOR.mailboxmixboost = 'lounge';
TRACK_FOR.pairingdice = 'lounge';
TRACK_FOR.pairingdiceboost = 'lounge';
TRACK_FOR.lowdrop = 'lounge';
TRACK_FOR.lowdropboost = 'lounge';
TRACK_FOR.rundice = 'lounge';
TRACK_FOR.rundiceboost = 'lounge';
TRACK_FOR.mirrordice = 'lounge';
TRACK_FOR.mirrordiceboost = 'lounge';
TRACK_FOR.sumedge = 'lounge';
TRACK_FOR.sumedgeboost = 'lounge';
TRACK_FOR.gapdice = 'lounge';
TRACK_FOR.gapdiceboost = 'lounge';
TRACK_FOR.spreaddice = 'lounge';
TRACK_FOR.spreaddiceboost = 'lounge';
TRACK_FOR.evenoddsplit = 'lounge';
TRACK_FOR.evenoddsplitboost = 'lounge';
TRACK_FOR.secondhigh = 'lounge';
TRACK_FOR.secondhighboost = 'lounge';
TRACK_FOR.dicedifference = 'lounge';
TRACK_FOR.dicedifferenceboost = 'lounge';
TRACK_FOR.headsrow = 'lounge';
TRACK_FOR.headsrowboost = 'lounge';
TRACK_FOR.cardpair = 'lounge';
TRACK_FOR.cardpairboost = 'lounge';
TRACK_FOR.luckyseven = 'lounge';
TRACK_FOR.luckysevenboost = 'lounge';
TRACK_FOR.dialspreadboost = 'lounge';
TRACK_FOR.bracketboost = 'lounge';
TRACK_FOR.balancebeamboost = 'lounge';
TRACK_FOR.cyclecountboost = 'lounge';
TRACK_FOR.tangleboost = 'lounge';
TRACK_FOR.zigzagboost = 'lounge';
TRACK_FOR.gapfillboost = 'lounge';
TRACK_FOR.compasspickboost = 'lounge';
TRACK_FOR.colorrunsboost = 'lounge';
TRACK_FOR.orbitmatchboost = 'lounge';
TRACK_FOR.tileflipboost = 'lounge';
TRACK_FOR.multiplierduoboost = 'lounge';
TRACK_FOR.ringechoboost = 'lounge';
TRACK_FOR.dominochainboost = 'lounge';
TRACK_FOR.clusterpopboost = 'lounge';
TRACK_FOR.twin = 'lounge';
TRACK_FOR.twinboost = 'lounge';
TRACK_FOR.tworeel = 'gem';
TRACK_FOR.tworeelboost = 'gem';
TRACK_FOR.neighbour = 'lounge';
TRACK_FOR.neighbourboost = 'lounge';
TRACK_FOR.alldiff = 'lounge';
TRACK_FOR.alldiffboost = 'lounge';
TRACK_FOR.redfive = 'lounge';
TRACK_FOR.faces = 'lounge';
TRACK_FOR.facesboost = 'lounge';
TRACK_FOR.redfiveboost = 'lounge';
TRACK_FOR.aces5 = 'lounge';
TRACK_FOR.aces5boost = 'lounge';
TRACK_FOR.thirteen = 'lounge';
TRACK_FOR.thirteenboost = 'lounge';
TRACK_FOR.hightotal = 'lounge';
TRACK_FOR.hightotalboost = 'lounge';
TRACK_FOR.oddthree = 'lounge';
TRACK_FOR.oddthreeboost = 'lounge';
TRACK_FOR.samesuit = 'lounge';
TRACK_FOR.samesuitboost = 'lounge';
TRACK_FOR.over14 = 'lounge';
TRACK_FOR.over14boost = 'lounge';
TRACK_FOR.lowdice = 'lounge';
TRACK_FOR.lowdiceboost = 'lounge';
TRACK_FOR.topcard = 'lounge';
TRACK_FOR.topcardboost = 'lounge';
TRACK_FOR.pairparity = 'lounge';
TRACK_FOR.pairparityboost = 'lounge';
TRACK_FOR.oddtotal = 'lounge';
TRACK_FOR.oddtotalboost = 'lounge';
TRACK_FOR.luckypairs = 'lounge';
TRACK_FOR.luckypairsboost = 'lounge';
TRACK_FOR.diceorder = 'lounge';
TRACK_FOR.diceorderboost = 'lounge';
TRACK_FOR.latticewalk = 'walk';
TRACK_FOR.latticewalkboost = 'walk';
TRACK_FOR.urndraw = 'bag';
TRACK_FOR.urndrawboost = 'bag';
TRACK_FOR.ropeslides = 'paddock';
TRACK_FOR.ropeslidesboost = 'paddock';
TRACK_FOR.threedoors = 'lemongrove';
TRACK_FOR.threedoorsboost = 'lemongrove';
TRACK_FOR.tilematch = 'patterns';
TRACK_FOR.tilematchboost = 'patterns';
TRACK_FOR.fourdoors = 'lemongrove';
TRACK_FOR.fourdoorsboost = 'lemongrove';
TRACK_FOR.treasuredig = 'minefield';
TRACK_FOR.treasuredigboost = 'minefield';
TRACK_FOR.hotcold = 'redblack';
TRACK_FOR.hotcoldboost = 'redblack';
TRACK_FOR.balloonpump = 'crash';
TRACK_FOR.balloonpumpboost = 'crash';
TRACK_FOR.pairflip = 'felt';
TRACK_FOR.pairflipboost = 'felt';
TRACK_FOR.dialwindow = 'promenade';
TRACK_FOR.dialwindowboost = 'promenade';
TRACK_FOR.bucketpick = 'arcade';
TRACK_FOR.bucketpickboost = 'arcade';
TRACK_FOR.bracketpick = 'keno';
TRACK_FOR.bracketpickboost = 'keno';
TRACK_FOR.trackpick = 'turbo';
TRACK_FOR.trackpickboost = 'turbo';
TRACK_FOR.hintshop = 'progress';
TRACK_FOR.hintshopboost = 'progress';
TRACK_FOR.nextcard = 'lounge';
TRACK_FOR.nextcardboost = 'lounge';
TRACK_FOR.presswin = 'citrus';
TRACK_FOR.presswinboost = 'citrus';
TRACK_FOR.twinwheels = 'lounge';
TRACK_FOR.twinwheelsboost = 'lounge';
TRACK_FOR.scratchsix = 'scratchfun';
TRACK_FOR.scratchsixboost = 'scratchfun';
TRACK_FOR.combolock = 'softreset';
TRACK_FOR.combolockboost = 'softreset';
TRACK_FOR.dartaim = 'arcade';
TRACK_FOR.dartaimboost = 'arcade';
TRACK_FOR.frogpond = 'bubble';
TRACK_FOR.frogpondboost = 'bubble';
TRACK_FOR.sealedbid = 'strawhat';
TRACK_FOR.sealedbidboost = 'strawhat';
TRACK_FOR.respinwheel = 'wheelspin';
TRACK_FOR.respinwheelboost = 'wheelspin';
TRACK_FOR.videopoker = 'poker';
TRACK_FOR.videopokerboost = 'poker';
TRACK_FOR.deuceswildboost = 'poker';
TRACK_FOR.andarbahar = 'felt';
TRACK_FOR.andarbaharboost = 'felt';
TRACK_FOR.fantan = 'banker';
TRACK_FOR.fantanboost = 'banker';
TRACK_FOR.shutbox = 'tumble';
TRACK_FOR.shutboxboost = 'tumble';
TRACK_FOR.yacht = 'rally';
TRACK_FOR.yachtboost = 'rally';
TRACK_FOR.twinorsuit = 'lounge';
TRACK_FOR.twinorsuitboost = 'lounge';
TRACK_FOR.tripleheads = 'lounge';
TRACK_FOR.tripleheadsboost = 'lounge';
TRACK_FOR.majoritycoins = 'lounge';
TRACK_FOR.majoritycoinsboost = 'lounge';
TRACK_FOR.doubleheads = 'lounge';
TRACK_FOR.doubleheadsboost = 'lounge';
TRACK_FOR.bigdie = 'lounge';
TRACK_FOR.bigdieboost = 'lounge';
TRACK_FOR.odddie = 'lounge';
TRACK_FOR.odddieboost = 'lounge';
TRACK_FOR.bothbig = 'lounge';
TRACK_FOR.bothbigboost = 'lounge';
TRACK_FOR.eitherbig = 'lounge';
TRACK_FOR.eitherbigboost = 'lounge';
TRACK_FOR.justonebig = 'lounge';
TRACK_FOR.justonebigboost = 'lounge';
TRACK_FOR.mixedcoins = 'lounge';
TRACK_FOR.mixedcoinsboost = 'lounge';
TRACK_FOR.loneone = 'lounge';
TRACK_FOR.anypair = 'lounge';
TRACK_FOR.anypairboost = 'lounge';
TRACK_FOR.allsame = 'lounge';
TRACK_FOR.allsameboost = 'lounge';
TRACK_FOR.doubleace = 'lounge';
TRACK_FOR.doubleaceboost = 'lounge';
TRACK_FOR.quadheads = 'lounge';
TRACK_FOR.quadheadsboost = 'lounge';
TRACK_FOR.exactlytwoboost = 'lounge';
TRACK_FOR.coinmatch3boost = 'lounge';
TRACK_FOR.flushthree = 'lounge';
TRACK_FOR.flushthreeboost = 'lounge';
TRACK_FOR.loneoneboost = 'lounge';
TRACK_FOR.smalldoubles = 'lounge';
TRACK_FOR.smalldoublesboost = 'lounge';
TRACK_FOR.nosix = 'lounge';
TRACK_FOR.nosixboost = 'lounge';
TRACK_FOR.dicethirteen = 'lounge';
TRACK_FOR.dicethirteenboost = 'lounge';
TRACK_FOR.bothblack = 'lounge';
TRACK_FOR.bothblackboost = 'lounge';
TRACK_FOR.pickcoin = 'lounge';
TRACK_FOR.pickcoinboost = 'lounge';
TRACK_FOR.pickcard = 'lounge';
TRACK_FOR.pickcardboost = 'lounge';
TRACK_FOR.horsesboost = 'paddock';
TRACK_FOR.facepick = 'lounge';
TRACK_FOR.twofaces = 'lounge';
TRACK_FOR.twofacesboost = 'lounge';
TRACK_FOR.threefaces = 'lounge';
TRACK_FOR.threefacesboost = 'lounge';
TRACK_FOR.fourfaces = 'lounge';
TRACK_FOR.fourfacesboost = 'lounge';
TRACK_FOR.facepickboost = 'lounge';
TRACK_FOR.fivefaces = 'lounge';
TRACK_FOR.fivefacesboost = 'lounge';
TRACK_FOR.headshigh = 'lounge';
TRACK_FOR.headshighboost = 'lounge';
TRACK_FOR.headsred = 'lounge';
TRACK_FOR.headsredboost = 'lounge';
TRACK_FOR.tailseven = 'lounge';
TRACK_FOR.tailsevenboost = 'lounge';
TRACK_FOR.aceorking = 'lounge';
TRACK_FOR.aceorkingboost = 'lounge';
TRACK_FOR.bothlow = 'lounge';
TRACK_FOR.bothlowboost = 'lounge';
TRACK_FOR.bothhigh = 'lounge';
TRACK_FOR.bothhighboost = 'lounge';
TRACK_FOR.sevenoreleven = 'lounge';
TRACK_FOR.sevenorelevenboost = 'lounge';
TRACK_FOR.samehalf = 'lounge';
TRACK_FOR.samehalfboost = 'lounge';
TRACK_FOR.coinmatch3 = 'lounge';
TRACK_FOR.exactlytwo = 'lounge';
TRACK_FOR.lowthree = 'lounge';
TRACK_FOR.dicerun = 'lounge';
TRACK_FOR.cardrun = 'lounge';
TRACK_FOR.dicerunboost = 'lounge';
TRACK_FOR.cardrunboost = 'lounge';
TRACK_FOR.acefirst = 'lounge';
TRACK_FOR.acefirstboost = 'lounge';
TRACK_FOR.starpair = 'lounge';
TRACK_FOR.starpairboost = 'lounge';
TRACK_FOR.lowthreeboost = 'lounge';
TRACK_FOR.vaultkey = 'powerup';
TRACK_FOR.vaultkeyboost = 'powerup';
TRACK_FOR.cherryscatter = 'gem';
TRACK_FOR.cherryscatterboost = 'gem';
TRACK_FOR.fourdice = 'lounge';
TRACK_FOR.fourdiceboost = 'lounge';
TRACK_FOR.longestrun = 'lounge';
TRACK_FOR.longestrunboost = 'lounge';
TRACK_FOR.gumdropfalls = 'candy';
TRACK_FOR.gumdropfallsboost = 'candy';

// ---- lock screen (break, out of coins) -------------------------------------------
function showLock(r) {
  // Out of tokens has no clock: the way back is the Add button, or the daily tokens in the lobby.
  const broke = r.kind === 'broke';
  const timer = h('div', { class: 'lock-timer' });
  const upd = () => {
    if (broke) return;
    const ms = r.until - Date.now();
    timer.textContent = ms > 0 ? 'Back in ' + fmtDuration(ms) : 'You can play again now.';
  };
  upd();
  const iv = setInterval(upd, 1000);
  duck(true);
  const actions = broke
    ? [{ label: `Add ${fmt(store.TOP_UP_COINS)}`, value: 'add', primary: true }, { label: 'Back to lobby', value: true }]
    : [{ label: 'Back to lobby', value: true, primary: true }];
  modal({
    title: r.title,
    className: 'lock',
    dismissible: false,
    // "kit": js/theme.js takes an unmarked box in a dialog for a game's board and backs it dark
    body: h('div', { class: 'kit' }, h('p', { text: r.text }), timer),
    actions,
  }).then((value) => {
    clearInterval(iv);
    duck(false);
    if (value === 'add') {
      const gained = store.topUp();
      if (gained) {
        audio.sfx('coin'); // a top-up is a small win: one coin, once (the Back to lobby path stays silent)
        toast(`+${fmt(gained)} in tokens`);
      }
      return; // stay at the table: the bet can go again
    }
    location.hash = '#/';
  });
}
function ensurePlayable() {
  const r = store.lockReason();
  if (!r) return true;
  showLock(r);
  return false;
}
// The free mini-games stake nothing, so an empty purse (kind 'broke') does not stop them. A break the player asked for still does.
function ensureNoBreak() {
  const r = store.lockReason();
  if (!r || r.kind !== 'break') return true;
  showLock(r);
  return false;
}

// ---- wallet bar -------------------------------------------------------------------------------
const balEl = h('span', { class: 'bal-num' });
const netEl = h('span', { class: 'net' });
function renderWallet() {
  const st = store.getState();
  // a long balance makes the phone header tighten (css/app.css); the count passes through both ends, so the longer one decides
  const len = Math.max(fmt(Number(balEl.dataset.v || 0)).length, fmt(st.balance).length);
  balEl.classList.toggle('long', len >= '₿100,000.00'.length);
  balEl.classList.toggle('xlong', len >= '₿10,000,000.00'.length);
  countUp(balEl, st.balance);
  const net = store.getSession().net;
  netEl.textContent = 'Session ' + fmtSigned(net);
  netEl.className = 'net ' + (net > 0 ? 'up' : net < 0 ? 'down' : '');
}


// ---- "your numbers" panel -----------------------------------------------------------------------
function openNumbers() {
  const st = store.getState();
  const se = store.getSession();
  const returned = st.stats.wagered ? ((100 * st.stats.won) / st.stats.wagered).toFixed(1) + '%' : '—';
  const row = (k, v) => h('tr', {}, h('th', { text: k }), h('td', { text: v }));

  const realitySel = h('select', { 'aria-label': 'Reality check interval' }, [10, 20, 30, 60].map((m) => h('option', { value: m, text: m + ' minutes', selected: m === st.realityMinutes })));

  // Master switch for Turbo and Auto spins: OFF works at once, ON only takes effect tomorrow.
  // A press does what the button reads, not what the save says now: another tab may have turned them off since it was
  // painted, and a press on "Turn off" must never schedule them back on.
  let shownOn = false;
  const quickState = h('strong', {});
  const quickBtn = h('button', { class: 'btn btn-ghost', onclick: () => {
    if (shownOn) {
      store.setQuickAllowed(false);
      toast('Turbo and Auto spins are off');
    } else {
      store.setQuickAllowed(true);
      toast('They come back tomorrow');
    }
    paintQuick();
  } });
  const paintQuick = () => {
    const on = (shownOn = store.quickAllowed());
    const waiting = store.getState().nextQuickAllowed === true;
    quickState.textContent = on ? 'On' : waiting ? 'Off, comes back tomorrow' : 'Off';
    quickBtn.textContent = on ? 'Turn off' : waiting ? 'Waiting for tomorrow' : 'Turn on (from tomorrow)';
    quickBtn.setAttribute('aria-label', quickBtn.textContent + ' Turbo and Auto spins'); // UI-L180-1: the name says what the button changes
    quickBtn.disabled = !on && waiting;
  };
  paintQuick();
  const pace = se.seconds >= 120 ? (se.rounds / (se.seconds / 60)).toFixed(1) + ' rounds a minute' : '—';
  // The Progress and Arcade pages were only linked from the lobby's progress card, far down the lobby. A link closes the dialog
  // itself, so the new page keeps the focus (closing on the route change would hand it back to "Your numbers").
  const pageLink = (href, text) => h('a', { class: 'btn btn-ghost', href, text, onclick: (e) => e.target.closest('.modal').querySelector('.modal-actions button').click() });

  const body = h(
    'div',
    { class: 'numbers' },
    h('div', { class: 'setting wrap' }, pageLink('#/progress', 'Progress'), pageLink('#/arcade', 'Arcade')),
    h('table', {}, h('tbody', {}, row('Balance', fmt(st.balance)), row('This session', `${fmtSigned(se.net)}\u00a0· ${se.rounds}\u00a0rounds\u00a0· ${fmtDuration(se.seconds * 1000)}`), row('Pace this session', pace), row('Today', `${st.roundsToday} rounds`), row('All time wagered', fmt(st.stats.wagered)), row('All time paid back', fmt(st.stats.won)), row('All time net', fmtSigned(st.stats.won - st.stats.wagered)), row('Paid back per ₿1 wagered', returned), row('Rounds played', fmtNum(st.stats.rounds)), row('On Turbo or Auto spins', `${fmtNum(st.stats.fastRounds)} Turbo · ${fmtNum(st.stats.autoRounds)} Auto`), row('Time played', fmtDuration(st.stats.seconds * 1000)), row('Biggest single win', fmt(st.stats.biggestWin)))),
    h('p', { class: 'honest', text: 'Most games here pay back less than you put in, on average: the usual return is about 96% (roulette 97.3%, blackjack about 99% with the suggested chart). Short runs can look very different. Long runs do not. The Player-favored games, marked in the lobby, pay back about 102% on average as a group, so over time the house loses money on them. They are here for fun, and their numbers show up in your totals like any other game.' }),
    h('h3', { text: 'Your limits' }),
    h('div', { class: 'setting' }, h('label', {}, 'Reality check every ', realitySel), h('button', { class: 'btn btn-ghost', text: 'Save', 'aria-label': 'Save reality check interval', onclick: () => {
      store.setRealityMinutes(Number(realitySel.value));
      toast('Saved');
    } })),
    h('h3', { text: 'Speed tools' }),
    h('div', { class: 'setting' }, h('span', {}, 'Turbo and Auto spins: ', quickState), quickBtn),
    h('p', { class: 'muted small', text: 'Real-money sites in the UK and Ontario ban both because speed means more rounds an hour. Turning them off works right away. Turning them back on only takes effect tomorrow, so a bad session cannot talk you into it.' }),
    h('h3', { text: 'Take a break' }),
    h('div', { class: 'setting wrap' }, [['30 minutes', 30], ['2 hours', 120], ['Rest of today', 'day']].map(([label, v]) => h('button', { class: 'btn btn-ghost', text: label, 'aria-label': 'Take a break for ' + label.toLowerCase(), onclick: (e) => {
      toast(store.startBreak(v) ? 'Break started' : 'Your longer break still stands');
      // The dialog's own Close (as pageLink does): modal()'s close() removes its listeners and returns the focus to "Your numbers".
      e.currentTarget.closest('.modal').querySelector('.modal-actions button').click();
      location.hash = '#/';
    } }))),
  );
  modal({ title: 'Your numbers', body, className: 'wide', actions: [{ label: 'Close', value: true, primary: true }] });
  // The switch follows a change made elsewhere (another tab, or midnight) while the dialog is open.
  const off = store.subscribe(() => (quickBtn.isConnected ? paintQuick() : off()));
}

// ---- reality check ------------------------------------------------------------------------------
let realityOpen = false;
async function reality() {
  realityOpen = true;
  duck(true);
  const st = store.getState();
  const se = store.getSession();
  const choice = await modal({
    title: `${st.realityMinutes} minutes of play`,
    dismissible: false,
    noDefault: true, // the check can open in the middle of a key run or a tap: none of those may choose
    body: h('div', { class: 'kit' }, h('p', { text: `This session: ${fmtSigned(se.net)} over ${se.rounds} ${se.rounds === 1 ? 'round' : 'rounds'}.` }), h('p', { class: 'muted', text: 'Is this still how you want to spend the next while?' })),
    actions: [
      { label: 'I am done for today', value: 'day', primary: true },
      { label: 'Take 30 minutes', value: 30 },
      { label: 'Keep playing', value: 'go', subtle: true },
    ],
  });
  duck(false);
  // A route change (the phone's Back gesture) closes the dialog with undefined. That is no answer: the check stays due, so the next
  // realityCheck() asks again. A chosen button starts the next interval.
  if (choice !== undefined) store.ackReality();
  if (choice === 'day' || choice === 30) {
    store.startBreak(choice);
    // leave the game first and let the route run: a hash change after the lock opens would close it and take its focus
    if (location.hash !== '#/') await new Promise((done) => { window.addEventListener('hashchange', done, { once: true }); location.hash = '#/'; });
    showLock(store.lockReason());
  }
  realityOpen = false;
}

// A timed round cannot wait, and the dialog would cover its Cash out: the check is held while the game on screen says a round is live
// (Crash, Crash Boost), and the game calls ctx.roundSettled() as soon as that round ends.
function realityCheck() {
  if (store.realityDue() && !realityOpen && !current?.live?.()) reality();
}

// ---- sound: one big switch (music and effects together), a small options panel, and the M key ---------------------------
const SPEAKER = 'M4 9h4l5-4v14l-5-4H4z';
const SOUND_WAVES = 'M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12';
const SOUND_OFF = 'M16 9l6 6m0-6-6 6';
function speakerIcon(on) {
  return s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'snd-svg' }, s('path', { d: SPEAKER, fill: 'currentColor' }), on ? s('path', { d: SOUND_WAVES, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }) : s('path', { d: SOUND_OFF, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
}

function soundControl() {
  const bars = [0, 1, 2].map(() => h('i'));
  const eq = h('span', { class: 'eq', 'aria-hidden': 'true' }, bars);
  const iconOn = h('span', { class: 'snd-on' }, speakerIcon(true));
  const iconOff = h('span', { class: 'snd-off' }, speakerIcon(false));
  const label = h('span', { class: 'sound-label', text: 'Sound' });
  const toggle = h('button', { class: 'icon-btn sound-btn', type: 'button', 'aria-label': 'Sound', 'aria-pressed': 'true' /* UI-W82-1: a constant name; the state is aria-pressed alone */, title: 'Turn sound on or off (press M)' }, eq, iconOn, iconOff, label);
  const more = h('button', { class: 'icon-btn sound-more', type: 'button', 'aria-label': 'Music, effects and volume', 'aria-haspopup': 'true', 'aria-expanded': 'false', title: 'Music, effects and volume' }, h('span', { 'aria-hidden': 'true', text: '⋯' }));
  const music = h('input', { type: 'checkbox' });
  const fx = h('input', { type: 'checkbox' });
  const vol = h('input', { type: 'range', min: 0, max: 100, step: 1, 'aria-label': 'Volume' });
  const now = h('div', { class: 'snd-now muted small' });
  // Next song: another song of this screen's style (js/audio.js nextSong); off with music off or while another tab holds the song
  const next = h('button', { class: 'snd-next', type: 'button', title: 'Play another song suited to this screen' }, 'Next song');
  next.addEventListener('click', () => audio.nextSong());
  const panel = h('div', { class: 'snd-panel', hidden: true }, h('label', {}, music, 'Music'), h('label', {}, fx, 'Sound effects'), h('label', { class: 'vol' }, 'Volume', vol), now, next, h('p', { class: 'muted small', text: 'All music is original and made live in your browser. Press M any time to turn sound on or off.' }));
  const wrap = h('div', { class: 'sound' }, toggle, more, panel);
  const setOpen = (open) => {
    panel.hidden = !open;
    more.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => {
    audio.setSoundOn(!audio.soundOn());
    toast(audio.soundOn() ? 'Sound on' : 'Sound off (press M to turn it back on)');
  });
  more.addEventListener('click', () => setOpen(panel.hidden));
  document.addEventListener('pointerdown', (e) => {
    if (!panel.hidden && !wrap.contains(e.target)) setOpen(false);
  });
  // Escape closes the panel and gives focus back to the options button (the keyboard way out of a popover)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) { setOpen(false); more.focus(); }
  });
  music.addEventListener('change', () => audio.setMusic(music.checked));
  fx.addEventListener('change', () => audio.setFx(fx.checked));
  vol.addEventListener('input', () => audio.setVolume(vol.value / 100));
  const sync = (st) => {
    music.checked = st.music;
    fx.checked = st.fx;
    vol.value = Math.round(st.vol * 100);
    const on = st.music || st.fx;
    label.textContent = on ? 'Sound on' : 'Sound off';
    toggle.setAttribute('aria-pressed', String(on));
    toggle.title = on ? 'Sound is on. Click or press M to turn it off.' : 'Sound is off. Click or press M to turn it on.';
    wrap.classList.toggle('on', on);
    wrap.classList.toggle('off', !on);
    now.textContent = st.music ? (st.track ? 'Now playing: ' + st.track : st.elsewhere ? 'Playing in another tab' : 'Starting\u2026') : 'Music is off';
    next.disabled = !audio.canNext();
  };
  audio.onChange(sync);
  sync(audio.getState());
  // M turns sound on and off from anywhere, except while typing in a field
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'm' && e.key !== 'M') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target?.closest?.('input, textarea, select, [contenteditable]')) return;
    audio.setSoundOn(!audio.soundOn());
    toast(audio.soundOn() ? 'Sound on' : 'Sound off (press M to turn it back on)');
  });
  let frames = 0;
  let unseen = false; // the bars are not on screen (hidden on a phone, or sound off)
  (function animate() {
    if (frames++ % 30 === 0) unseen = !bars[0].getClientRects().length;
    const lv = unseen ? 0 : audio.getLevel();
    const t = performance.now();
    bars.forEach((b, i) => b.style.setProperty('--h', (0.2 + lv * (0.55 + 0.45 * Math.sin(t / (170 + i * 60) + i * 2))).toFixed(2)));
    // in silence, look again in a tenth of a second rather than at every frame
    if (lv > 0) requestAnimationFrame(animate);
    else { frames = 0; setTimeout(animate, unseen ? 400 : 100); }
  })();
  return wrap;
}

// "Your numbers" in the top bar: its words, or on a phone (560 px and under, css/app.css) a bar-chart icon with the words kept for screen readers
function numbersButton() {
  const icon = s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'numbers-ico' }, s('path', { d: 'M4 11h4v9H4zm6-7h4v16h-4zm6 10h4v6h-4z', fill: 'currentColor' }));
  return h('button', { class: 'icon-btn numbers-btn', type: 'button', title: 'Your numbers', onclick: openNumbers }, icon, h('span', { class: 'numbers-label', text: 'Your numbers' }));
}

// ---- shell + routing ----------------------------------------------------------------------------
const view = h('main', { class: 'view', id: 'main' });
const app = document.getElementById('app');
app.append(
  h(
    'header',
    { class: 'topbar' },
    h('a', { class: 'brand', href: '#/' }, h('img', { class: 'brand-mark', src: 'assets/ui/mark.webp', alt: '', width: '40', height: '40', draggable: 'false' }), h('span', { class: 'brand-name' }, ...[...'Freeplay'].map((c, i) => h('span', { class: 'bl bl' + i, text: c })))), // light theme, 2026-12-13 (cross-lane change for the art lane): the coin mark and one colour per letter; the name still reads "Freeplay"
    h('div', { class: 'pills' }, h('div', { class: 'pill coin' }, h('img', { class: 'coin-ico', src: 'assets/bullion/coin-gold.webp', alt: '', draggable: 'false' }), h('span', { class: 'sr-only', text: 'Balance ' }), balEl), h('div', { class: 'pill', id: 'net' }, netEl)), // UI-V68-1 (cross-lane change for the features lane: the balance pill has a spoken name; one line)
    soundControl(),
    numbersButton(),
  ),
  view,
  h('footer', { class: 'footer' }, h('p', { text: 'For adults (18+).' }), h('p', {}, h('a', { href: '#/play-money', text: 'Play money' }))),
);

startTheme(); // light theme: marks each game's own dark parts (js/theme.js)
startCardSkin(); // every card game's cards wear Blackjack's faces and back (js/card-skin.js, art lane)
startSoundModes(); // the music follows the play: jackpot, big win, hot streak, high stakes ... (js/sound-modes.js, art lane)

const ctx = { store, games: GAMES, ensurePlayable, ensureNoBreak, roundSettled: realityCheck };
let current = null;
let leftGame = null; // the game the last route showed, so the lobby can put focus back on its tile (UI-V13-4)
function route(moveFocus = false) {
  const previousGame = leftGame;
  current?.unmount?.();
  view.replaceChildren();
  const id = location.hash.replace(/^#\//, '');
  const game = GAMES.find((g) => g.id === id);
  // every Boost route gets the gold trim (css/app.css "Boost trim"): the class goes on the view, which exists before the game's lazy module mounts
  view.classList.toggle('boost-route', !!game && (/boost$/.test(game.id) || /Boost/.test(game.name)));
  if (game) lobby.rememberGame(game.id);
  leftGame = game ? game.id : null;
  const page = !game && id === 'progress' ? progress : !game && id === 'arcade' ? arcadePage : !game && id === 'play-money' ? lobby.playMoney : null;
  // the tab names the screen: the game, or the page (the title was 'Freeplay' on every route)
  const pageName = !game && id === 'progress' ? 'Your numbers' : !game && id === 'arcade' ? 'Arcade' : !game && id === 'play-money' ? 'Play money' : '';
  document.title = game ? `${game.name} · Freeplay` : pageName ? `${pageName} · Freeplay` : 'Freeplay';
  current = (game ? game.mod : page || lobby).mount(view, ctx);
  store.setCurrentGame(game ? game.id : null);
  // a page goes by its own route id, so a song pack can give it a song (js/songs/lounge.js gives one to Arcade and Play money)
  setTrack(trackFor(game ? game.id : page ? id : '', TRACK_FOR[game ? game.id : page ? (page === arcadePage || page === lobby.playMoney ? 'lobby' : 'progress') : 'lobby']));
  window.scrollTo(0, 0);
  // a change of screen leaves no focused control: focus moves to the new screen's heading, or to the screen (section 110)
  // on the first load focus stays where it is, so the first Tab reaches the skip link (section UI-V4-3); a route change moves it
  if (moveFocus) {
    // back from a game: focus its tile in the lobby, so the next Tab goes on through the games (UI-V13-4)
    const back = !game && previousGame && view.querySelector(`a.tile[href="#/${previousGame}"], a.arcade-card[href="#/${previousGame}"]`);
    // an Arcade card can be far down a short screen: it is brought to the middle, clear of the edges, with its focus ring
    if (back) { back.focus({ preventScroll: true }); if (back.classList.contains('arcade-card')) back.scrollIntoView({ block: 'center' }); return; }
    const target = view.querySelector('h1') || view;
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
}
window.addEventListener('hashchange', () => route(true));
// the first control on the page: a keyboard player can skip the header and reach the first game tile (or the screen)
document.getElementById('skip-link')?.addEventListener('click', () => {
  if (!view.hasAttribute('tabindex')) view.tabIndex = -1;
  (document.querySelector('.tile') || view).focus();
});
store.subscribe(renderWallet);
renderWallet();
startAchievements();
startDiceFaces();
startCoinFit();
route();
startAmbient();

setInterval(() => {
  if (document.visibilityState !== 'visible') return;
  store.tickSecond();
  realityCheck();
}, 1000);

// If a break or limit is already active when the page loads, say so right away.
const initial = store.lockReason();
if (initial && initial.kind !== 'broke') showLock(initial);
