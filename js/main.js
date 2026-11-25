// App shell: wallet bar, routing, limits, break lock and the "your numbers" panel.
import * as store from './store.js';
import { h, s, fmt, fmtNum, fmtSigned, fmtDuration, modal, toast, countUp } from './ui.js';
import * as lobby from './lobby.js';
import { startAmbient } from './fx.js';
import * as slots from './games/slots.js';
import * as doublePick from './games/doublepick.js';
import * as doublePickBoost from './games/doublepick-boost.js';
import * as triplePick from './games/triplepick.js';
import * as triplePickBoost from './games/triplepick-boost.js';
import * as pickRank from './games/pickrank.js';
import * as pickRankBoost from './games/pickrank-boost.js';
import * as pickSuit from './games/picksuit.js';
import * as pickSuitBoost from './games/picksuit-boost.js';
import * as pickColor from './games/pickcolor.js';
import * as pickColorBoost from './games/pickcolor-boost.js';
import * as rps from './games/rps.js';
import * as rpsBoost from './games/rps-boost.js';
import * as plus3 from './games/plus3.js';
import * as plus3Boost from './games/plus3-boost.js';
import * as threeColor from './games/threecolor.js';
import * as threeColorBoost from './games/threecolor-boost.js';
import * as firstTail from './games/firsttail.js';
import * as firstTailBoost from './games/firsttail-boost.js';
import * as coinPattern from './games/coinpattern.js';
import * as coinPatternBoost from './games/coinpattern-boost.js';
import * as walk from './games/walk.js';
import * as walkBoost from './games/walk-boost.js';
import * as vaultrush from './games/vaultrush.js';
import * as gem3d from './games/gem3d.js';
import * as vault3d from './games/vault3d.js';
import * as audio from './audio.js';
import { setTrack, duck, trackFor } from './audio.js';
import * as blackjack from './games/blackjack.js';
import * as roulette from './games/roulette.js';
import * as rouletteBoost from './games/roulette-boost.js';
import * as dice from './games/dice.js';
import * as crash from './games/crash.js';
import * as crashBoost from './games/crash-boost.js';
import * as boostDice from './games/boost-dice.js';
import * as coinflip from './games/coinflip.js';
import * as wheel from './games/wheel.js';
import * as hilo from './games/hilo.js';
import * as hiloBoost from './games/hilo-boost.js';
import * as scratch from './games/scratch.js';
import * as scratchBoost from './games/scratch-boost.js';
import * as plinko from './games/plinko.js';
import * as plinkoBoost from './games/plinko-boost.js';
import * as mines from './games/mines.js';
import * as minesBoost from './games/mines-boost.js';
import * as keno from './games/keno.js';
import * as kenoBoost from './games/keno-boost.js';
import * as slotsBoost from './games/slots-boost.js';
import * as vaultBoost from './games/vault-boost.js';
import { mounts as sinMounts, SINS } from './games/sins.js';
import * as girls from './games/girls.js';
import * as gemHd from './games/gem-hd.js';
import * as dragonTiger from './games/dragontiger.js';
import * as dragonTigerBoost from './games/dragontiger-boost.js';
import * as chuckaluck from './games/chuckaluck.js';
import * as chuckaluckBoost from './games/chuckaluck-boost.js';
import * as horses from './games/horses.js';
import * as horsesBoost from './games/horses-boost.js';
import * as baccarat from './games/baccarat.js';
import * as baccaratBoost from './games/baccarat-boost.js';
import * as gemstack from './games/gemstack.js';
import * as coinpusher from './games/coinpusher.js';
import * as craps from './games/craps.js';
import * as crapsBoost from './games/craps-boost.js';
import * as gembreaker from './games/gembreaker.js';
import * as threecard from './games/threecard.js';
import * as threecardBoost from './games/threecard-boost.js';
import * as pachinko from './games/pachinko.js';
import * as sicbo from './games/sicbo.js';
import * as sicboBoost from './games/sicbo-boost.js';
import * as repeatRoll from './games/repeatroll.js';
import * as repeatRollBoost from './games/repeatroll-boost.js';
import * as topDie from './games/topdie.js';
import * as topDieBoost from './games/topdie-boost.js';
import * as blackjackBoost from './games/blackjack-boost.js';
import * as diceClimb from './games/diceclimb.js';
import * as diceClimbBoost from './games/diceclimb-boost.js';
import * as sumToTen from './games/sumtoten.js';
import * as sumToTenBoost from './games/sumtoten-boost.js';
import * as diceRace from './games/dicerace.js';
import * as diceRaceBoost from './games/dicerace-boost.js';
import * as newHigh from './games/newhigh.js';
import * as newHighBoost from './games/newhigh-boost.js';
import * as rollFlip from './games/rollflip.js';
import * as rollFlipBoost from './games/rollflip-boost.js';
import * as twoBag from './games/twobag.js';
import * as twoBagBoost from './games/twobag-boost.js';
import * as sixAgain from './games/sixagain.js';
import * as sixAgainBoost from './games/sixagain-boost.js';
import * as letItRide from './games/letitride.js';
import * as letItRideBoost from './games/letitride-boost.js';
import * as edgeWalk from './games/edgewalk.js';
import * as edgeWalkBoost from './games/edgewalk-boost.js';
import * as fivecard from './games/fivecard.js';
import * as fivecardBoost from './games/fivecard-boost.js';
import * as pickbox from './games/pickbox.js';
import * as triple from './games/triple.js';
import * as pickboxBoost from './games/pickbox-boost.js';
import * as twodice from './games/twodice.js';
import * as lucky5 from './games/lucky5.js';
import * as tripleBoost from './games/triple-boost.js';
import * as nudge from './games/nudge.js';
import * as nudgeBoost from './games/nudge-boost.js';
import * as reddog from './games/reddog.js';
import * as reddogBoost from './games/reddog-boost.js';
import * as smallDoubles from './games/smalldoubles.js';
import * as smallDoublesBoost from './games/smalldoubles-boost.js';
import * as noSix from './games/nosix.js';
import * as noSixBoost from './games/nosix-boost.js';
import * as diceThirteen from './games/dicethirteen.js';
import * as diceThirteenBoost from './games/dicethirteen-boost.js';
import * as bothBlack from './games/bothblack.js';
import * as bothBlackBoost from './games/bothblack-boost.js';
import * as pickCoin from './games/pickcoin.js';
import * as pickCoinBoost from './games/pickcoin-boost.js';
import * as pickCard from './games/pickcard.js';
import * as pickCardBoost from './games/pickcard-boost.js';
import * as facePick from './games/facepick.js';
import * as twoFaces from './games/twofaces.js';
import * as twoFacesBoost from './games/twofaces-boost.js';
import * as threeFaces from './games/threefaces.js';
import * as threeFacesBoost from './games/threefaces-boost.js';
import * as fourFaces from './games/fourfaces.js';
import * as fourFacesBoost from './games/fourfaces-boost.js';
import * as facePickBoost from './games/facepick-boost.js';
import * as fiveFaces from './games/fivefaces.js';
import * as fiveFacesBoost from './games/fivefaces-boost.js';
import * as headsHigh from './games/headshigh.js';
import * as headsHighBoost from './games/headshigh-boost.js';
import * as headsRed from './games/headsred.js';
import * as headsRedBoost from './games/headsred-boost.js';
import * as tailsEven from './games/tailseven.js';
import * as tailsEvenBoost from './games/tailseven-boost.js';
import * as aceOrKing from './games/aceorking.js';
import * as aceOrKingBoost from './games/aceorking-boost.js';
import * as bothLow from './games/bothlow.js';
import * as bothLowBoost from './games/bothlow-boost.js';
import * as bothHigh from './games/bothhigh.js';
import * as bothHighBoost from './games/bothhigh-boost.js';
import * as sevenOrEleven from './games/sevenoreleven.js';
import * as sevenOrElevenBoost from './games/sevenoreleven-boost.js';
import * as sameHalf from './games/samehalf.js';
import * as sameHalfBoost from './games/samehalf-boost.js';
import * as coinMatch3 from './games/coinmatch3.js';
import * as exactlyTwo from './games/exactlytwo.js';
import * as lowThree from './games/lowthree.js';
import * as diceRun from './games/dicerun.js';
import * as cardRun from './games/cardrun.js';
import * as diceRunBoost from './games/dicerun-boost.js';
import * as cardRunBoost from './games/cardrun-boost.js';
import * as aceFirst from './games/acefirst.js';
import * as aceFirstBoost from './games/acefirst-boost.js';
import * as starPair from './games/starpair.js';
import * as starPairBoost from './games/starpair-boost.js';
import * as lowThreeBoost from './games/lowthree-boost.js';
import * as vaultKey from './games/vaultkey.js';
import * as vaultKeyBoost from './games/vaultkey-boost.js';
import * as cherryScatter from './games/cherryscatter.js';
import * as cherryScatterBoost from './games/cherryscatter-boost.js';
import * as fourDice from './games/fourdice.js';
import * as fourDiceBoost from './games/fourdice-boost.js';
import * as longestRunGame from './games/longestrun.js';
import * as longestRunBoost from './games/longestrun-boost.js';
import * as sixSymbols from './games/symbols.js';
import * as sixSymbolsBoost from './games/symbols-boost.js';
import * as twodiceBoost from './games/twodice-boost.js';
import * as ladder from './games/ladder.js';
import * as ladderBoost from './games/ladder-boost.js';
import * as overunder from './games/overunder.js';
import * as overunderBoost from './games/overunder-boost.js';
import * as lucky5Boost from './games/lucky5-boost.js';
import * as sameColour from './games/samecolor.js';
import * as sameColourBoost from './games/samecolor-boost.js';
import * as sixCount from './games/sixcount.js';
import * as sixCountBoost from './games/sixcount-boost.js';
import * as coinStreak from './games/coinstreak.js';
import * as coinStreakBoost from './games/coinstreak-boost.js';
import * as diceDuel from './games/diceduel.js';
import * as diceDuelBoost from './games/diceduel-boost.js';
import * as pickThree from './games/pickthree.js';
import * as pickThreeBoost from './games/pickthree-boost.js';
import * as doubles from './games/doubles.js';
import * as doublesBoost from './games/doubles-boost.js';
import * as aceHunt from './games/acehunt.js';
import * as aceHuntBoost from './games/acehunt-boost.js';
import * as suitHunt from './games/suithunt.js';
import * as suitHuntBoost from './games/suithunt-boost.js';
import * as wildTriple from './games/wildtriple.js';
import * as wildTripleBoost from './games/wildtriple-boost.js';
import * as bellBonus from './games/bellbonus.js';
import * as bellBonusBoost from './games/bellbonus-boost.js';
import * as starDouble from './games/stardouble.js';
import * as starDoubleBoost from './games/stardouble-boost.js';
import * as rising from './games/rising.js';
import * as risingBoost from './games/rising-boost.js';
import * as twin from './games/twin.js';
import * as twinBoost from './games/twin-boost.js';
import * as twoReel from './games/tworeel.js';
import * as twoReelBoost from './games/tworeel-boost.js';
import * as neighbor from './games/neighbour.js';
import * as neighbourBoost from './games/neighbour-boost.js';
import * as allDifferent from './games/alldiff.js';
import * as allDifferentBoost from './games/alldiff-boost.js';
import * as redFive from './games/redfive.js';
import * as faceCards from './games/faces.js';
import * as faceCardsBoost from './games/faces-boost.js';
import * as redFiveBoost from './games/redfive-boost.js';
import * as aces5 from './games/aces5.js';
import * as aces5Boost from './games/aces5-boost.js';
import * as thirteen from './games/thirteen.js';
import * as thirteenBoost from './games/thirteen-boost.js';
import * as highTotal from './games/hightotal.js';
import * as highTotalBoost from './games/hightotal-boost.js';
import * as oddThree from './games/oddthree.js';
import * as oddThreeBoost from './games/oddthree-boost.js';
import * as sameSuit from './games/samesuit.js';
import * as sameSuitBoost from './games/samesuit-boost.js';
import * as over14 from './games/over14.js';
import * as over14Boost from './games/over14-boost.js';
import * as lowDice from './games/lowdice.js';
import * as lowDiceBoost from './games/lowdice-boost.js';
import * as topCard from './games/topcard.js';
import * as topCardBoost from './games/topcard-boost.js';
import * as pairParity from './games/pairparity.js';
import * as pairParityBoost from './games/pairparity-boost.js';
import * as oddTotal from './games/oddtotal.js';
import * as oddTotalBoost from './games/oddtotal-boost.js';
import * as luckySeven from './games/luckyseven.js';
import * as luckySevenBoost from './games/luckyseven-boost.js';
import * as twinOrSuit from './games/twinorsuit.js';
import * as twinOrSuitBoost from './games/twinorsuit-boost.js';
import * as tripleHeads from './games/tripleheads.js';
import * as tripleHeadsBoost from './games/tripleheads-boost.js';
import * as majorityCoins from './games/majoritycoins.js';
import * as majorityCoinsBoost from './games/majoritycoins-boost.js';
import * as doubleHeads from './games/doubleheads.js';
import * as doubleHeadsBoost from './games/doubleheads-boost.js';
import * as bigDie from './games/bigdie.js';
import * as bigDieBoost from './games/bigdie-boost.js';
import * as oddDie from './games/odddie.js';
import * as oddDieBoost from './games/odddie-boost.js';
import * as bothBig from './games/bothbig.js';
import * as bothBigBoost from './games/bothbig-boost.js';
import * as eitherBig from './games/eitherbig.js';
import * as eitherBigBoost from './games/eitherbig-boost.js';
import * as justOneBig from './games/justonebig.js';
import * as justOneBigBoost from './games/justonebig-boost.js';
import * as mixedCoins from './games/mixedcoins.js';
import * as mixedCoinsBoost from './games/mixedcoins-boost.js';
import * as loneOne from './games/loneone.js';
import * as anyPair from './games/anypair.js';
import * as anyPairBoost from './games/anypair-boost.js';
import * as loneOneBoost from './games/loneone-boost.js';
import * as allSame from './games/allsame.js';
import * as allSameBoost from './games/allsame-boost.js';
import * as doubleAce from './games/doubleace.js';
import * as doubleAceBoost from './games/doubleace-boost.js';
import * as quadHeads from './games/quadheads.js';
import * as quadHeadsBoost from './games/quadheads-boost.js';
import * as exactlyTwoBoost from './games/exactlytwo-boost.js';
import * as coinMatchThreeBoost from './games/coinmatch3-boost.js';
import * as flushThree from './games/flushthree.js';
import * as flushThreeBoost from './games/flushthree-boost.js';
import * as gemswap from './games/gemswap.js';
import * as penalty from './games/penalty.js';
import * as lottery from './games/lottery.js';
import * as marbles from './games/marbles.js';
import * as bingo from './games/bingo.js';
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

