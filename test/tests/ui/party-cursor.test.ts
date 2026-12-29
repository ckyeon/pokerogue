/*
 * SPDX-FileCopyrightText: 2026 Pagefault Games
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Button } from "#enums/buttons";
import { MoveId } from "#enums/move-id";
import { PartyUiMode } from "#enums/party-ui-mode";
import { SpeciesId } from "#enums/species-id";
import { UiMode } from "#enums/ui-mode";
import { GameManager } from "#test/framework/game-manager";
import type { PartyUiHandler } from "#ui/party-ui-handler";
import Phaser from "phaser";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

describe("UI - Party cursor", () => {
  let phaserGame: Phaser.Game;
  let game: GameManager;

  beforeAll(() => {
    phaserGame = new Phaser.Game({
      type: Phaser.HEADLESS,
    });
  });

  beforeEach(() => {
    game = new GameManager(phaserGame);
    game.override
      .battleStyle("even-doubles")
      .enemySpecies(SpeciesId.MAGIKARP)
      .enemyMoveset(MoveId.SPLASH)
      .startingLevel(200);
  });

  /** Open the party screen, press the given buttons in order, then return to the command menu. */
  async function pressInParty(...buttons: Button[]): Promise<number> {
    await game.scene.ui.setMode(UiMode.PARTY, PartyUiMode.CHECK);
    const partyHandler = game.scene.ui.getHandler() as PartyUiHandler;
    for (const button of buttons) {
      partyHandler.processInput(button);
    }
    const cursor = partyHandler.getCursor();
    await game.scene.ui.setMode(UiMode.COMMAND, 0);
    return cursor;
  }

  it("should move right to the remembered slot when it is still benched", async () => {
    await game.classicMode.startBattle(SpeciesId.ABRA, SpeciesId.VOLCARONA, SpeciesId.RAYQUAZA);

    // Visit the last slot through the cancel button, then return to the active one
    expect(await pressInParty(Button.UP, Button.UP, Button.LEFT)).toBe(0);

    expect(await pressInParty(Button.RIGHT)).toBe(2);
  });

  it("should move right to the first benched slot when the remembered slot is now an active one", async () => {
    await game.classicMode.startBattle(SpeciesId.ABRA, SpeciesId.VOLCARONA, SpeciesId.RAYQUAZA);

    // Slot 1 is benched in a single battle, so it is remembered as the last benched slot
    expect(await pressInParty(Button.DOWN, Button.UP, Button.RIGHT)).toBe(1);

    game.move.use(MoveId.SPLASH);
    await game.doKillOpponents();
    await game.toNextWave();
    expect(game.scene.currentBattle.double, "Expected a double battle on wave 2").toBe(true);

    expect(await pressInParty(Button.RIGHT)).toBe(2);
  });

  it("should move right to the first benched slot when the remembered slot no longer exists", async () => {
    await game.classicMode.startBattle(SpeciesId.ABRA, SpeciesId.VOLCARONA, SpeciesId.RAYQUAZA);

    // Visit the last slot, then return to the first one through the cancel button
    expect(await pressInParty(Button.UP, Button.UP, Button.DOWN, Button.DOWN)).toBe(0);

    game.scene.removePokemonFromPlayerParty(game.scene.getPlayerParty()[2]);

    expect(await pressInParty(Button.RIGHT)).toBe(1);
  });
});