const GAMES = [
  { id: 'slots', name: 'Gem Rush', cat: 'slots', blurb: '5 reels · 10 lines · wild & scatter', mod: slots, art: lobby.artSlots },
  { id: 'gem3d', name: 'Gem Rush 3D', cat: 'slots', blurb: 'Real 3D drum reels \u00b7 10 lines \u00b7 wild & scatter', mod: gem3d, art: lobby.artGem3d },
  { id: 'vaultrush', name: 'Vault Rush', cat: 'slots', blurb: 'Hold & Win respins · 4 jackpots', mod: vault3d, art: lobby.artVault },
  { id: 'blackjack', name: 'Blackjack', cat: 'table', blurb: '6 decks · pays 3:2 · double down', mod: blackjack, art: lobby.artBlackjack },
  { id: 'blackjackboost', name: 'Blackjack Boost', cat: 'bonus', blurb: 'Player-favored · 6 decks · naturals pay 2.2:1 · 102% return', mod: blackjackBoost, art: lobby.artBlackjack },
  { id: 'diceclimb', name: 'Dice Climb', cat: 'table', blurb: 'Pick safe rolls · a 1 or 2 busts · 96% return', mod: diceClimb, art: lobby.artOneDie },
  { id: 'diceclimbboost', name: 'Dice Climb Boost', cat: 'bonus', blurb: 'Player-favored · pick safe rolls · 102% return', mod: diceClimbBoost, art: lobby.artOneDie },
  { id: 'sumtoten', name: 'Sum to Ten', cat: 'table', blurb: 'Roll until 10 · predict the rolls · 96% return', mod: sumToTen, art: lobby.artOneDie },
  { id: 'sumtotenboost', name: 'Sum to Ten Boost', cat: 'bonus', blurb: 'Player-favored · roll until 10 · 102% return', mod: sumToTenBoost, art: lobby.artOneDie },
  { id: 'dicerace', name: 'Dice Race', cat: 'table', blurb: 'You vs the house · first to 10 · 96% return', mod: diceRace, art: lobby.artDice },
  { id: 'diceraceboost', name: 'Dice Race Boost', cat: 'bonus', blurb: 'Player-favored · you vs the house · first to 10 · 102% return', mod: diceRaceBoost, art: lobby.artDice },
  { id: 'newhigh', name: 'New High', cat: 'table', blurb: 'Three dice, then a fourth · beat the high · 96% return', mod: newHigh, art: lobby.artThreeDice },
  { id: 'newhighboost', name: 'New High Boost', cat: 'bonus', blurb: 'Player-favored · three dice, then a fourth · 102% return', mod: newHighBoost, art: lobby.artThreeDice },
  { id: 'rollflip', name: 'Roll and Flip', cat: 'table', blurb: 'A die sets the coin count · all heads or a tail · 96% return', mod: rollFlip, art: lobby.artDieCoin },
  { id: 'rollflipboost', name: 'Roll and Flip Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a die sets the coin count · 102% return', mod: rollFlipBoost, art: lobby.artDieCoin },
  { id: 'twobag', name: 'Two From the Bag', cat: 'table', blurb: 'Six balls, two red · none, one or both red · 96% return', mod: twoBag, art: lobby.artBalls },
  { id: 'twobagboost', name: 'Two From the Bag Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · six balls, two red · 102% return', mod: twoBagBoost, art: lobby.artBalls },
  { id: 'sixagain', name: 'Six Again', cat: 'table', blurb: 'A six rolls again · reach 10 or stay under · 96% return', mod: sixAgain, art: lobby.artSixDie },
  { id: 'sixagainboost', name: 'Six Again Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · a six rolls again · reach 10 · 102% return', mod: sixAgainBoost, art: lobby.artSixDie },
  { id: 'letitride', name: 'Let It Ride', cat: 'table', blurb: 'Three bets · ride or withdraw · 97% return', mod: letItRide, art: lobby.artFiveCard },
  { id: 'letitrideboost', name: 'Let It Ride Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three bets · pair of tens 1.5 to 1 · 102% return', mod: letItRideBoost, art: lobby.artFiveCard },
  { id: 'edgewalk', name: 'Edge Walk', cat: 'table', blurb: 'Walk from 0 · reach +2 or -4 first · 96% return', mod: edgeWalk, art: lobby.artCoinFlip },
  { id: 'edgewalkboost', name: 'Edge Walk Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · walk from 0 · reach an edge first · 102% return', mod: edgeWalkBoost, art: lobby.artCoinFlip },
  { id: 'roulette', name: 'European Roulette', cat: 'table', blurb: 'Single zero · all the classic bets', mod: roulette, art: lobby.artRoulette },
  { id: 'rouletteboost', name: 'European Roulette Boost', cat: 'bonus', blurb: 'Player-favored · single zero · 102% return', mod: rouletteBoost, art: lobby.artRoulette },
  { id: 'dice', name: 'Dice Roll', cat: 'table', blurb: 'Pick your odds · 1 to 100 · 96% return', mod: dice, art: lobby.artDice },
  { id: 'crash', name: 'Crash', cat: 'table', blurb: 'Cash out before it crashes · auto cash out', mod: crash, art: lobby.artCrash },
  { id: 'crashboost', name: 'Crash Boost', cat: 'bonus', blurb: 'Player-favored · cash out before it crashes · 102% return', mod: crashBoost, art: lobby.artCrash },
  { id: 'slotsboost', name: 'Gem Rush Boost', cat: 'bonus', blurb: 'Player-favored slots · 102% return · high volatility', mod: slotsBoost, art: lobby.artSlots },
  { id: 'vaultboost', name: 'Vault Rush Boost', cat: 'bonus', blurb: 'Player-favored Hold & Win · about 102% return', mod: vaultBoost, art: lobby.artVault },
  ...SINS.map((sin) => ({ id: sin.id, name: `${sin.name}`, cat: 'slots', blurb: `Seven Sins · ${sin.name.toLowerCase()} machine · 99% return`, mod: sinMounts[sin.id], art: lobby.artSin(sin.id) })),
  { id: 'girls', name: 'Pretty Girls', cat: 'slots', blurb: 'Heroines and a queen · 10 lines · 99% return', mod: girls, art: lobby.artGirls },
  { id: 'gemhd', name: 'Gem Rush 3D HD', cat: 'slots', blurb: '3D drum reels with rendered gems · 99% return', mod: gemHd, art: lobby.artGem3d },
  { id: 'boostdice', name: 'Boost Dice', cat: 'bonus', blurb: 'Player-favored · 102% return', mod: boostDice, art: lobby.artBoostDice },
  { id: 'coinflip', name: 'Coin Flip', cat: 'bonus', blurb: 'Player-favored · right call pays 2.04×', mod: coinflip, art: lobby.artCoinFlip },
  { id: 'hilo', name: 'High-Low', cat: 'table', blurb: 'Higher or lower · ties push · 96% return', mod: hilo, art: lobby.artHilo },
  { id: 'hiloboost', name: 'High-Low Boost', cat: 'bonus', blurb: 'Player-favored · higher or lower · ties push · 102% return', mod: hiloBoost, art: lobby.artHilo },
  { id: 'scratch', name: 'Scratch Card', cat: 'table', blurb: 'Scratch three of a kind · 96% return', mod: scratch, art: lobby.artScratch },
  { id: 'scratchboost', name: 'Scratch Card Boost', cat: 'bonus', blurb: 'Player-favored · scratch three of a kind · 102% return', mod: scratchBoost, art: lobby.artScratch },
  { id: 'plinko', name: 'Plinko', cat: 'table', blurb: 'Drop a ball · nine bins · 96% return', mod: plinko, art: lobby.artPlinko },
  { id: 'plinkoboost', name: 'Plinko Boost', cat: 'bonus', blurb: 'Player-favored · drop a ball · nine bins · 102% return', mod: plinkoBoost, art: lobby.artPlinko },
  { id: 'mines', name: 'Mines', cat: 'table', blurb: 'Reveal safe cells · cash out any time · 96% return', mod: mines, art: lobby.artMines },
  { id: 'minesboost', name: 'Mines Boost', cat: 'bonus', blurb: 'Player-favored · reveal safe cells · cash out any time · 102% return', mod: minesBoost, art: lobby.artMines },
  { id: 'keno', name: 'Keno', cat: 'table', blurb: 'Pick 10 of 80 · 96% return', mod: keno, art: lobby.artKeno },
  { id: 'kenoboost', name: 'Keno Boost', cat: 'bonus', blurb: 'Player-favored · pick 10 of 80 · 102% return', mod: kenoBoost, art: lobby.artKeno },
  { id: 'dragontiger', name: 'Dragon Tiger', cat: 'table', blurb: 'Higher card wins · ties return half · 96% return', mod: dragonTiger, art: lobby.artDragonTiger },
  { id: 'dragontigerboost', name: 'Dragon Tiger Boost', cat: 'bonus', blurb: 'Player-favored · higher card wins 1.13× · 102% return', mod: dragonTigerBoost, art: lobby.artDragonTiger },
  { id: 'chuckaluck', name: 'Chuck-a-luck', cat: 'table', blurb: 'Three dice · pick your number · 96% return', mod: chuckaluck, art: lobby.artChuck },
  { id: 'chuckaluckboost', name: 'Chuck-a-luck Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three dice · two matches 2.88 to 1 · 102% return', mod: chuckaluckBoost, art: lobby.artChuck },
  { id: 'horses', name: 'Horse Race', cat: 'table', blurb: 'Six horses · one in six · 96% return', mod: horses, art: lobby.artHorses },
  { id: 'horsesboost', name: 'Horse Race Boost', cat: 'bonus', blurb: 'Player-favored · six horses · one in six · 102% return', mod: horsesBoost, art: lobby.artHorses },
  { id: 'baccarat', name: 'Baccarat', cat: 'table', blurb: 'Player, Banker or Tie · 98.9% best bet', mod: baccarat, art: lobby.artBaccarat },
  { id: 'baccaratboost', name: 'Baccarat Boost', cat: 'bonus', blurb: 'Player-favored · Player, Banker or Tie · 102% return', mod: baccaratBoost, art: lobby.artBaccarat },
  { id: 'threecard', name: 'Three Card Poker', cat: 'table', blurb: 'Ante, then play or fold · ante bonus · 98% return', mod: threecard, art: lobby.artThreeCard },
  { id: 'threecardboost', name: 'Three Card Poker Boost', cat: 'bonus', blurb: 'Player-favored · ante, then play or fold · 102% return', mod: threecardBoost, art: lobby.artThreeCard },
  { id: 'sicbo', name: 'Sic Bo', cat: 'table', blurb: 'Three dice · small, big or a single number · 97% return', mod: sicbo, art: lobby.artSicBo },
  { id: 'sicboboost', name: 'Sic Bo Boost', cat: 'bonus', blurb: 'Player-favored · three dice · 102% return', mod: sicboBoost, art: lobby.artSicBo },
  { id: 'repeatroll', name: 'Repeat Roll', cat: 'table', blurb: 'Roll until a face repeats · pick the count · 96% return', mod: repeatRoll, art: lobby.artDice },
  { id: 'repeatrollboost', name: 'Repeat Roll Boost', cat: 'bonus', blurb: 'Player-favored · roll until a face repeats · 102% return', mod: repeatRollBoost, art: lobby.artDice },
  { id: 'topdie', name: 'Top Die', cat: 'table', blurb: 'Three dice · predict the highest · 96% return', mod: topDie, art: lobby.artThreeDice },
  { id: 'topdieboost', name: 'Top Die Boost', cat: 'bonus', blurb: 'Player-favored · three dice · predict the highest · 102% return', mod: topDieBoost, art: lobby.artThreeDice },
  { id: 'craps', name: 'Craps', cat: 'table', blurb: 'Pass line · come-out and point · 98.6% return', mod: craps, art: lobby.artCraps },
  { id: 'crapsboost', name: 'Craps Boost', cat: 'bonus', blurb: 'Player-favored · pass line · 102% return', mod: crapsBoost, art: lobby.artCraps },
  { id: 'gemstack', name: 'Gem Stack', cat: 'arcade', blurb: 'Free play · no tokens · stack the gems', mod: gemstack, art: lobby.artGemStack },
  { id: 'gembreaker', name: 'Gem Breaker', cat: 'arcade', blurb: 'Free play · breakout · break the gems', mod: gembreaker, art: lobby.artGemBreaker },
  { id: 'bingo', name: 'Bingo', cat: 'arcade', blurb: 'Free play · call the balls · complete a line', mod: bingo, art: lobby.artBingo },
  { id: 'marbles', name: 'Marble Race', cat: 'arcade', blurb: 'Free play · back a marble · the ramps decide', mod: marbles, art: lobby.artMarbles },
  { id: 'lottery', name: 'Lucky Numbers', cat: 'arcade', blurb: 'Free play · six of forty-nine · the exact odds', mod: lottery, art: lobby.artLottery },
  { id: 'penalty', name: 'Penalty Shootout', cat: 'arcade', blurb: 'Free play · beat the keeper · build a streak', mod: penalty, art: lobby.artPenalty },
  { id: 'gemswap', name: 'Gem Swap', cat: 'arcade', blurb: 'Free play · match three · cascades', mod: gemswap, art: lobby.artGemSwap },
  { id: 'pachinko', name: 'Pachinko', cat: 'arcade', blurb: 'Free play · drop the balls · watch the bins fill', mod: pachinko, art: lobby.artPachinko },
  { id: 'coinpusher', name: 'Coin Pusher', cat: 'arcade', blurb: 'Free play · no tokens · push the coins off', mod: coinpusher, art: lobby.artCoinPusher },
  { id: 'fivecard', name: 'Five Card Deal', cat: 'table', blurb: 'Five cards · best hand pays · 96.18% return', mod: fivecard, art: lobby.artFive5 },
  { id: 'fivecardboost', name: 'Five Card Deal Boost', cat: 'bonus', blurb: 'Player-favored · five cards · best hand pays · 102% return', mod: fivecardBoost, art: lobby.artFive5 },
  { id: 'triple', name: 'Triple Seven', cat: 'slots', blurb: 'Three reels · one line · 96.11% return', mod: triple, art: lobby.artTriple },
  { id: 'pickbox', name: 'Pick a Box', cat: 'table', blurb: 'Instant win · six boxes · 96% return', mod: pickbox, art: lobby.artPickBox },
  { id: 'pickboxboost', name: 'Pick a Box Boost', cat: 'bonus', blurb: 'Player-favored · six boxes · 102% return', mod: pickboxBoost, art: lobby.artPickBox },
  { id: 'twodice', name: 'Two Dice Total', cat: 'table', blurb: 'Pick the total of two dice · about 96% return', mod: twodice, art: lobby.artTwoDice },
  { id: 'lucky5', name: 'Lucky Five', cat: 'slots', blurb: 'Five reels · three lines · 96.19% return', mod: lucky5, art: lobby.artLucky5 },
  { id: 'tripleboost', name: 'Triple Seven Boost', cat: 'bonus', blurb: 'Player-favored · three reels · 102% return', mod: tripleBoost, art: lobby.artTriple },
  { id: 'nudge', name: 'Nudge Reels', cat: 'slots', blurb: 'Three reels · one line · nudge a near miss · 96% return', mod: nudge, art: lobby.artTriple },
  { id: 'nudgeboost', name: 'Nudge Reels Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · nudge a near miss · 102% return', mod: nudgeBoost, art: lobby.artTriple },
  { id: 'reddog', name: 'Red Dog', cat: 'table', blurb: 'Two cards, then a spread · 96% return', mod: reddog, art: lobby.artRedDog },
  { id: 'reddogboost', name: 'Red Dog Boost', cat: 'bonus', blurb: 'Player-favored · two-card spread · 102% return', mod: reddogBoost, art: lobby.artRedDog },
  { id: 'sixsymbols', name: 'Six Symbols', cat: 'table', blurb: 'Three dice · six symbols · 96.13% return', mod: sixSymbols, art: lobby.artSixSymbols },
  { id: 'sixsymbolsboost', name: 'Six Symbols Boost', cat: 'bonus', blurb: 'Player-favored · three dice · 102% return', mod: sixSymbolsBoost, art: lobby.artSixSymbols },
  { id: 'twodiceboost', name: 'Two Dice Total Boost', cat: 'bonus', blurb: 'Player-favored · two dice · about 102% return', mod: twodiceBoost, art: lobby.artTwoDice },
  { id: 'ladder', name: 'Ladder', cat: 'table', blurb: 'Climb five rungs · cash out any time · 96% return', mod: ladder, art: lobby.artLadder },
  { id: 'ladderboost', name: 'Ladder Boost', cat: 'bonus', blurb: 'Player-favored · climb five rungs · 102% return', mod: ladderBoost, art: lobby.artLadder },
  { id: 'overunder', name: 'Over or Under Seven', cat: 'table', blurb: 'Two dice · over or under · a seven loses both · 95.83% return', mod: overunder, art: lobby.artOverUnder },
  { id: 'overunderboost', name: 'Over or Under Seven Boost', cat: 'bonus', blurb: 'Player-favored · two dice · 102% return', mod: overunderBoost, art: lobby.artOverUnder },
  { id: 'lucky5boost', name: 'Lucky Five Boost', cat: 'bonus', blurb: 'Player-favored · five reels · three lines · 102% return', mod: lucky5Boost, art: lobby.artLucky5 },
  { id: 'samecolor', name: 'Same Color Pair', cat: 'table', blurb: 'Two cards · both red or both black · 96.08% return', mod: sameColour, art: lobby.artSameColour },
  { id: 'samecolorboost', name: 'Same Color Pair Boost', cat: 'bonus', blurb: 'Player-favored · two cards · both red or both black pays 1.08× · 102% return', mod: sameColourBoost, art: lobby.artSameColour },
  { id: 'sixcount', name: 'Six Count', cat: 'table', blurb: 'Four dice · count the sixes · 95.99% return', mod: sixCount, art: lobby.artFourDice },
  { id: 'sixcountboost', name: 'Six Count Boost', cat: 'bonus', blurb: 'Player-favored · four dice · count the sixes · 102% return', mod: sixCountBoost, art: lobby.artFourDice },
  { id: 'coinstreak', name: 'Coin Streak', cat: 'table', blurb: 'Five coin flips · cash out any time · 96% return', mod: coinStreak, art: lobby.artCoinStreak },
  { id: 'coinstreakboost', name: 'Coin Streak Boost', cat: 'bonus', blurb: 'Player-favored · five coin flips · cash out any time · 102% return', mod: coinStreakBoost, art: lobby.artCoinStreak },
  { id: 'diceduel', name: 'Dice Duel', cat: 'table', blurb: 'You vs the house · two dice each · push on a tie · 96% return', mod: diceDuel, art: lobby.artDiceDuel },
  { id: 'diceduelboost', name: 'Dice Duel Boost', cat: 'bonus', blurb: 'Player-favored · you vs the house · two dice each · higher total pays 1.05× · 102% return', mod: diceDuelBoost, art: lobby.artDiceDuel },
  { id: 'pickthree', name: 'Pick Three of Ten', cat: 'table', blurb: 'Pick three of ten · two or three matches pay · 96% return', mod: pickThree, art: lobby.artPickThree },
  { id: 'pickthreeboost', name: 'Pick Three of Ten Boost', cat: 'bonus', blurb: 'Pick three of ten · two match pays 4.25× · 102% return', mod: pickThreeBoost, art: lobby.artPickThree },
  { id: 'doubles', name: 'Lucky Doubles', cat: 'table', blurb: 'Two dice · matching faces win 4.76× · 96% return', mod: doubles, art: lobby.artDoubles },
  { id: 'acehunt', name: 'Ace Hunt', cat: 'table', blurb: 'One card · find an ace · 11.5× · 96% return', mod: aceHunt, art: lobby.artAceHunt },
  { id: 'suithunt', name: 'Suit Hunt', cat: 'table', blurb: 'Pick a suit · one card · 2.84× · 96% return', mod: suitHunt, art: lobby.artSuitHunt },
  { id: 'wildtriple', name: 'Crown Wild Triple', cat: 'slots', blurb: 'Three reels · one line · crowns are wild · 95.90% return', mod: wildTriple, art: lobby.artWildTriple },
  { id: 'wildtripleboost', name: 'Crown Wild Triple Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · wild crowns · three cherries 17.94 to 1 · 102% return', mod: wildTripleBoost, art: lobby.artWildTriple },
  { id: 'bellbonus', name: 'Bell Bonus', cat: 'slots', blurb: 'Three reels · three bells give a free spin · 96.03% return', mod: bellBonus, art: lobby.artBellBonus },
  { id: 'bellbonusboost', name: 'Bell Bonus Boost', cat: 'bonus', badge: 'BOOSTED', blurb: 'Player-favored · three reels · free spin on three bells · 102% return', mod: bellBonusBoost, art: lobby.artBellBonus },
  { id: 'stardouble', name: 'Star Double', cat: 'slots', blurb: 'Three reels · stars are wild and double a win · 96.18% return', mod: starDouble, art: lobby.artStarDouble },
  { id: 'stardoubleboost', name: 'Star Double Boost', cat: 'bonus', blurb: 'Three reels · stars are wild and double a win · 102% return', mod: starDoubleBoost, art: lobby.artStarDouble },
  { id: 'rising', name: 'Rising Three', cat: 'table', blurb: 'Three cards · each higher than the last · 95.94% return', mod: rising, art: lobby.artRising },
  { id: 'risingboost', name: 'Rising Three Boost', cat: 'bonus', blurb: 'Player-favored · three cards · each higher than the last pays 6.39× · 102% return', mod: risingBoost, art: lobby.artRising },
  { id: 'twin', name: 'Twin Cards', cat: 'table', blurb: 'Two cards · matching rank pays 15.32× · 96% return', mod: twin, art: lobby.artTwin },
  { id: 'twinboost', name: 'Twin Cards Boost', cat: 'bonus', blurb: 'Player-favored · two cards · same rank pays 16.34× · 102% return', mod: twinBoost, art: lobby.artTwin },
  { id: 'tworeel', name: 'Twin Reels', cat: 'slots', blurb: 'Two reels · one line · matching pair wins · 96% return', mod: twoReel, art: lobby.artTwoReel },
  { id: 'tworeelboost', name: 'Twin Reels Boost', cat: 'bonus', blurb: 'Player-favored · two reels · 102% return', mod: twoReelBoost, art: lobby.artTwoReel },
  { id: 'neighbour', name: 'Neighbor Dice', cat: 'table', blurb: 'Two dice · faces one apart win 2.46× · 96% return', mod: neighbor, art: lobby.artNeighbour },
  { id: 'neighbourboost', name: 'Neighbor Dice Boost', cat: 'bonus', blurb: 'Player-favored · two dice · faces one apart · 102% return', mod: neighbourBoost, art: lobby.artNeighbour },
  { id: 'alldiff', name: 'All Different', cat: 'table', blurb: 'Three dice · three different faces win 0.73× · 96% return', mod: allDifferent, art: lobby.artThreeDice },
  { id: 'alldiffboost', name: 'All Different Boost', cat: 'bonus', blurb: 'Player-favored · three dice · three different faces pay 0.84× · 102% return', mod: allDifferentBoost, art: lobby.artThreeDice },
  { id: 'redfive', name: 'Red Five', cat: 'table', blurb: 'Five cards · four or five reds pay · 96% return', mod: redFive, art: lobby.artRedFive },
  { id: 'faces', name: 'Face Cards', cat: 'table', blurb: 'Three cards · two or three faces pay · 96% return', mod: faceCards, art: lobby.artFaces },
  { id: 'facesboost', name: 'Face Cards Boost', cat: 'bonus', blurb: 'Player-favored · three cards · two or three faces pay · 102% return', mod: faceCardsBoost, art: lobby.artFaces },
  { id: 'redfiveboost', name: 'Red Five Boost', cat: 'bonus', blurb: 'Player-favored · five cards · about 102% return', mod: redFiveBoost, art: lobby.artRedFive },
  { id: 'aces5', name: 'Five Card Aces', cat: 'table', blurb: 'Five cards · two or more aces pay · 96% return', mod: aces5, art: lobby.artAces5 },
  { id: 'aces5boost', name: 'Five Card Aces Boost', cat: 'bonus', blurb: 'Player-favored · five cards · two, three or four aces pay · 102% return', mod: aces5Boost, art: lobby.artAces5 },
  { id: 'thirteen', name: 'Thirteen', cat: 'table', blurb: 'Two cards · values add to 13 · 12.26× · 96% return', mod: thirteen, art: lobby.artThirteen },
  { id: 'thirteenboost', name: 'Thirteen Boost', cat: 'bonus', blurb: 'Player-favored · two cards · values add to 13 · 13.09× · 102% return', mod: thirteenBoost, art: lobby.artThirteen },
  { id: 'hightotal', name: 'High Total', cat: 'table', blurb: 'Three dice · a total of 15 or more pays 9.37× · 96% return', mod: highTotal, art: lobby.artHighTotal },
  { id: 'oddthree', name: 'Odd Three', cat: 'table', blurb: 'Three cards · odd total pays 0.93× · 96% return', mod: oddThree, art: lobby.artOddThree },
  { id: 'oddthreeboost', name: 'Odd Three Boost', cat: 'bonus', blurb: 'Player-favored · three cards · an odd total pays 1.05× · 102% return', mod: oddThreeBoost, art: lobby.artOddThree },
  { id: 'samesuit', name: 'Same Suit', cat: 'table', blurb: 'Two cards · matching suit pays 3.08× · 96% return', mod: sameSuit, art: lobby.artSameSuit },
  { id: 'samesuitboost', name: 'Same Suit Boost', cat: 'bonus', blurb: 'Player-favored · two cards · matching suit pays 3.34× · 102% return', mod: sameSuitBoost, art: lobby.artSameSuit },
  { id: 'over14', name: 'Over Fourteen', cat: 'table', blurb: 'Two cards · values total 15 or more pays 1.08× · 96% return', mod: over14, art: lobby.artOver14 },
  { id: 'over14boost', name: 'Over Fourteen Boost', cat: 'bonus', blurb: 'Player-favored · two cards · values total 15 or more pays 1.21× · 102% return', mod: over14Boost, art: lobby.artOver14 },
  { id: 'lowdice', name: 'Low Dice', cat: 'table', blurb: 'Two dice · a total of 4 or less pays 4.76× · 96% return', mod: lowDice, art: lobby.artLowDice },
  { id: 'lowdiceboost', name: 'Low Dice Boost', cat: 'bonus', blurb: 'Two dice · a total of 4 or less pays 5.12× · 102% return', mod: lowDiceBoost, art: lobby.artLowDice },
  { id: 'topcard', name: 'Top Card', cat: 'table', blurb: 'One card · ten or higher pays 2.12× · 96% return', mod: topCard, art: lobby.artTopCard },
  { id: 'pairparity', name: 'Pair Parity', cat: 'table', blurb: 'Two cards · both odd or both even pays 0.95× · 96% return', mod: pairParity, art: lobby.artPairParity },
  { id: 'pairparityboost', name: 'Pair Parity Boost', cat: 'bonus', blurb: 'Player-favored · two cards · both odd or both even pays 1.07× · 102% return', mod: pairParityBoost, art: lobby.artPairParity },
  { id: 'oddtotal', name: 'Odd Total', cat: 'table', blurb: 'Two dice · an odd total pays 0.92× · 96% return', mod: oddTotal, art: lobby.artOddTotal },
  { id: 'luckyseven', name: 'Lucky Seven Cards', cat: 'table', blurb: 'Two cards · values total 7 pays 25.52× · 96% return', mod: luckySeven, art: lobby.artLuckySeven },
  { id: 'luckysevenboost', name: 'Lucky Seven Cards Boost', cat: 'bonus', blurb: 'Player-favored · two cards · values total 7 pays 27.18× · 102% return', mod: luckySevenBoost, art: lobby.artLuckySeven },
  { id: 'twinorsuit', name: 'Twin or Suit', cat: 'table', blurb: 'Two cards · same rank or same suit pays 2.26× · 95.88% return', mod: twinOrSuit, art: lobby.artTwinOrSuit },
  { id: 'twinorsuitboost', name: 'Twin or Suit Boost', cat: 'bonus', blurb: 'Player-favored · two cards · same rank or same suit pays 2.47× · 102% return', mod: twinOrSuitBoost, art: lobby.artTwinOrSuit },
  { id: 'tripleheads', name: 'Triple Heads', cat: 'table', blurb: 'Three coins · three heads pays 6.68× · 96% return', mod: tripleHeads, art: lobby.artTripleHeads },
  { id: 'majoritycoins', name: 'Majority Coins', cat: 'table', blurb: 'Three coins · two or three heads pays 0.92× · 96% return', mod: majorityCoins, art: lobby.artMajorityCoins },
  { id: 'doubleheads', name: 'Double Heads', cat: 'table', blurb: 'Two coins · two heads pays 2.84× · 96% return', mod: doubleHeads, art: lobby.artDoubleHeads },
  { id: 'bigdie', name: 'Big Die', cat: 'table', blurb: 'One die · a 5 or 6 pays 1.88× · 96% return', mod: bigDie, art: lobby.artBigDie },
  { id: 'odddie', name: 'Odd Die', cat: 'table', blurb: 'One die · an odd face pays 0.92× · 96% return', mod: oddDie, art: lobby.artOddDie },
  { id: 'bothbig', name: 'Both Big', cat: 'table', blurb: 'Two dice · both 5 or 6 pays 7.64× · 96% return', mod: bothBig, art: lobby.artBothBig },
  { id: 'eitherbig', name: 'Either Big', cat: 'table', blurb: 'Two dice · one 5 or 6 pays 0.73× · 96% return', mod: eitherBig, art: lobby.artEitherBig },
  { id: 'justonebig', name: 'Just One Big', cat: 'table', blurb: 'Two dice · exactly one 5 or 6 pays 1.16× · 96% return', mod: justOneBig, art: lobby.artJustOneBig },
  { id: 'mixedcoins', name: 'Mixed Coins', cat: 'table', blurb: 'Two coins · one heads and one tails pays 0.92× · 96% return', mod: mixedCoins, art: lobby.artMixedCoins },
  { id: 'loneone', name: 'Lone One', cat: 'table', blurb: 'Three dice · exactly one 1 pays 1.76× · 95.83% return', mod: loneOne, art: lobby.artLoneOne },
  { id: 'anypair', name: 'Any Pair', cat: 'table', blurb: 'Three dice · two or three alike pays 1.16× · 96% return', mod: anyPair, art: lobby.artAnyPair },
  { id: 'allsame', name: 'All Same', cat: 'table', blurb: 'Three dice · three alike pays 33.56× · 96% return', mod: allSame, art: lobby.artAllSame },
  { id: 'doubleace', name: 'Double Ace', cat: 'table', blurb: 'Two cards · both aces pays 211.16× · 96% return', mod: doubleAce, art: lobby.artDoubleAce },
  { id: 'doubleaceboost', name: 'Double Ace Boost', cat: 'bonus', blurb: 'Player-favored · two cards · both aces pays 224.42× · 102% return', mod: doubleAceBoost, art: lobby.artDoubleAce },
  { id: 'quadheads', name: 'Quad Heads', cat: 'table', blurb: 'Four coins · all four heads pays 14.36× · 96% return', mod: quadHeads, art: lobby.artQuadHeads },
  { id: 'quadheadsboost', name: 'Quad Heads Boost', cat: 'bonus', blurb: 'Four coins · all four heads pays 15.32× · 102% return', mod: quadHeadsBoost, art: lobby.artQuadHeads },
  { id: 'flushthree', name: 'Flush Three', cat: 'table', blurb: 'Three cards · all one suit pays 17.55× · 96% return', mod: flushThree, art: lobby.artFlushThree },
  { id: 'flushthreeboost', name: 'Flush Three Boost', cat: 'bonus', blurb: 'Player-favored · three cards · all one suit pays 18.70× · 102% return', mod: flushThreeBoost, art: lobby.artFlushThree },
  { id: 'loneoneboost', name: 'Lone One Boost', cat: 'bonus', blurb: 'Player-favored · three dice · 102% return', mod: loneOneBoost, art: lobby.artLoneOne },
  { id: 'smalldoubles', name: 'Small Doubles', cat: 'table', blurb: 'Two dice · a double of 1, 2 or 3 pays 10.52× · 96% return', mod: smallDoubles, art: lobby.artSmallDoubles },
  { id: 'nosix', name: 'No Six', cat: 'table', blurb: 'Three dice · no 6 showing pays 0.66× · 96% return', mod: noSix, art: lobby.artNoSix },
  { id: 'dicethirteen', name: 'Dice Thirteen', cat: 'table', blurb: 'Three dice · a total of exactly 13 pays 8.9× · 96% return', mod: diceThirteen, art: lobby.artDiceThirteen },
  { id: 'dicethirteenboost', name: 'Dice Thirteen Boost', cat: 'bonus', blurb: 'Three dice · a total of exactly 13 pays 9.49× · 101.99% return', mod: diceThirteenBoost, art: lobby.artDiceThirteen },
  { id: 'bothblack', name: 'Both Black', cat: 'table', blurb: 'Two cards · both black pays 2.92× · 96% return', mod: bothBlack, art: lobby.artBothBlack },
  { id: 'bothblackboost', name: 'Both Black Boost', cat: 'bonus', blurb: 'Player-favored · two cards · both black pays 3.16× · 102% return', mod: bothBlackBoost, art: lobby.artBothBlack },
  { id: 'pickcoin', name: 'Pick a Coin', cat: 'table', blurb: 'Three coins · pick the one that hides the win · 96% return', mod: pickCoin, art: lobby.artPickCoin },
  { id: 'pickcoinboost', name: 'Pick a Coin Boost', cat: 'bonus', blurb: 'Player-favored · pick the hidden coin pays 2.06× · 102% return', mod: pickCoinBoost, art: lobby.artPickCoin },
  { id: 'pickcard', name: 'Pick a Card', cat: 'table', blurb: 'Four cards · pick the one that hides the win · 96% return', mod: pickCard, art: lobby.artPickCard },
  { id: 'pickcardboost', name: 'Pick a Card Boost', cat: 'bonus', blurb: 'Player-favored · pick the hidden card pays 3.08× · 102% return', mod: pickCardBoost, art: lobby.artPickCard },
  { id: 'facepick', name: 'Face Pick', cat: 'table', blurb: 'One die · your face comes up pays 4.76× · 96% return', mod: facePick, art: lobby.artFacePick },
  { id: 'twofaces', name: 'Two Faces', cat: 'table', blurb: 'One die · either of two faces pays 1.88× · 96% return', mod: twoFaces, art: lobby.artTwoFaces },
  { id: 'threefaces', name: 'Three Faces', cat: 'table', blurb: 'One die · one of three faces pays 0.92× · 96% return', mod: threeFaces, art: lobby.artThreeFaces },
  { id: 'fourfaces', name: 'Four Faces', cat: 'table', blurb: 'One die · one of four faces pays 0.44× · 96% return', mod: fourFaces, art: lobby.artFourFaces },
  { id: 'facepickboost', name: 'Face Pick Boost', cat: 'bonus', blurb: 'Player-favored · one die · 102% return', mod: facePickBoost, art: lobby.artFacePick },
  { id: 'fivefaces', name: 'Five Faces', cat: 'table', blurb: 'One die · one of five faces pays 0.15× · 95.83% return', mod: fiveFaces, art: lobby.artFivefaces },
  { id: 'headshigh', name: 'Heads and High', cat: 'table', blurb: 'Coin and die · heads with a 4 to 6 pays 2.84× · 96% return', mod: headsHigh, art: lobby.artHeadsHigh },
  { id: 'headsred', name: 'Heads and Red', cat: 'table', blurb: 'Coin and card · heads with a red card pays 2.84× · 96% return', mod: headsRed, art: lobby.artHeadsRed },
  { id: 'tailseven', name: 'Tails and Even', cat: 'table', blurb: 'Coin and die · tails with an even face pays 2.84× · 96% return', mod: tailsEven, art: lobby.artTailsEven },
  { id: 'aceorking', name: 'Ace or King', cat: 'table', blurb: 'One card · an ace or a king pays 5.24× · 96% return', mod: aceOrKing, art: lobby.artAceOrKing },
  { id: 'bothlow', name: 'Both Low', cat: 'table', blurb: 'Two cards · both 5 or low pays 5.7× · 96% return', mod: bothLow, art: lobby.artBothLow },
  { id: 'bothhigh', name: 'Both High', cat: 'table', blurb: 'Two cards · both 10 or higher pays 9.6× · 95.93% return', mod: bothHigh, art: lobby.artBothHigh },
  { id: 'sevenoreleven', name: 'Seven or Eleven', cat: 'table', blurb: 'Two dice · a 7 or 11 pays 3.32× · 96% return', mod: sevenOrEleven, art: lobby.artSevenOrEleven },
  { id: 'samehalf', name: 'Same Half', cat: 'table', blurb: 'Two dice · both in the same half pays 0.92× · 96% return', mod: sameHalf, art: lobby.artSameHalf },
  { id: 'coinmatch3', name: 'Coin Match Three', cat: 'table', blurb: 'Three coins · all the same pays 2.84× · 96% return', mod: coinMatch3, art: lobby.artCoinMatch3 },
  { id: 'exactlytwo', name: 'Exactly Two', cat: 'table', blurb: 'Three coins · exactly two heads pays 1.56× · 96% return', mod: exactlyTwo, art: lobby.artExactlyTwo },
  { id: 'lowthree', name: 'Low Three', cat: 'table', blurb: 'Three dice · a total of 7 or less pays 4.93× · 96% return', mod: lowThree, art: lobby.artLowThree },
  { id: 'dicerun', name: 'Dice Run', cat: 'table', blurb: 'Three dice · three in a row pays 7.64× · 96% return', mod: diceRun, art: lobby.artDiceRun },
  { id: 'cardrun', name: 'Card Run', cat: 'table', blurb: 'Three cards · three consecutive ranks pays 29.14× · 96% return', mod: cardRun, art: lobby.artFiveCard },
  { id: 'dicerunboost', name: 'Dice Run Boost', cat: 'bonus', blurb: 'Three dice · three in a row pays 8.18× · 102% return', mod: diceRunBoost, art: lobby.artDiceRun },
  { id: 'cardrunboost', name: 'Card Run Boost', cat: 'bonus', blurb: 'Three cards · three consecutive ranks pays 31.02× · 102% return', mod: cardRunBoost, art: lobby.artFiveCard },
  { id: 'acefirst', name: 'Ace First', cat: 'table', blurb: 'Turn cards until the first ace · ace first pays 3× · 96% return', mod: aceFirst, art: lobby.artFiveCard },
  { id: 'acefirstboost', name: 'Ace First Boost', cat: 'bonus', blurb: 'Turn cards until the first ace · player-favored · 101.98% return', mod: aceFirstBoost, art: lobby.artFiveCard },
  { id: 'starpair', name: 'Star Pair', cat: 'table', blurb: 'Ten tiles · pick two · two stars pays 6× · 96% return', mod: starPair, art: lobby.artPickBox },
  { id: 'starpairboost', name: 'Star Pair Boost', cat: 'bonus', blurb: 'Ten tiles · pick two · two stars return 6.9× · 102% return', mod: starPairBoost, art: lobby.artPickBox },
  { id: 'lowthreeboost', name: 'Low Three Boost', cat: 'bonus', blurb: 'Three dice · a total of 7 or less pays 5.29× · 101.92% return', mod: lowThreeBoost, art: lobby.artLowThree },
  { id: 'vaultkey', name: 'Vault Key', cat: 'table', blurb: 'Find the key, then pick a vault door · up to 5.76× · 96% return', mod: vaultKey, art: lobby.artPickBox },
  { id: 'vaultkeyboost', name: 'Vault Key Boost', cat: 'bonus', blurb: 'Find the key, then pick a vault door · up to 6.12× · 102% return', mod: vaultKeyBoost, art: lobby.artPickBox },
  { id: 'cherryscatter', name: 'Cherry Scatter', cat: 'slots', blurb: 'Two-row window · cherries pay anywhere · 96% return', mod: cherryScatter, art: lobby.artTriple },
  { id: 'cherryscatterboost', name: 'Cherry Scatter Boost', cat: 'bonus', blurb: 'Player-favored · cherries pay anywhere · 101.99% return', mod: cherryScatterBoost, art: lobby.artTriple },
  { id: 'fourdice', name: 'Four Dice Hands', cat: 'table', blurb: 'Four dice make a hand · four of a kind pays 63.36× · 96% return', mod: fourDice, art: lobby.artFourDice },
  { id: 'fourdiceboost', name: 'Four Dice Hands Boost', cat: 'bonus', blurb: 'Four dice make a hand · four of a kind pays 76.32× · 102% return', mod: fourDiceBoost, art: lobby.artFourDice },
  { id: 'longestrun', name: 'Longest Run', cat: 'table', blurb: 'Four coins · the longest run of heads pays · 96% return', mod: longestRunGame, art: lobby.artQuadHeads },
  { id: 'longestrunboost', name: 'Longest Run Boost', cat: 'bonus', blurb: 'Four coins · the longest run of heads pays more · 102% return', mod: longestRunBoost, art: lobby.artQuadHeads },
  { id: 'exactlytwoboost', name: 'Exactly Two Boost', cat: 'bonus', blurb: 'Three coins · exactly two heads pays 1.72× · 102% return', mod: exactlyTwoBoost, art: lobby.artExactlyTwo },
  { id: 'coinmatch3boost', name: 'Coin Match Three Boost', cat: 'bonus', blurb: 'Three coins · all the same pays 3.08× · 102% return', mod: coinMatchThreeBoost, art: lobby.artCoinMatch3 },
  { id: 'doubleheadsboost', name: 'Double Heads Boost', cat: 'bonus', blurb: 'Two coins · 102% return · 3.08× profit', mod: doubleHeadsBoost, art: lobby.artDoubleHeads },
  { id: 'tripleheadsboost', name: 'Triple Heads Boost', cat: 'bonus', blurb: 'Three coins · 102% return · 7.16× profit', mod: tripleHeadsBoost, art: lobby.artTripleHeads },
  { id: 'majoritycoinsboost', name: 'Majority Coins Boost', cat: 'bonus', blurb: 'Three coins · 102% return · 1.04× profit', mod: majorityCoinsBoost, art: lobby.artMajorityCoins },
  { id: 'bigdieboost', name: 'Big Die Boost', cat: 'bonus', blurb: 'One die · 102% return · 2.06× profit', mod: bigDieBoost, art: lobby.artBigDie },
  { id: 'odddieboost', name: 'Odd Die Boost', cat: 'bonus', blurb: 'One die · 102% return · 1.04× profit', mod: oddDieBoost, art: lobby.artOddDie },
  { id: 'bothbigboost', name: 'Both Big Boost', cat: 'bonus', blurb: 'Two dice · 102% return · 8.18× profit', mod: bothBigBoost, art: lobby.artBothBig },
  { id: 'smalldoublesboost', name: 'Small Doubles Boost', cat: 'bonus', blurb: 'Two dice · 102% return · 11.24× profit', mod: smallDoublesBoost, art: lobby.artSmallDoubles },
  { id: 'twofacesboost', name: 'Two Faces Boost', cat: 'bonus', blurb: 'One die · 102% return · 2.06× profit', mod: twoFacesBoost, art: lobby.artTwoFaces },
  { id: 'allsameboost', name: 'All Same Boost', cat: 'bonus', blurb: 'Three dice · 102% return · 35.72× profit', mod: allSameBoost, art: lobby.artAllSame },
  { id: 'threefacesboost', name: 'Three Faces Boost', cat: 'bonus', blurb: 'One die · 102% return · 1.04× profit', mod: threeFacesBoost, art: lobby.artThreeFaces },
  { id: 'sevenorelevenboost', name: 'Seven or Eleven Boost', cat: 'bonus', blurb: 'Two dice · 102% return · 3.59× profit', mod: sevenOrElevenBoost, art: lobby.artSevenOrEleven },
  { id: 'samehalfboost', name: 'Same Half Boost', cat: 'bonus', blurb: 'Two dice · 102% return · 1.04× profit', mod: sameHalfBoost, art: lobby.artSameHalf },
  { id: 'fourfacesboost', name: 'Four Faces Boost', cat: 'bonus', blurb: 'One die · 102% return · 0.53× profit', mod: fourFacesBoost, art: lobby.artFourFaces },
  { id: 'tailsevenboost', name: 'Tails and Even Boost', cat: 'bonus', blurb: 'Coin and die · 102% return · 3.08× profit', mod: tailsEvenBoost, art: lobby.artTailsEven },
  { id: 'oddtotalboost', name: 'Odd Total Boost', cat: 'bonus', blurb: 'Two dice · 102% return · 1.04× profit', mod: oddTotalBoost, art: lobby.artOddTotal },
  { id: 'mixedcoinsboost', name: 'Mixed Coins Boost', cat: 'bonus', blurb: 'Two coins · 102% return · 1.04× profit', mod: mixedCoinsBoost, art: lobby.artMixedCoins },
  { id: 'headshighboost', name: 'Heads and High Boost', cat: 'bonus', blurb: 'Coin and die · 102% return · 3.08× profit', mod: headsHighBoost, art: lobby.artHeadsHigh },
  { id: 'doublesboost', name: 'Lucky Doubles Boost', cat: 'bonus', blurb: 'Two dice · 102% return · 5.12× profit', mod: doublesBoost, art: lobby.artDoubles },
  { id: 'suithuntboost', name: 'Suit Hunt Boost', cat: 'bonus', blurb: 'One card · 102% return · 3.08× profit', mod: suitHuntBoost, art: lobby.artSuitHunt },
  { id: 'aceorkingboost', name: 'Ace or King Boost', cat: 'bonus', blurb: 'One card · 102% return · 5.63× profit', mod: aceOrKingBoost, art: lobby.artAceOrKing },
  { id: 'headsredboost', name: 'Heads and Red Boost', cat: 'bonus', blurb: 'Coin and card · 102% return · 3.08× profit', mod: headsRedBoost, art: lobby.artHeadsRed },
  { id: 'justonebigboost', name: 'Just One Big Boost', cat: 'bonus', blurb: 'Two dice · 102.22% return · 1.3× profit', mod: justOneBigBoost, art: lobby.artJustOneBig },
  { id: 'anypairboost', name: 'Any Pair Boost', cat: 'bonus', blurb: 'Three dice · 102.22% return · 1.3× profit', mod: anyPairBoost, art: lobby.artAnyPair },
  { id: 'topcardboost', name: 'Top Card Boost', cat: 'bonus', blurb: 'One card · 102.15% return · 2.32× profit', mod: topCardBoost, art: lobby.artTopCard },
  { id: 'fivefacesboost', name: 'Five Faces Boost', cat: 'bonus', blurb: 'One die · 101.67% return · 0.22× profit', mod: fiveFacesBoost, art: lobby.artFivefaces },
  { id: 'bothlowboost', name: 'Both Low Boost', cat: 'bonus', blurb: 'Two cards · 102.02% return · 6.12× profit', mod: bothLowBoost, art: lobby.artBothLow },
  { id: 'bothhighboost', name: 'Both High Boost', cat: 'bonus', blurb: 'Two cards · 101.99% return · 10.27× profit', mod: bothHighBoost, art: lobby.artBothHigh },
  { id: 'acehuntboost', name: 'Ace Hunt Boost', cat: 'bonus', blurb: 'One card · 102% return · 12.26× profit', mod: aceHuntBoost, art: lobby.artAceHunt },
  { id: 'hightotalboost', name: 'High Total Boost', cat: 'bonus', blurb: 'Three dice · 102.04% return · 10.02× profit', mod: highTotalBoost, art: lobby.artHighTotal },
  { id: 'nosixboost', name: 'No Six Boost', cat: 'bonus', blurb: 'Three dice · 101.85% return · 0.76× profit', mod: noSixBoost, art: lobby.artNoSix },
  { id: 'eitherbigboost', name: 'Either Big Boost', cat: 'bonus', blurb: 'Two dice · 102.22% return · 0.84× profit', mod: eitherBigBoost, art: lobby.artEitherBig },
  { id: 'doublepick', name: 'Double Pick', cat: 'table', blurb: 'Choose a face · both dice show it pays 33.56× · 96% return', mod: doublePick, art: lobby.artDice },
  { id: 'doublepickboost', name: 'Double Pick Boost', cat: 'bonus', blurb: 'Choose a face · both dice show it pays 35.72× · 102% return', mod: doublePickBoost, art: lobby.artDice },
  { id: 'triplepick', name: 'Triple Pick', cat: 'table', blurb: 'Choose a face · all three dice show it pays 206.36× · 96% return', mod: triplePick, art: lobby.artThreeDice },
  { id: 'triplepickboost', name: 'Triple Pick Boost', cat: 'bonus', blurb: 'Choose a face · all three dice show it pays 219.32× · 102% return', mod: triplePickBoost, art: lobby.artThreeDice },
  { id: 'pickrank', name: 'Pick a Rank', cat: 'table', blurb: 'Choose a rank · both cards match it pays 211.16× · 96% return', mod: pickRank, art: lobby.artPickRank },
  { id: 'pickrankboost', name: 'Pick a Rank Boost', cat: 'bonus', blurb: 'Choose a rank · both cards match it pays 224.42× · 102% return', mod: pickRankBoost, art: lobby.artPickRank },
  { id: 'picksuit', name: 'Pick a Suit', cat: 'table', blurb: 'Choose a suit · both cards match it pays 15.32× · 96% return', mod: pickSuit, art: lobby.artSuitPair },
  { id: 'picksuitboost', name: 'Pick a Suit Boost', cat: 'bonus', blurb: 'Choose a suit · both cards match it pays 16.34× · 102% return', mod: pickSuitBoost, art: lobby.artSuitPair },
  { id: 'pickcolor', name: 'Pick a Color', cat: 'table', blurb: 'Choose a color · both cards match it pays 2.92× · 96% return', mod: pickColor, art: lobby.artColorPair },
  { id: 'pickcolorboost', name: 'Pick a Color Boost', cat: 'bonus', blurb: 'Choose a color · both cards match it pays 3.16× · 102% return', mod: pickColorBoost, art: lobby.artColorPair },
  { id: 'rps', name: 'Rock Paper Scissors', cat: 'table', blurb: 'Pick a hand · against the house · a tie returns your stake · 96% return', mod: rps, art: lobby.artRPS },
  { id: 'rpsboost', name: 'Rock Paper Scissors Boost', cat: 'bonus', blurb: 'Player-favored · pick a hand against the house · 102% return', mod: rpsBoost, art: lobby.artRPS },
  { id: 'plus3', name: '21 Plus Three', cat: 'table', blurb: 'Your two cards and the dealer\'s up card · a straight pays 9.16× · 96% return', mod: plus3, art: lobby.artFiveCard },
  { id: 'plus3boost', name: '21 Plus Three Boost', cat: 'bonus', blurb: 'Player-favored · three cards · a straight pays 11× · 102% return', mod: plus3Boost, art: lobby.artFiveCard },
  { id: 'threecolor', name: 'Three of a Color', cat: 'table', blurb: 'Three cards · all one color pays 3.08× · 96% return', mod: threeColor, art: lobby.artFiveCard },
  { id: 'threecolorboost', name: 'Three of a Color Boost', cat: 'bonus', blurb: 'Player-favored · three cards · all one color pays 3.34× · 102% return', mod: threeColorBoost, art: lobby.artFiveCard },
  { id: 'firsttail', name: 'First Tail', cat: 'table', blurb: 'Pick the flip of the first tail · up to six coins · 96% return', mod: firstTail, art: lobby.artCoinFlip },
  { id: 'firsttailboost', name: 'First Tail Boost', cat: 'bonus', blurb: 'Player-favored · pick the flip of the first tail · 102% return', mod: firstTailBoost, art: lobby.artCoinFlip },
  { id: 'coinpattern', name: 'Coin Pattern', cat: 'table', blurb: 'Pick a pattern of three coins in order · 96% return', mod: coinPattern, art: lobby.artCoinMatch3 },
  { id: 'coinpatternboost', name: 'Coin Pattern Boost', cat: 'bonus', blurb: 'Player-favored · pick a pattern of three coins · 102% return', mod: coinPatternBoost, art: lobby.artCoinMatch3 },
  { id: 'walk', name: 'Random Walk', cat: 'table', blurb: 'Three steps of plus or minus one · predict where you end · 96% return', mod: walk, art: lobby.artLadder },
  { id: 'walkboost', name: 'Random Walk Boost', cat: 'bonus', blurb: 'Player-favored · three steps · predict where you end · 102% return', mod: walkBoost, art: lobby.artLadder },
  { id: 'wheel', name: 'Lucky Wheel', cat: 'bonus', blurb: 'Player-favored · 102% return · one spin', mod: wheel, art: lobby.artWheel },
  { id: 'whack', name: 'Whack-a-Gem', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · 30 seconds · points and XP only', mod: whack, art: whack.art },
  { id: 'stack', name: 'Stack Tower', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · stack the slabs · points and XP only', mod: stack, art: stack.art },
  { id: 'reaction', name: 'Quick Draw', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · tap on green · five rounds · points and XP only', mod: reaction, art: reaction.art },
  { id: 'catch', name: 'Gem Catch', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · catch the gems · points and XP only', mod: gemCatch, art: gemCatch.art },
  { id: 'echo', name: 'Gem Echo', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · repeat the gems · points and XP only', mod: gemEcho, art: gemEcho.art },
  { id: 'strike', name: 'High Striker', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · stop the marker near the middle · five swings', mod: strike, art: strike.art },
  { id: 'lockpick', name: 'Lockpick', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · crack the code · points and XP only', mod: lockpick, art: lockpick.art },
  { id: 'dig', name: 'Gem Dig', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · dig for three gems · points and XP only', mod: gemDig, art: gemDig.art },
  { id: 'memory', name: 'Gem Pairs', cat: 'arcade', badge: 'FREE PLAY', blurb: 'Arcade · find the pairs · points and XP only', mod: memory, art: memory.art },
];

const TRACK_FOR = { lobby: 'lobby', slots: 'gem', gem3d: 'gem', vaultrush: 'vault', blackjack: 'lounge', roulette: 'lounge', rouletteboost: 'lounge', dice: 'lounge', crash: 'gem', crashboost: 'gem', boostdice: 'lounge', coinflip: 'lounge', wheel: 'vault', hilo: 'lounge', scratch: 'vault', plinko: 'gem', plinkoboost: 'gem', mines: 'lounge', minesboost: 'lounge', keno: 'gem', kenoboost: 'gem', slotsboost: 'gem', vaultboost: 'vault' };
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
TRACK_FOR.pickbox = 'vault';
TRACK_FOR.triple = 'gem';
TRACK_FOR.pickboxboost = 'vault';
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
TRACK_FOR.ladder = 'gem';
TRACK_FOR.ladderboost = 'gem';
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
TRACK_FOR.luckyseven = 'lounge';
TRACK_FOR.luckysevenboost = 'lounge';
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
TRACK_FOR.vaultkey = 'lounge';
TRACK_FOR.vaultkeyboost = 'lounge';
TRACK_FOR.cherryscatter = 'gem';
TRACK_FOR.cherryscatterboost = 'gem';
TRACK_FOR.fourdice = 'lounge';
TRACK_FOR.fourdiceboost = 'lounge';
TRACK_FOR.longestrun = 'lounge';
TRACK_FOR.longestrunboost = 'lounge';

// ---- lock screen (break, daily limit, out of coins) -------------------------------------------
function showLock(r) {
  const timer = h('div', { class: 'lock-timer' });
  const upd = () => {
    const ms = r.until - Date.now();
    timer.textContent = ms > 0 ? 'Back in ' + fmtDuration(ms) : 'You can play again now.';
  };
  upd();
  const iv = setInterval(upd, 1000);
  duck(true);
  modal({
    title: r.title,
    className: 'lock',
    dismissible: false,
    body: h('div', {}, h('p', { text: r.text }), timer),
    actions: [{ label: 'Back to lobby', value: true, primary: true }],
  }).then(() => {
    clearInterval(iv);
    duck(false);
    location.hash = '#/';
  });
}
function ensurePlayable() {
  const r = store.lockReason();
  if (!r) return true;
  showLock(r);
  return false;
}

// ---- wallet bar -------------------------------------------------------------------------------
const balEl = h('span', { class: 'bal-num' });
const netEl = h('span', { class: 'net' });
function renderWallet() {
  const st = store.getState();
  countUp(balEl, st.balance);
  const net = store.getSession().net;
  netEl.textContent = 'Session ' + fmtSigned(net);
  netEl.className = 'net ' + (net > 0 ? 'up' : net < 0 ? 'down' : '');
}

const crown = () =>
  s('svg', { class: 'crown-ico', viewBox: '0 0 64 64', 'aria-hidden': 'true' }, s('path', { d: 'M6 50 2 18l16 14 14-22 14 22 16-14-4 32Z', fill: 'currentColor' }), s('rect', { x: 8, y: 52, width: 48, height: 6, rx: 3, fill: 'currentColor' }));

// ---- "your numbers" panel -----------------------------------------------------------------------
function openNumbers() {
  const st = store.getState();
  const se = store.getSession();
  const returned = st.stats.wagered ? ((100 * st.stats.won) / st.stats.wagered).toFixed(1) + '%' : '—';
  const row = (k, v) => h('tr', {}, h('th', { text: k }), h('td', { text: v }));

  const capInput = h('input', { type: 'number', min: 10, max: 2000, step: 10, value: st.nextRoundCap ?? st.roundCap, 'aria-label': 'Daily round limit' });
  const capNote = h('p', { class: 'muted small', text: 'Lowering the limit works immediately. Raising it only takes effect tomorrow.' });
  const realitySel = h('select', { 'aria-label': 'Reality check interval' }, [10, 20, 30, 60].map((m) => h('option', { value: m, text: m + ' minutes', selected: m === st.realityMinutes })));

  // Master switch for Turbo and Auto spins: OFF works at once, ON only takes effect tomorrow.
  const quickState = h('strong', {});
  const quickBtn = h('button', { class: 'btn btn-ghost', onclick: () => {
    if (store.quickAllowed()) {
      store.setQuickAllowed(false);
      toast('Turbo and Auto spins are off');
    } else {
      store.setQuickAllowed(true);
      toast('They come back tomorrow');
    }
    paintQuick();
  } });
  const paintQuick = () => {
    const on = store.quickAllowed();
    const waiting = store.getState().nextQuickAllowed === true;
    quickState.textContent = on ? 'On' : waiting ? 'Off, comes back tomorrow' : 'Off';
    quickBtn.textContent = on ? 'Turn off' : waiting ? 'Waiting for tomorrow' : 'Turn on (from tomorrow)';
    quickBtn.disabled = !on && waiting;
  };
  paintQuick();
  const pace = se.seconds >= 120 ? (se.rounds / (se.seconds / 60)).toFixed(1) + ' rounds a minute' : '—';

  const body = h(
    'div',
    { class: 'numbers' },
    h('table', {}, h('tbody', {}, row('Balance', fmt(st.balance)), row('This session', `${fmtSigned(se.net)} · ${se.rounds}\u00a0rounds · ${fmtDuration(se.seconds * 1000)}`), row('Pace this session', pace), row('Today', `${st.roundsToday} of ${st.roundCap} rounds`), row('All time wagered', fmt(st.stats.wagered)), row('All time paid back', fmt(st.stats.won)), row('All time net', fmtSigned(st.stats.won - st.stats.wagered)), row('Paid back per ₿1 wagered', returned), row('Rounds played', fmtNum(st.stats.rounds)), row('On Turbo or Auto spins', `${fmtNum(st.stats.fastRounds)} Turbo · ${fmtNum(st.stats.autoRounds)} Auto`), row('Time played', fmtDuration(st.stats.seconds * 1000)), row('Biggest single win', fmt(st.stats.biggestWin)))),
    h('p', { class: 'honest', text: 'Most games here pay back less than you put in, on average (slots about 99%, roulette 97.3%, blackjack about 99% at best). Short runs can look very different. Long runs do not. The three Player-favored games (Boost Dice, Coin Flip, Lucky Wheel) pay back 102% on average, so over time the house loses money on them. They are here for fun, and their numbers show up in your totals like any other game.' }),
    h('h3', { text: 'Your limits' }),
    h('div', { class: 'setting' }, h('label', {}, 'Rounds per day ', capInput), h('button', { class: 'btn btn-ghost', text: 'Save', onclick: () => {
      const r = store.setRoundCap(Number(capInput.value) || 300);
      toast(r.applied ? `Daily limit set to ${r.cap}` : `Limit rises to ${r.next} tomorrow`);
    } })),
    capNote,
    h('div', { class: 'setting' }, h('label', {}, 'Reality check every ', realitySel), h('button', { class: 'btn btn-ghost', text: 'Save', onclick: () => {
      store.setRealityMinutes(Number(realitySel.value));
      toast('Saved');
    } })),
    h('h3', { text: 'Speed tools' }),
    h('div', { class: 'setting' }, h('span', {}, 'Turbo and Auto spins: ', quickState), quickBtn),
    h('p', { class: 'muted small', text: 'Real-money sites in the UK and Ontario ban both because speed means more rounds an hour. Turning them off works right away. Turning them back on only takes effect tomorrow, so a bad session cannot talk you into it.' }),
    h('h3', { text: 'Take a break' }),
    h('div', { class: 'setting wrap' }, [['30 minutes', 30], ['2 hours', 120], ['Rest of today', 'day']].map(([label, v]) => h('button', { class: 'btn btn-ghost', text: label, onclick: () => {
      store.startBreak(v);
      toast('Break started');
      location.hash = '#/';
      document.querySelector('.modal-backdrop')?.remove();
    } }))),
  );
  modal({ title: 'Your numbers', body, className: 'wide', actions: [{ label: 'Close', value: true, primary: true }] });
}

// ---- reality check ------------------------------------------------------------------------------
let realityOpen = false;
async function reality() {
  realityOpen = true;
  duck(true);
  store.ackReality();
  const st = store.getState();
  const se = store.getSession();
  const choice = await modal({
    title: `${st.realityMinutes} minutes of play`,
    dismissible: false,
    body: h('div', {}, h('p', { text: `This session: ${fmtSigned(se.net)}over ${se.rounds} rounds.` }), h('p', { class: 'muted', text: 'Is this still how you want to spend the next while?' })),
    actions: [
      { label: 'I am done for today', value: 'day', primary: true },
      { label: 'Take 30 minutes', value: 30 },
      { label: 'Keep playing', value: 'go', subtle: true },
    ],
  });
  duck(false);
  if (choice === 'day' || choice === 30) {
    store.startBreak(choice);
    location.hash = '#/';
    showLock(store.lockReason());
  }
  realityOpen = false;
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
  const toggle = h('button', { class: 'icon-btn sound-btn', type: 'button', 'aria-pressed': 'true', title: 'Turn sound on or off (press M)' }, eq, iconOn, iconOff, label);
  const more = h('button', { class: 'icon-btn sound-more', type: 'button', 'aria-label': 'Music, effects and volume', 'aria-haspopup': 'true', 'aria-expanded': 'false', title: 'Music, effects and volume' }, h('span', { 'aria-hidden': 'true', text: '⋯' }));
  const music = h('input', { type: 'checkbox' });
  const fx = h('input', { type: 'checkbox' });
  const vol = h('input', { type: 'range', min: 0, max: 100, step: 1, 'aria-label': 'Volume' });
  const now = h('div', { class: 'snd-now muted small' });
  const panel = h('div', { class: 'snd-panel', hidden: true }, h('label', {}, music, 'Music'), h('label', {}, fx, 'Sound effects'), h('label', { class: 'vol' }, 'Volume', vol), now, h('p', { class: 'muted small', text: 'All music is original and made live in your browser. Press M any time to turn sound on or off.' }));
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
    now.textContent = st.music ? (st.track ? 'Now playing: ' + st.track : 'Starting\u2026') : 'Music is off';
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
  (function animate() {
    const lv = audio.getLevel();
    const t = performance.now();
    bars.forEach((b, i) => b.style.setProperty('--h', (0.2 + lv * (0.55 + 0.45 * Math.sin(t / (170 + i * 60) + i * 2))).toFixed(2)));
    requestAnimationFrame(animate);
  })();
  return wrap;
}

// ---- shell + routing ----------------------------------------------------------------------------
const view = h('main', { class: 'view', id: 'main' });
const app = document.getElementById('app');
app.append(
  h(
    'header',
    { class: 'topbar' },
    h('a', { class: 'brand', href: '#/' }, crown(), h('span', { class: 'brand-name', text: 'Freeplay' })),
    h('div', { class: 'pills' }, h('div', { class: 'pill coin' }, h('img', { class: 'coin-ico', src: 'assets/symbols/coin.svg', alt: '', draggable: 'false' }), balEl), h('div', { class: 'pill', id: 'net' }, netEl)),
    soundControl(),
    h('button', { class: 'icon-btn numbers-btn', text: 'Your numbers', onclick: openNumbers }),
  ),
  view,
  h('footer', { class: 'footer' }, h('p', { text: 'For adults (18+).' }), h('p', {}, h('a', { href: '#/play-money', text: 'Play money' }))),
);

const ctx = { store, games: GAMES, ensurePlayable };
let current = null;
function route() {
  current?.unmount?.();
  view.replaceChildren();
  const id = location.hash.replace(/^#\//, '');
  const game = GAMES.find((g) => g.id === id);
  if (game) lobby.rememberGame(game.id);
  const page = !game && id === 'progress' ? progress : !game && id === 'arcade' ? arcadePage : !game && id === 'play-money' ? lobby.playMoney : null;
  // the tab names the screen: the game, or the page (the title was 'Freeplay' on every route)
  const pageName = !game && id === 'progress' ? 'Your numbers' : !game && id === 'arcade' ? 'Arcade' : !game && id === 'play-money' ? 'Play money' : '';
  document.title = game ? `${game.name} · Freeplay` : pageName ? `${pageName} · Freeplay` : 'Freeplay';
  current = (game ? game.mod : page || lobby).mount(view, ctx);
  store.setCurrentGame(game ? game.id : null);
  setTrack(trackFor(game ? game.id : '', TRACK_FOR[game ? game.id : page ? (page === arcadePage || page === lobby.playMoney ? 'lobby' : 'progress') : 'lobby']));
  window.scrollTo(0, 0);
  // a change of screen leaves no focused control: focus moves to the new screen's heading, or to the screen (section 110)
  const target = view.querySelector('h1') || view;
  if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
  target.focus({ preventScroll: true });
}
window.addEventListener('hashchange', route);
// the first control on the page: a keyboard player can skip the header and reach the first game tile (or the screen)
document.getElementById('skip-link')?.addEventListener('click', () => {
  if (!view.hasAttribute('tabindex')) view.tabIndex = -1;
  (document.querySelector('.tile') || view).focus();
});
store.subscribe(renderWallet);
renderWallet();
startAchievements();
route();
startAmbient();

setInterval(() => {
  if (document.visibilityState !== 'visible') return;
  store.tickSecond();
  if (store.realityDue() && !realityOpen) reality();
}, 1000);

// If a break or limit is already active when the page loads, say so right away.
const initial = store.lockReason();
if (initial && initial.kind !== 'broke') showLock(initial);
